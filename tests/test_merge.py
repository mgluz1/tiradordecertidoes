"""
Testes automatizados (pytest) do módulo certidoes/merge.py.
Gera PDFs reais em memória com reportlab e imagens com Pillow.
"""

from __future__ import annotations

import io
from datetime import date
from pathlib import Path

import pytest
from PIL import Image
from pypdf import PdfReader, PdfWriter
from reportlab.lib.pagesizes import A4, LETTER
from reportlab.pdfgen import canvas

from certidoes.merge import (
    CertidaoCorrompidaError,
    CertidaoCriptografadaError,
    ConversaoDocxIndisponivelError,
    FRASE_FIDELIDADE,
    gerar_nome_saida,
    identificar_tipo_certidao,
    unificar_certidoes,
)


def _criar_pdf_reportlab(
    textos_paginas: list[str], pagesize: tuple[float, float] = A4
) -> bytes:
    """Gera um PDF de teste em memória usando reportlab com páginas personalizadas."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=pagesize)
    for texto in textos_paginas:
        c.setFont("Helvetica", 12)
        c.drawString(72, 720, texto)
        c.showPage()
    c.save()
    return buf.getvalue()


def _criar_pdf_criptografado(senha: str = "secreto123") -> bytes:
    """Cria um PDF criptografado com senha usando pypdf."""
    base_bytes = _criar_pdf_reportlab(["Documento protegido"])
    reader = PdfReader(io.BytesIO(base_bytes))
    writer = PdfWriter()
    writer.append(reader)
    writer.encrypt(senha)
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def _criar_jpg_bytes(cor: tuple[int, int, int] = (27, 67, 50)) -> bytes:
    """Cria uma imagem JPG válida em memória."""
    img = Image.new("RGB", (320, 200), color=cor)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=92)
    return buf.getvalue()


def test_unificar_tres_pdfs_soma_paginas_e_ordem_padrao(tmp_path: Path) -> None:
    p1 = tmp_path / "01_FGTS.pdf"
    p2 = tmp_path / "SEFAZ_GO.pdf"
    p3 = tmp_path / "DeclaracaoCADIN.pdf"

    p1.write_bytes(_criar_pdf_reportlab(["PAG_1_FGTS"]))
    p2.write_bytes(_criar_pdf_reportlab(["PAG_2A_SEFAZ", "PAG_2B_SEFAZ"]))
    p3.write_bytes(_criar_pdf_reportlab(["PAG_3_CADIN"]))

    pdf_final, relatorio = unificar_certidoes([p1, p2, p3], cnpj="01.234.567/0001-89")

    assert relatorio.total_paginas == 4
    assert relatorio.tamanho_bytes == len(pdf_final)
    assert relatorio.mensagem_fidelidade == FRASE_FIDELIDADE
    assert [item.nome for item in relatorio.itens] == [
        "01_FGTS.pdf",
        "SEFAZ_GO.pdf",
        "DeclaracaoCADIN.pdf",
    ]
    assert [item.paginas for item in relatorio.itens] == [1, 2, 1]
    assert all(item.convertido is False for item in relatorio.itens)

    leitor = PdfReader(io.BytesIO(pdf_final))
    assert len(leitor.pages) == 4
    assert "PAG_1_FGTS" in leitor.pages[0].extract_text()
    assert "PAG_2A_SEFAZ" in leitor.pages[1].extract_text()
    assert "PAG_2B_SEFAZ" in leitor.pages[2].extract_text()
    assert "PAG_3_CADIN" in leitor.pages[3].extract_text()


def test_ordem_personalizada_respeitada(tmp_path: Path) -> None:
    p1 = tmp_path / "primeiro.pdf"
    p2 = tmp_path / "segundo.pdf"
    p3 = tmp_path / "terceiro.pdf"

    p1.write_bytes(_criar_pdf_reportlab(["CONTEUDO_A"]))
    p2.write_bytes(_criar_pdf_reportlab(["CONTEUDO_B1", "CONTEUDO_B2"]))
    p3.write_bytes(_criar_pdf_reportlab(["CONTEUDO_C"]))

    pdf_final, relatorio = unificar_certidoes([p1, p2, p3], ordem=[2, 0, 1])

    assert [item.nome for item in relatorio.itens] == [
        "terceiro.pdf",
        "primeiro.pdf",
        "segundo.pdf",
    ]
    leitor = PdfReader(io.BytesIO(pdf_final))
    assert len(leitor.pages) == 4
    assert "CONTEUDO_C" in leitor.pages[0].extract_text()
    assert "CONTEUDO_A" in leitor.pages[1].extract_text()
    assert "CONTEUDO_B1" in leitor.pages[2].extract_text()
    assert "CONTEUDO_B2" in leitor.pages[3].extract_text()


def test_pdf_criptografado_lanca_erro_com_nome_do_arquivo(tmp_path: Path) -> None:
    normal = tmp_path / "ok.pdf"
    protegido = tmp_path / "certidao_protegida.pdf"

    normal.write_bytes(_criar_pdf_reportlab(["OK"]))
    protegido.write_bytes(_criar_pdf_criptografado())

    with pytest.raises(CertidaoCriptografadaError) as exc_info:
        unificar_certidoes([normal, protegido])

    assert "certidao_protegida.pdf" in str(exc_info.value)
    assert exc_info.value.arquivo == "certidao_protegida.pdf"


def test_arquivo_corrompido_lanca_erro_com_nome_do_arquivo(tmp_path: Path) -> None:
    normal = tmp_path / "valido.pdf"
    quebrado = tmp_path / "corrompido.pdf"

    normal.write_bytes(_criar_pdf_reportlab(["OK"]))
    quebrado.write_bytes(b"%PDF-1.7\nISTO_NAO_E_UM_PDF_VALIDO_CORROMPIDO")

    with pytest.raises(CertidaoCorrompidaError) as exc_info:
        unificar_certidoes([normal, quebrado])

    assert "corrompido.pdf" in str(exc_info.value)
    assert exc_info.value.arquivo == "corrompido.pdf"


def test_fidelidade_conteudo_e_mediabox_identicos(tmp_path: Path) -> None:
    """
    Garante que o stream de conteúdo (`page.get_contents().get_data()`)
    e o tamanho da página (`mediabox`) permanecem rigorosamente idênticos,
    sem recompressão, reescala ou capa.
    """
    pdf1_bytes = _criar_pdf_reportlab(["QR_CODE_VALIDACAO_12345"], pagesize=A4)
    pdf2_bytes = _criar_pdf_reportlab(["PAG_LETTER_1", "PAG_LETTER_2"], pagesize=LETTER)

    p1 = tmp_path / "01_FGTS.pdf"
    p2 = tmp_path / "03_RECEITA_FEDERAL.pdf"
    p1.write_bytes(pdf1_bytes)
    p2.write_bytes(pdf2_bytes)

    pdf_final, _ = unificar_certidoes([p1, p2])

    orig_pages = list(PdfReader(io.BytesIO(pdf1_bytes)).pages) + list(
        PdfReader(io.BytesIO(pdf2_bytes)).pages
    )
    final_reader = PdfReader(io.BytesIO(pdf_final))
    final_pages = list(final_reader.pages)

    assert len(final_pages) == len(orig_pages) == 3
    assert len(final_reader.outline) == 0

    for orig_page, merged_page in zip(orig_pages, final_pages):
        orig_stream = orig_page.get_contents().get_data()
        merged_stream = merged_page.get_contents().get_data()
        assert merged_stream == orig_stream
        assert list(merged_page.mediabox) == list(orig_page.mediabox)


def test_jpg_no_lote_convertido_e_marcado_no_relatorio(tmp_path: Path) -> None:
    pdf_path = tmp_path / "01_FGTS.pdf"
    jpg_path = tmp_path / "comprovante_scan.jpg"

    pdf_path.write_bytes(_criar_pdf_reportlab(["FGTS_ORIGINAL"]))
    jpg_path.write_bytes(_criar_jpg_bytes())

    pdf_final, relatorio = unificar_certidoes([pdf_path, jpg_path])

    assert relatorio.total_paginas == 2
    assert len(relatorio.itens) == 2
    assert relatorio.itens[0].convertido is False
    assert relatorio.itens[1].convertido is True
    assert relatorio.itens[1].nome == "comprovante_scan.jpg"
    assert relatorio.itens[1].paginas == 1

    # Confirma que a primeira página (PDF original) continua intacta
    orig_stream = PdfReader(io.BytesIO(pdf_path.read_bytes())).pages[0].get_contents().get_data()
    final_reader = PdfReader(io.BytesIO(pdf_final))
    assert len(final_reader.pages) == 2
    assert final_reader.pages[0].get_contents().get_data() == orig_stream


def test_identificacao_tipos_e_nome_saida() -> None:
    assert identificar_tipo_certidao("DeclaracaoCADIN.pdf") == "CADIN"
    assert (
        identificar_tipo_certidao("goiania.go.gov.br_sistemas_sccer_001.pdf")
        == "Tributos Municipais"
    )
    assert identificar_tipo_certidao("Débitos Municipais.pdf") == "Tributos Municipais"
    assert identificar_tipo_certidao("SEFAZ_GO_2026.pdf") == "SEFAZ-GO"
    assert identificar_tipo_certidao("Trabalhista.pdf") == "CNDT (provável)"
    assert identificar_tipo_certidao("Receita Federal.pdf") == "Receita Federal (provável)"
    assert identificar_tipo_certidao("FGTS - VALIDADA.pdf") == "FGTS"

    assert (
        identificar_tipo_certidao("certidao_00000000000191.pdf")
        == "Certidão certidao_00000000000191 (tipo provável: CNDT)"
    )
    assert (
        identificar_tipo_certidao("Certidao-00000000000191.pdf")
        == "Certidão Certidao-00000000000191 (tipo provável: Receita Federal)"
    )
    assert (
        identificar_tipo_certidao("anexo_extra.pdf")
        == "Certidão anexo_extra (tipo provável: Não identificado)"
    )

    assert (
        gerar_nome_saida("00.000.000/0001-91", date(2026, 11, 27))
        == "CERTIDOES_UNIFICADAS_00000000000191_2026-11-27.pdf"
    )
    assert gerar_nome_saida(None, date(2026, 11, 27)) == "CERTIDOES_UNIFICADAS.pdf"
    assert gerar_nome_saida("", date(2026, 11, 27)) == "CERTIDOES_UNIFICADAS.pdf"


def test_docx_sem_libreoffice_retorna_mensagem_clara(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr("certidoes.merge.shutil.which", lambda _: None)
    docx_fake = tmp_path / "declaracao.docx"
    docx_fake.write_bytes(b"PK\x03\x04conteudo_docx_simulado")

    with pytest.raises(ConversaoDocxIndisponivelError) as exc_info:
        unificar_certidoes([docx_fake])

    assert "LibreOffice" in str(exc_info.value)
    assert "declaracao.docx" in str(exc_info.value)
