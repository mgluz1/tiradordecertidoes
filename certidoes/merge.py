"""
Módulo puro de unificação fiel de certidões — GELIC / GoiásFomento.

Regras inegociáveis:
- Usa pypdf (`PdfWriter.append()`) copiando páginas originais sem alterar nada
  (sem recompressão, sem conversão para imagem, sem capa, sem marca d'água,
  sem numeração, sem bookmarks).
- Mantém a ordem recebida (ou a ordem explícita passada em `ordem`), nunca
  reordenando automaticamente por tipo de certidão.
- Processa em memória (`BytesIO`) ou em diretório temporário removido ao final.
- Nunca registra em log o conteúdo textual ou códigos de validação das certidões.
"""

from __future__ import annotations

import argparse
import io
import json
import logging
import re
import shutil
import subprocess
import sys
import tempfile
from dataclasses import asdict, dataclass
from datetime import date
from pathlib import Path
from typing import Sequence

import img2pdf
from pypdf import PdfReader, PdfWriter
from pypdf.errors import PdfReadError

logger = logging.getLogger(__name__)

FRASE_FIDELIDADE = "Nada foi alterado, redimensionado ou recomprimido."
EXTENSOES_IMAGEM = {".jpg", ".jpeg", ".png"}
EXTENSOES_DOCX = {".docx"}
EXTENSOES_PDF = {".pdf"}


# ==============================================================================
# Exceções próprias
# ==============================================================================


class CertidaoMergeError(Exception):
    """Exceção base do processo de unificação de certidões."""

    def __init__(self, mensagem: str, arquivo: str | None = None) -> None:
        super().__init__(mensagem)
        self.arquivo = arquivo


class CertidaoCriptografadaError(CertidaoMergeError):
    """Lançada quando um PDF enviado está protegido por senha/criptografia."""


class CertidaoCorrompidaError(CertidaoMergeError):
    """Lançada quando um arquivo está corrompido, vazio ou em formato inválido."""


class ContagemDePaginasError(CertidaoMergeError):
    """Lançada quando a contagem final de páginas diverge da soma dos arquivos."""


class ConversaoDocxIndisponivelError(CertidaoMergeError):
    """Lançada quando um .docx é enviado mas o LibreOffice (`soffice`) não está instalado."""


# ==============================================================================
# Estruturas do Relatório
# ==============================================================================


@dataclass(frozen=True)
class ItemRelatorio:
    nome: str
    tipo_provavel: str
    paginas: int
    convertido: bool


@dataclass(frozen=True)
class Relatorio:
    itens: list[ItemRelatorio]
    total_paginas: int
    tamanho_bytes: int
    nome_arquivo_saida: str
    mensagem_fidelidade: str = FRASE_FIDELIDADE

    def to_dict(self) -> dict:
        return asdict(self)


# ==============================================================================
# Funções auxiliares puras
# ==============================================================================


def gerar_nome_saida(cnpj: str | None = None, data_ref: date | None = None) -> str:
    """
    Gera o nome padronizado de saída:
    - Com CNPJ (somente dígitos): `CERTIDOES_UNIFICADAS_<CNPJ>_<AAAA-MM-DD>.pdf`
    - Sem CNPJ: `CERTIDOES_UNIFICADAS.pdf`
    """
    digitos = re.sub(r"\D", "", cnpj or "")
    if not digitos:
        return "CERTIDOES_UNIFICADAS.pdf"
    hoje = (data_ref or date.today()).strftime("%Y-%m-%d")
    return f"CERTIDOES_UNIFICADAS_{digitos}_{hoje}.pdf"


def identificar_tipo_certidao(nome_arquivo: str) -> str:
    """
    Identifica o tipo provável da certidão apenas pelo nome do arquivo,
    exclusivamente para exibição no relatório (NUNCA para reordenar).
    """
    nome_base = Path(nome_arquivo).name
    stem = Path(nome_arquivo).stem
    lower = nome_base.lower()

    # 1. CADIN (checar antes de SEFAZ pois URLs/nomes podem mencionar ambos)
    if "cadin" in lower or "declaracaocadin" in lower:
        return "CADIN"

    # 2. Tributos Municipais de Goiânia
    if (
        "goiania.go.gov.br_sistemas_sccer" in lower
        or "sccer" in lower
        or "débitos municipais" in lower
        or "debitos municipais" in lower
        or "tributos municipais" in lower
        or "tributos_municipais" in lower
    ):
        return "Tributos Municipais"

    # 3. SEFAZ-GO
    if "sefaz" in lower:
        return "SEFAZ-GO"

    # 4. FGTS / FGTS - VALIDADA / impressões oficiais da Caixa
    if (
        "fgts" in lower
        or "crf" in lower
        or "histórico do empregador" in lower
        or "historico do empregador" in lower
        or "historico_do_empregador" in lower
        or "hist_rico_do_empregador" in lower
        or "regularidade do empregador" in lower
        or "regularidade_do_empregador" in lower
    ):
        return "FGTS"

    # 5. Trabalhista / CNDT explícito
    if "trabalhista" in lower or "cndt" in lower or "tst" in lower:
        return "CNDT (provável)"

    # 6. Receita Federal / PGFN explícito
    if "receita federal" in lower or "receita_federal" in lower or "pgfn" in lower:
        return "Receita Federal (provável)"

    # 7. Padrões genéricos baixados dos portais (certidao_<CNPJ> vs Certidao-<CNPJ>)
    if re.search(r"certidao_[0-9a-z]{8,14}", lower):
        return f"Certidão {stem} (tipo provável: CNDT)"

    if re.search(r"certidao-[0-9a-z]{8,14}", lower):
        return f"Certidão {stem} (tipo provável: Receita Federal)"

    # 8. Nome genérico sem pista direta
    return f"Certidão {stem} (tipo provável: Não identificado)"


def _detectar_extensao(nome: str, dados: bytes) -> str:
    """Determina a extensão real pelo nome ou pelos magic bytes."""
    ext = Path(nome).suffix.lower()
    if ext in EXTENSOES_PDF | EXTENSOES_IMAGEM | EXTENSOES_DOCX:
        return ext

    if dados.startswith(b"%PDF-"):
        return ".pdf"
    if dados.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if dados.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if dados.startswith(b"PK\x03\x04"):
        return ".docx"
    return ext


def _converter_imagem_para_pdf(nome: str, dados: bytes) -> bytes:
    """Converte JPG/PNG para PDF usando img2pdf sem recomprimir PDFs originais."""
    try:
        return img2pdf.convert(dados)
    except img2pdf.AlphaChannelError:
        # Caso seja um PNG com canal alpha (RGBA), achata transparência sobre fundo branco
        try:
            from PIL import Image

            with Image.open(io.BytesIO(dados)) as img:
                fundo = Image.new("RGB", img.size, (255, 255, 255))
                if img.mode in ("RGBA", "LA") or (
                    img.mode == "P" and "transparency" in img.info
                ):
                    rgba = img.convert("RGBA")
                    fundo.paste(rgba, mask=rgba.split()[3])
                else:
                    fundo.paste(img.convert("RGB"))
                buf = io.BytesIO()
                fundo.save(buf, format="PNG")
                return img2pdf.convert(buf.getvalue())
        except Exception as exc:
            raise CertidaoCorrompidaError(
                f"Arquivo de imagem corrompido ou ilegível: '{nome}'.", arquivo=nome
            ) from exc
    except Exception as exc:
        raise CertidaoCorrompidaError(
            f"Não foi possível converter a imagem '{nome}' para PDF: {exc}",
            arquivo=nome,
        ) from exc


def _converter_docx_para_pdf(nome: str, dados: bytes) -> bytes:
    """Converte .docx para PDF via LibreOffice headless em pasta temporária descartável."""
    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if not soffice:
        raise ConversaoDocxIndisponivelError(
            f"O arquivo '{nome}' é .docx, mas o LibreOffice (soffice) não está instalado neste servidor. "
            "Instale o LibreOffice ou salve o documento como PDF antes de enviar.",
            arquivo=nome,
        )

    with tempfile.TemporaryDirectory(prefix="gelic_docx_") as tmpdir:
        tmp_path = Path(tmpdir)
        entrada = tmp_path / "documento.docx"
        entrada.write_bytes(dados)

        proc = subprocess.run(
            [
                soffice,
                "--headless",
                "--nologo",
                "--nofirststartwizard",
                "--convert-to",
                "pdf",
                "--outdir",
                str(tmp_path),
                str(entrada),
            ],
            capture_output=True,
            text=True,
            timeout=60,
            check=False,
        )

        saida = tmp_path / "documento.pdf"
        if proc.returncode != 0 or not saida.exists():
            raise CertidaoCorrompidaError(
                f"Falha ao converter o arquivo .docx '{nome}' para PDF via LibreOffice.",
                arquivo=nome,
            )
        return saida.read_bytes()


def _normalizar_entrada(
    entrada: Path | bytes | tuple[str, bytes], indice: int
) -> tuple[str, bytes]:
    """Lê Path, bytes ou tupla (nome, bytes) retornando (nome_arquivo, conteudo_bytes)."""
    if isinstance(entrada, tuple) and len(entrada) == 2:
        nome, dados = entrada
        if not isinstance(dados, (bytes, bytearray)):
            raise CertidaoCorrompidaError(
                f"Conteúdo inválido recebido para '{nome}'.", arquivo=str(nome)
            )
        return str(nome), bytes(dados)

    if isinstance(entrada, Path):
        nome = entrada.name
        if not entrada.exists() or not entrada.is_file():
            raise CertidaoCorrompidaError(
                f"Arquivo não encontrado: '{nome}'.", arquivo=nome
            )
        return nome, entrada.read_bytes()

    if isinstance(entrada, (bytes, bytearray)):
        return f"arquivo_{indice + 1}.pdf", bytes(entrada)

    raise CertidaoCorrompidaError(
        f"Tipo de entrada não suportado na posição {indice + 1}."
    )


def _validar_e_aplicar_ordem(
    itens: list[tuple[str, bytes]], ordem: list[int] | None
) -> list[tuple[str, bytes]]:
    """Aplica a ordem opcional informada pelo usuário sem reordenar automaticamente por tipo."""
    if ordem is None:
        return itens

    n = len(itens)
    if len(ordem) != n or sorted(ordem) != list(range(n)):
        raise ValueError(
            f"Parâmetro 'ordem' inválido: esperado permutação de 0..{n - 1}, recebido {ordem}."
        )
    return [itens[i] for i in ordem]


# ==============================================================================
# Função principal pura
# ==============================================================================


def unificar_certidoes(
    arquivos: Sequence[Path | bytes | tuple[str, bytes]],
    ordem: list[int] | None = None,
    cnpj: str | None = None,
) -> tuple[bytes, Relatorio]:
    """
    Unifica uma lista de certidões em um único PDF sem alterar páginas originais.

    - Usa `pypdf.PdfWriter.append(reader, import_outline=False)` preservando
      conteúdo, QR codes, dimensões e streams originais.
    - Converte apenas `.jpg`/`.png` (via `img2pdf`) e `.docx` (via LibreOffice).
    - Valida criptografia, integridade e soma exata do número de páginas.
    """
    if not arquivos:
        raise ValueError("Envie ao menos um arquivo para unificar.")

    entradas = [
        _normalizar_entrada(item, idx) for idx, item in enumerate(arquivos)
    ]
    entradas_ordenadas = _validar_e_aplicar_ordem(entradas, ordem)

    writer = PdfWriter()
    itens_relatorio: list[ItemRelatorio] = []
    soma_paginas_esperada = 0

    for nome, dados in entradas_ordenadas:
        if not dados:
            raise CertidaoCorrompidaError(
                f"O arquivo '{nome}' está vazio (0 bytes).", arquivo=nome
            )

        ext = _detectar_extensao(nome, dados)
        convertido = False

        if ext in EXTENSOES_PDF:
            pdf_bytes = dados
        elif ext in EXTENSOES_IMAGEM:
            pdf_bytes = _converter_imagem_para_pdf(nome, dados)
            convertido = True
        elif ext in EXTENSOES_DOCX:
            pdf_bytes = _converter_docx_para_pdf(nome, dados)
            convertido = True
        else:
            raise CertidaoCorrompidaError(
                f"Formato não suportado para '{nome}'. Envie PDF, JPG, PNG ou DOCX.",
                arquivo=nome,
            )

        # Leitura e validação rigorosa do PDF em memória
        try:
            reader = PdfReader(io.BytesIO(pdf_bytes), strict=False)
        except (PdfReadError, Exception) as exc:
            raise CertidaoCorrompidaError(
                f"O arquivo '{nome}' está corrompido ou não é um PDF válido.",
                arquivo=nome,
            ) from exc

        if reader.is_encrypted:
            raise CertidaoCriptografadaError(
                f"O PDF '{nome}' está criptografado/protegido por senha e não pode ser unificado.",
                arquivo=nome,
            )

        try:
            num_paginas = len(reader.pages)
        except (PdfReadError, Exception) as exc:
            raise CertidaoCorrompidaError(
                f"Não foi possível ler as páginas do arquivo '{nome}'.",
                arquivo=nome,
            ) from exc

        if num_paginas < 1:
            raise CertidaoCorrompidaError(
                f"O arquivo '{nome}' não contém nenhuma página.", arquivo=nome
            )

        # Copia páginas como estão (sem recompressão, sem capa, sem bookmarks)
        try:
            writer.append(reader, import_outline=False)
        except (PdfReadError, Exception) as exc:
            raise CertidaoCorrompidaError(
                f"Falha ao anexar as páginas do arquivo '{nome}'.", arquivo=nome
            ) from exc

        soma_paginas_esperada += num_paginas
        tipo_provavel = identificar_tipo_certidao(nome)
        itens_relatorio.append(
            ItemRelatorio(
                nome=nome,
                tipo_provavel=tipo_provavel,
                paginas=num_paginas,
                convertido=convertido,
            )
        )
        # Privacidade: loga apenas nome e nº de páginas, nunca conteúdo
        logger.info("Certidão anexada: %s (%d página(s))", nome, num_paginas)

    # Grava PDF final em memória (sem compress_content_streams nem alterações)
    saida_buffer = io.BytesIO()
    writer.write(saida_buffer)
    pdf_final = saida_buffer.getvalue()

    # Validação obrigatória: contagem de páginas do PDF resultante == soma das entradas
    try:
        leitor_final = PdfReader(io.BytesIO(pdf_final), strict=False)
        total_final = len(leitor_final.pages)
    except Exception as exc:
        raise ContagemDePaginasError(
            "Falha ao validar a contagem de páginas do PDF unificado."
        ) from exc

    if total_final != soma_paginas_esperada:
        raise ContagemDePaginasError(
            f"Contagem de páginas divergente: esperado {soma_paginas_esperada}, obtido {total_final}."
        )

    nome_saida = gerar_nome_saida(cnpj=cnpj)
    relatorio = Relatorio(
        itens=itens_relatorio,
        total_paginas=total_final,
        tamanho_bytes=len(pdf_final),
        nome_arquivo_saida=nome_saida,
        mensagem_fidelidade=FRASE_FIDELIDADE,
    )

    logger.info(
        "Unificação concluída: %d arquivo(s), %d página(s), %d bytes.",
        len(itens_relatorio),
        total_final,
        len(pdf_final),
    )

    return pdf_final, relatorio


# ==============================================================================
# Interface CLI para integração stateless com o servidor web / scripts locais
# ==============================================================================


def _executar_cli() -> int:
    parser = argparse.ArgumentParser(
        description="Unifica certidões em um único PDF sem alterar as páginas originais."
    )
    parser.add_argument("--manifest", required=True, help="JSON com lista de entradas [{path, name}]")
    parser.add_argument("--output-pdf", required=True, help="Caminho temporário do PDF final")
    parser.add_argument("--output-report", required=True, help="Caminho temporário do JSON do relatório")
    parser.add_argument("--cnpj", default=None, help="CNPJ opcional para compor o nome de saída")
    parser.add_argument("--ordem", default=None, help="Lista JSON opcional de índices, ex: [1,0]")
    args = parser.parse_args()

    manifest = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    entradas: list[tuple[str, bytes]] = []
    for item in manifest:
        entradas.append((item["name"], Path(item["path"]).read_bytes()))

    ordem = json.loads(args.ordem) if args.ordem else None

    try:
        pdf_bytes, relatorio = unificar_certidoes(
            entradas, ordem=ordem, cnpj=args.cnpj
        )
        Path(args.output_pdf).write_bytes(pdf_bytes)
        Path(args.output_report).write_text(
            json.dumps(relatorio.to_dict(), ensure_ascii=False), encoding="utf-8"
        )
        return 0
    except CertidaoMergeError as exc:
        erro_payload = {
            "error": str(exc),
            "tipoErro": type(exc).__name__,
            "arquivo": exc.arquivo,
        }
        sys.stderr.write(json.dumps(erro_payload, ensure_ascii=False))
        return 2
    except Exception as exc:
        erro_payload = {
            "error": str(exc),
            "tipoErro": type(exc).__name__,
            "arquivo": None,
        }
        sys.stderr.write(json.dumps(erro_payload, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    raise SystemExit(_executar_cli())
