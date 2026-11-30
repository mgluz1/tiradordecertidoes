import { PDFArray, PDFDocument, PDFName, PDFRawStream, PDFRef, rgb } from 'pdf-lib';

// Imagens mínimas válidas (1x1) para testar a conversão de PNG/JPG em página.
const PNG_1X1 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const JPG_1X1 =
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

export function base64ParaBytes(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export const pngBytes = () => base64ParaBytes(PNG_1X1);
export const jpgBytes = () => base64ParaBytes(JPG_1X1);

export function arquivo(bytes: Uint8Array, nome: string, tipo: string): File {
  return new File([bytes as BlobPart], nome, { type: tipo });
}

export function pdfFile(bytes: Uint8Array, nome: string): File {
  return arquivo(bytes, nome, 'application/pdf');
}

/** Gera um PDF real: cada página tem um texto, um "selo" desenhado e uma imagem (tipo QR code). */
export async function criarPdf(
  paginas: Array<{ largura: number; altura: number; texto: string }>,
  opcoes: { comImagem?: boolean } = {}
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const imagem = opcoes.comImagem ? await doc.embedPng(pngBytes()) : null;
  for (const p of paginas) {
    const page = doc.addPage([p.largura, p.altura]);
    page.drawText(p.texto, { x: 40, y: p.altura - 60, size: 14 });
    page.drawRectangle({ x: 40, y: 40, width: 60, height: 60, color: rgb(0, 0, 0) });
    if (imagem) page.drawImage(imagem, { x: 120, y: 40, width: 60, height: 60 });
  }
  return doc.save({ useObjectStreams: false });
}

/** PDF com entrada /Encrypt no trailer, o que pdf-lib trata como criptografado. */
export async function criarPdfCriptografado(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595.28, 841.89]).drawText('protegido', { x: 40, y: 780, size: 12 });
  const ctx = doc.context;
  ctx.trailerInfo.Encrypt = ctx.register(
    ctx.obj({ Filter: 'Standard', V: 1, R: 2, O: ctx.obj('x'), U: ctx.obj('x'), P: -4 })
  );
  return doc.save({ useObjectStreams: false });
}

/** Bytes crus (sem decodificar) dos streams de conteúdo de uma página. */
export function bytesDoConteudo(doc: PDFDocument, indice: number): Uint8Array[] {
  const contents = doc.getPage(indice).node.Contents();
  const streams = contents instanceof PDFArray
    ? contents.asArray().map((ref) => doc.context.lookup(ref))
    : [contents];
  return streams.map((s) => (s as PDFRawStream).contents);
}

/** Bytes crus das imagens (XObjects) referenciadas pela página. */
export function bytesDasImagens(doc: PDFDocument, indice: number): Uint8Array[] {
  const resources = doc.getPage(indice).node.Resources();
  const xobjects = resources?.lookup(PDFName.of('XObject'));
  if (!xobjects || !('entries' in xobjects)) return [];
  return (xobjects as unknown as { entries(): Array<[unknown, unknown]> })
    .entries()
    .map(([, ref]) => doc.context.lookup(ref as PDFRef) as PDFRawStream)
    .map((s) => s.contents);
}
