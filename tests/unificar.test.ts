import { PDFDocument, PDFName } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import {
  MAX_ARQUIVOS,
  MAX_BYTES_POR_ARQUIVO,
  UnificacaoLocalError,
  gerarNomeSaida,
  unificarArquivosNoNavegador,
  validarArquivoDaFila,
} from '../src/utils/unificarLocal';
import {
  arquivo,
  bytesDasImagens,
  bytesDoConteudo,
  criarPdf,
  criarPdfCriptografado,
  jpgBytes,
  pdfFile,
  pngBytes,
} from './fixtures';

const A4 = { largura: 595.28, altura: 841.89 };
const LETTER = { largura: 612, altura: 792 };

async function abrir(blob: Blob): Promise<PDFDocument> {
  return PDFDocument.load(new Uint8Array(await blob.arrayBuffer()));
}

async function falha(promessa: Promise<unknown>): Promise<UnificacaoLocalError> {
  try {
    await promessa;
  } catch (err) {
    expect(err).toBeInstanceOf(UnificacaoLocalError);
    return err as UnificacaoLocalError;
  }
  throw new Error('Era esperado um erro de unificação.');
}

describe('unificação de PDFs', () => {
  it('soma as páginas e mantém a ordem recebida', async () => {
    const f1 = pdfFile(await criarPdf([{ ...A4, texto: 'FGTS' }]), '01_FGTS.pdf');
    const f2 = pdfFile(
      await criarPdf([{ ...A4, texto: 'SEFAZ_A' }, { ...A4, texto: 'SEFAZ_B' }]),
      'SEFAZ_GO.pdf'
    );
    const f3 = pdfFile(await criarPdf([{ ...A4, texto: 'CADIN' }]), 'DeclaracaoCADIN.pdf');

    const { blob, relatorio } = await unificarArquivosNoNavegador([f1, f2, f3], '01.234.567/0001-89');

    const final = await abrir(blob);
    expect(final.getPageCount()).toBe(4);
    expect(relatorio.total_paginas).toBe(4);
    expect(relatorio.tamanho_bytes).toBe(blob.size);
    expect(relatorio.mensagem_fidelidade).toBe('Nada foi alterado, redimensionado ou recomprimido.');
    expect(relatorio.itens.map((i) => i.nome)).toEqual(['01_FGTS.pdf', 'SEFAZ_GO.pdf', 'DeclaracaoCADIN.pdf']);
    expect(relatorio.itens.map((i) => i.paginas)).toEqual([1, 2, 1]);
    expect(relatorio.itens.every((i) => i.convertido === false)).toBe(true);
  });

  it('respeita a ordem escolhida pelo usuário (a ordem do array é a ordem final)', async () => {
    const a = pdfFile(await criarPdf([{ ...A4, texto: 'A' }]), 'primeiro.pdf');
    const b = pdfFile(await criarPdf([{ ...A4, texto: 'B1' }, { ...A4, texto: 'B2' }]), 'segundo.pdf');
    const c = pdfFile(await criarPdf([{ ...LETTER, texto: 'C' }]), 'terceiro.pdf');

    const { blob, relatorio } = await unificarArquivosNoNavegador([c, a, b]);

    expect(relatorio.itens.map((i) => i.nome)).toEqual(['terceiro.pdf', 'primeiro.pdf', 'segundo.pdf']);
    const final = await abrir(blob);
    // Páginas: C (Letter), A (A4), B1 (A4), B2 (A4)
    expect(final.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
    expect(final.getPage(1).getSize().width).toBeCloseTo(595.28, 2);
    expect(final.getPageCount()).toBe(4);
  });

  it('preserva dimensões, conteúdo e imagens (QR code) sem recompressão', async () => {
    const pdf1 = await criarPdf([{ ...A4, texto: 'QR_CODE_VALIDACAO_12345' }], { comImagem: true });
    const pdf2 = await criarPdf(
      [{ ...LETTER, texto: 'LETTER_1' }, { largura: 300, altura: 400, texto: 'PEQUENA' }],
      { comImagem: true }
    );

    const { blob } = await unificarArquivosNoNavegador([
      pdfFile(pdf1, '01_FGTS.pdf'),
      pdfFile(pdf2, '03_RECEITA_FEDERAL.pdf'),
    ]);

    const final = await abrir(blob);
    const origens = [await PDFDocument.load(pdf1), await PDFDocument.load(pdf2)];
    const paginas = [
      [origens[0], 0],
      [origens[1], 0],
      [origens[1], 1],
    ] as const;

    expect(final.getPageCount()).toBe(3);
    paginas.forEach(([origem, idx], i) => {
      expect(final.getPage(i).getSize()).toEqual(origem.getPage(idx).getSize());
      expect(bytesDoConteudo(final, i)).toEqual(bytesDoConteudo(origem, idx));
      const imagensFinal = bytesDasImagens(final, i);
      expect(imagensFinal.length).toBeGreaterThan(0);
      expect(imagensFinal).toEqual(bytesDasImagens(origem, idx));
    });
  });

  it('não adiciona capa, marca d\'água ou bookmarks', async () => {
    const pdf = await criarPdf([{ ...A4, texto: 'UNICA' }]);
    const { blob } = await unificarArquivosNoNavegador([pdfFile(pdf, 'a.pdf')]);
    const final = await abrir(blob);
    expect(final.getPageCount()).toBe(1);
    expect(final.catalog.has(PDFName.of('Outlines'))).toBe(false);
  });
});

describe('lote com imagens', () => {
  it('converte JPG e PNG em uma página cada e marca no relatório', async () => {
    const pdf = pdfFile(await criarPdf([{ ...A4, texto: 'FGTS_ORIGINAL' }]), '01_FGTS.pdf');
    const jpg = arquivo(jpgBytes(), 'comprovante_scan.jpg', 'image/jpeg');
    const png = arquivo(pngBytes(), 'selo.png', 'image/png');

    const { blob, relatorio } = await unificarArquivosNoNavegador([pdf, jpg, png]);

    expect(relatorio.total_paginas).toBe(3);
    expect(relatorio.itens.map((i) => i.convertido)).toEqual([false, true, true]);
    expect(relatorio.itens[1]).toMatchObject({ nome: 'comprovante_scan.jpg', paginas: 1 });
    const final = await abrir(blob);
    expect(final.getPageCount()).toBe(3);
    expect(final.getPage(1).getSize()).toEqual({ width: 1, height: 1 });
  });
});

describe('arquivos inválidos', () => {
  it('rejeita PDF criptografado informando o nome do arquivo', async () => {
    const ok = pdfFile(await criarPdf([{ ...A4, texto: 'OK' }]), 'ok.pdf');
    const protegido = pdfFile(await criarPdfCriptografado(), 'certidao_protegida.pdf');

    const erro = await falha(unificarArquivosNoNavegador([ok, protegido]));
    expect(erro.arquivo).toBe('certidao_protegida.pdf');
    expect(erro.message).toContain('certidao_protegida.pdf');
    expect(erro.message).toMatch(/criptografado/i);
  });

  it('rejeita PDF corrompido informando o nome do arquivo', async () => {
    const ok = pdfFile(await criarPdf([{ ...A4, texto: 'OK' }]), 'valido.pdf');
    const quebrado = pdfFile(
      new TextEncoder().encode('%PDF-1.7\nISTO_NAO_E_UM_PDF_VALIDO_CORROMPIDO'),
      'corrompido.pdf'
    );

    const erro = await falha(unificarArquivosNoNavegador([ok, quebrado]));
    expect(erro.arquivo).toBe('corrompido.pdf');
    expect(erro.message).toMatch(/corrompido/i);
  });

  it('rejeita arquivo vazio', async () => {
    const vazio = pdfFile(new Uint8Array(0), 'vazio.pdf');
    const erro = await falha(unificarArquivosNoNavegador([vazio]));
    expect(erro.arquivo).toBe('vazio.pdf');
    expect(erro.message).toMatch(/vazio/i);
  });

  it('rejeita .docx orientando a converter para PDF', async () => {
    const docx = arquivo(new Uint8Array([0x50, 0x4b, 0x03, 0x04]), 'documento.docx', '');
    const erro = await falha(unificarArquivosNoNavegador([docx]));
    expect(erro.arquivo).toBe('documento.docx');
    expect(erro.message).toMatch(/converta para PDF/i);
  });

  it('rejeita formato incompatível', async () => {
    const txt = arquivo(new TextEncoder().encode('oi'), 'nota.txt', 'text/plain');
    const erro = await falha(unificarArquivosNoNavegador([txt]));
    expect(erro.arquivo).toBe('nota.txt');
  });

  it('rejeita conteúdo que não corresponde à extensão', async () => {
    const falso = pdfFile(jpgBytes(), 'imagem_disfarcada.pdf');
    const erro = await falha(unificarArquivosNoNavegador([falso]));
    expect(erro.arquivo).toBe('imagem_disfarcada.pdf');
  });

  it('rejeita imagem corrompida', async () => {
    const bytes = pngBytes().slice(0, 20); // cabeçalho PNG válido, dados truncados
    const erro = await falha(unificarArquivosNoNavegador([arquivo(bytes, 'quebrada.png', 'image/png')]));
    expect(erro.arquivo).toBe('quebrada.png');
  });
});

describe('limites', () => {
  it('limita a oito arquivos', async () => {
    const pdf = await criarPdf([{ ...A4, texto: 'x' }]);
    const nove = Array.from({ length: MAX_ARQUIVOS + 1 }, (_, i) => pdfFile(pdf, `${i}.pdf`));
    const erro = await falha(unificarArquivosNoNavegador(nove));
    expect(erro.message).toContain(String(MAX_ARQUIVOS));
  });

  it('bloqueia arquivos acima do limite por arquivo sem lê-los', () => {
    const grande = { name: 'enorme.pdf', size: MAX_BYTES_POR_ARQUIVO + 1 };
    expect(validarArquivoDaFila(grande)).toMatch(/excede o limite/);
    expect(validarArquivoDaFila({ name: 'ok.pdf', size: 1024 })).toBeNull();
    expect(validarArquivoDaFila({ name: 'a.docx', size: 10 })).toMatch(/Converta para PDF/);
  });

  it('exige ao menos um arquivo', async () => {
    await falha(unificarArquivosNoNavegador([]));
  });
});

describe('nome do arquivo final', () => {
  const dia = new Date('2026-11-27T12:00:00Z');
  it('usa CNPJ e data', () => {
    expect(gerarNomeSaida('00.000.000/0001-91', dia)).toBe('CERTIDOES_UNIFICADAS_00000000000191_2026-11-27.pdf');
    expect(gerarNomeSaida('12ABC34501DE35', dia)).toBe('CERTIDOES_UNIFICADAS_12ABC34501DE35_2026-11-27.pdf');
  });
  it('omite CNPJ quando vazio', () => {
    expect(gerarNomeSaida(undefined, dia)).toBe('CERTIDOES_UNIFICADAS.pdf');
    expect(gerarNomeSaida('', dia)).toBe('CERTIDOES_UNIFICADAS.pdf');
  });
});
