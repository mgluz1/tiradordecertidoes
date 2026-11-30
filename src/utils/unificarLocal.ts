import { PDFDocument } from 'pdf-lib';
import {
  MergeReport,
  MergeReportItem,
  identificarTipoProvavelPreview,
} from '../types/certidoes';

const FRASE_FIDELIDADE = 'Nada foi alterado, redimensionado ou recomprimido.';

export class UnificacaoLocalError extends Error {
  arquivo: string | null;
  constructor(mensagem: string, arquivo: string | null = null) {
    super(mensagem);
    this.arquivo = arquivo;
  }
}

function getExtensao(nome: string): string {
  const idx = nome.lastIndexOf('.');
  return idx >= 0 ? nome.slice(idx).toLowerCase() : '';
}

function gerarNomeSaida(cnpj?: string): string {
  const digitos = (cnpj || '').replace(/\D/g, '');
  if (!digitos) return 'CERTIDOES_UNIFICADAS.pdf';
  const hoje = new Date().toISOString().slice(0, 10);
  return `CERTIDOES_UNIFICADAS_${digitos}_${hoje}.pdf`;
}

/**
 * Unificação fiel executada diretamente no navegador via `pdf-lib` (`copyPages`),
 * utilizada como contingência automática caso a requisição ao servidor seja
 * bloqueada por proxy/sessão/rede.
 *
 * Regras preservadas:
 * - Copia páginas originais como estão (sem capa, marca d'água, numeração ou recompressão).
 * - Preserva rigorosamente a ordem definida pelo usuário.
 * - Detecta PDF criptografado ou corrompido indicando o nome exato do arquivo.
 * - Valida a soma exata das páginas no PDF resultante.
 */
export async function unificarArquivosNoNavegador(
  arquivos: File[],
  cnpj?: string
): Promise<{ blob: Blob; relatorio: MergeReport }> {
  if (!arquivos.length) {
    throw new UnificacaoLocalError('Envie ao menos 1 arquivo para unificar.');
  }

  const outDoc = await PDFDocument.create();
  const itens: MergeReportItem[] = [];
  let somaPaginas = 0;

  for (const file of arquivos) {
    const nome = file.name;
    const ext = getExtensao(nome);
    const buffer = await file.arrayBuffer();

    if (!buffer || buffer.byteLength === 0) {
      throw new UnificacaoLocalError(`O arquivo '${nome}' está vazio (0 bytes).`, nome);
    }

    if (ext === '.docx') {
      throw new UnificacaoLocalError(
        `O arquivo '${nome}' é .docx e requer conversão no servidor com LibreOffice. Salve o documento como PDF e tente novamente.`,
        nome
      );
    }

    if (
      ext === '.jpg' ||
      ext === '.jpeg' ||
      ext === '.png' ||
      file.type === 'image/jpeg' ||
      file.type === 'image/png'
    ) {
      try {
        const isPng = ext === '.png' || file.type === 'image/png';
        const img = isPng
          ? await outDoc.embedPng(buffer)
          : await outDoc.embedJpg(buffer);
        const page = outDoc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        somaPaginas += 1;
        itens.push({
          nome,
          tipo_provavel: identificarTipoProvavelPreview(nome),
          paginas: 1,
          convertido: true,
        });
        continue;
      } catch {
        throw new UnificacaoLocalError(
          `Arquivo de imagem corrompido ou ilegível: '${nome}'.`,
          nome
        );
      }
    }

    if (ext !== '.pdf' && file.type !== 'application/pdf') {
      throw new UnificacaoLocalError(
        `Formato não suportado para '${nome}'. Envie PDF, JPG, PNG ou DOCX.`,
        nome
      );
    }

    let srcDoc: PDFDocument;
    try {
      srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('encrypt')) {
        throw new UnificacaoLocalError(
          `O PDF '${nome}' está criptografado/protegido por senha e não pode ser unificado.`,
          nome
        );
      }
      throw new UnificacaoLocalError(
        `O arquivo '${nome}' está corrompido ou não é um PDF válido.`,
        nome
      );
    }

    const numPaginas = srcDoc.getPageCount();
    if (numPaginas < 1) {
      throw new UnificacaoLocalError(`O arquivo '${nome}' não contém nenhuma página.`, nome);
    }

    const copiedPages = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    for (const p of copiedPages) {
      outDoc.addPage(p);
    }

    somaPaginas += numPaginas;
    itens.push({
      nome,
      tipo_provavel: identificarTipoProvavelPreview(nome),
      paginas: numPaginas,
      convertido: false,
    });
  }

  const pdfBytes = await outDoc.save({ useObjectStreams: false });
  const verificador = await PDFDocument.load(pdfBytes);
  const totalFinal = verificador.getPageCount();

  if (totalFinal !== somaPaginas) {
    throw new UnificacaoLocalError(
      `Contagem de páginas divergente: esperado ${somaPaginas}, obtido ${totalFinal}.`
    );
  }

  const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  const relatorio: MergeReport = {
    itens,
    total_paginas: totalFinal,
    tamanho_bytes: pdfBytes.byteLength,
    nome_arquivo_saida: gerarNomeSaida(cnpj),
    mensagem_fidelidade: FRASE_FIDELIDADE,
  };

  return { blob, relatorio };
}
