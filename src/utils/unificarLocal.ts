import { PDFDocument } from 'pdf-lib';
import {
  MergeReport,
  MergeReportItem,
  identificarTipoProvavelPreview,
} from '../types/certidoes';

/**
 * Motor de unificação do Tirador de Certidões.
 *
 * Todo o processamento acontece no navegador, em memória, com `pdf-lib`.
 * Nenhum arquivo é enviado pela rede nem gravado em armazenamento persistente.
 */

export const MAX_ARQUIVOS = 8;
export const MAX_BYTES_POR_ARQUIVO = 25 * 1024 * 1024; // 25 MB
export const MAX_BYTES_TOTAL = 100 * 1024 * 1024; // 100 MB somados

export const EXTENSOES_ACEITAS = ['.pdf', '.jpg', '.jpeg', '.png'];

const FRASE_FIDELIDADE = 'Nada foi alterado, redimensionado ou recomprimido.';

export class UnificacaoLocalError extends Error {
  arquivo: string | null;
  constructor(mensagem: string, arquivo: string | null = null) {
    super(mensagem);
    this.name = 'UnificacaoLocalError';
    this.arquivo = arquivo;
  }
}

type TipoArquivo = 'pdf' | 'jpg' | 'png';

export function getExtensao(nome: string): string {
  const idx = nome.lastIndexOf('.');
  return idx >= 0 ? nome.slice(idx).toLowerCase() : '';
}

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function gerarNomeSaida(cnpj?: string, hoje: Date = new Date()): string {
  const limpo = (cnpj || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  if (!limpo) return 'CERTIDOES_UNIFICADAS.pdf';
  return `CERTIDOES_UNIFICADAS_${limpo}_${hoje.toISOString().slice(0, 10)}.pdf`;
}

/**
 * Verificação rápida (sem ler o conteúdo) usada ao adicionar arquivos na fila:
 * extensão, vazio e limite de tamanho por arquivo. Retorna a mensagem de erro ou null.
 */
export function validarArquivoDaFila(file: Pick<File, 'name' | 'size'>): string | null {
  const ext = getExtensao(file.name);
  if (ext === '.docx' || ext === '.doc') {
    return `'${file.name}' é um documento do Word. Converta para PDF antes de enviar.`;
  }
  if (!EXTENSOES_ACEITAS.includes(ext)) {
    return `Formato não aceito: '${file.name}'. Use PDF, JPG ou PNG.`;
  }
  if (file.size === 0) {
    return `O arquivo '${file.name}' está vazio (0 bytes).`;
  }
  if (file.size > MAX_BYTES_POR_ARQUIVO) {
    return `O arquivo '${file.name}' tem ${formatarTamanho(file.size)} e excede o limite de ${formatarTamanho(MAX_BYTES_POR_ARQUIVO)} por arquivo.`;
  }
  return null;
}

function bytesComecamCom(bytes: Uint8Array, assinatura: number[], deslocamento = 0): boolean {
  if (bytes.length < deslocamento + assinatura.length) return false;
  return assinatura.every((b, i) => bytes[deslocamento + i] === b);
}

/** Identifica o tipo real pelo conteúdo (não confia só na extensão). */
function detectarTipo(bytes: Uint8Array): TipoArquivo | null {
  if (bytesComecamCom(bytes, [0xff, 0xd8, 0xff])) return 'jpg';
  if (bytesComecamCom(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  // O cabeçalho %PDF- pode vir após alguns bytes de lixo (limite da especificação: 1024).
  const inicio = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  if (inicio.includes('%PDF-')) return 'pdf';
  return null;
}

/**
 * Unificação fiel executada diretamente no navegador via `pdf-lib` (`copyPages`).
 *
 * - Copia as páginas originais como estão: sem capa, marca d'água, numeração,
 *   bookmarks ou recompressão de conteúdo.
 * - Converte apenas imagens (JPG/PNG) em uma página do tamanho da imagem.
 * - Preserva rigorosamente a ordem recebida (definida pelo usuário).
 * - Rejeita PDF criptografado, corrompido, vazio ou formato incompatível,
 *   informando o nome exato do arquivo.
 * - Confere a soma exata das páginas no PDF resultante.
 *
 * Limitação: assinaturas digitais criptográficas não são preservadas, pois o
 * documento resultante é um novo arquivo.
 */
export async function unificarArquivosNoNavegador(
  arquivos: File[],
  cnpj?: string
): Promise<{ blob: Blob; relatorio: MergeReport }> {
  if (!arquivos.length) {
    throw new UnificacaoLocalError('Envie ao menos 1 arquivo para unificar.');
  }
  if (arquivos.length > MAX_ARQUIVOS) {
    throw new UnificacaoLocalError(`Limite máximo de ${MAX_ARQUIVOS} arquivos por unificação.`);
  }

  const totalBytes = arquivos.reduce((acc, f) => acc + f.size, 0);
  if (totalBytes > MAX_BYTES_TOTAL) {
    throw new UnificacaoLocalError(
      `O lote soma ${formatarTamanho(totalBytes)} e excede o limite de ${formatarTamanho(MAX_BYTES_TOTAL)}. Remova arquivos ou unifique em duas etapas.`
    );
  }

  const outDoc = await PDFDocument.create();
  const itens: MergeReportItem[] = [];
  let somaPaginas = 0;

  for (const file of arquivos) {
    const nome = file.name;

    const erroBasico = validarArquivoDaFila(file);
    if (erroBasico) {
      throw new UnificacaoLocalError(erroBasico, nome);
    }

    const buffer = await file.arrayBuffer();
    const tipo = detectarTipo(new Uint8Array(buffer));
    const ext = getExtensao(nome);

    if (!tipo) {
      throw new UnificacaoLocalError(
        `O arquivo '${nome}' está corrompido ou não é um PDF, JPG ou PNG válido.`,
        nome
      );
    }
    if ((ext === '.pdf') !== (tipo === 'pdf')) {
      throw new UnificacaoLocalError(
        `O conteúdo de '${nome}' não corresponde à extensão do arquivo.`,
        nome
      );
    }

    if (tipo === 'jpg' || tipo === 'png') {
      try {
        const img = tipo === 'png' ? await outDoc.embedPng(buffer) : await outDoc.embedJpg(buffer);
        const page = outDoc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      } catch {
        throw new UnificacaoLocalError(`Arquivo de imagem corrompido ou ilegível: '${nome}'.`, nome);
      }
      somaPaginas += 1;
      itens.push({
        nome,
        tipo_provavel: identificarTipoProvavelPreview(nome),
        paginas: 1,
        convertido: true,
      });
      continue;
    }

    let srcDoc: PDFDocument;
    let numPaginas: number;
    try {
      srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: false });
      numPaginas = srcDoc.getPageCount();
    } catch (err: unknown) {
      // As classes de erro do pdf-lib não suportam `instanceof`; usa-se a mensagem.
      const mensagem = err instanceof Error ? err.message : '';
      if (/encrypt/i.test(mensagem)) {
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

    if (numPaginas < 1) {
      throw new UnificacaoLocalError(`O arquivo '${nome}' não contém nenhuma página.`, nome);
    }

    let copiedPages;
    try {
      copiedPages = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    } catch {
      throw new UnificacaoLocalError(
        `Não foi possível ler as páginas de '${nome}'. O arquivo pode estar corrompido.`,
        nome
      );
    }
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
  const totalFinal = (await PDFDocument.load(pdfBytes)).getPageCount();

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
