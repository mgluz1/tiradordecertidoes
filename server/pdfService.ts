import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { CERTIDOES_CATALOGO, LISTA_CODIGOS_CERTIDOES, CertidaoCodigo, calcularDiasAteVencer } from '../src/types/certidoes.js';

export interface PdfInspectionResult {
  valido: boolean;
  numeroPaginas: number;
  tamanhoBytes: number;
  dataEmissao?: string;
  dataValidade?: string;
  diasAteVencer?: number | null;
  situacao?: string;
  codigoAutenticidade?: string;
  mensagemErro?: string;
}

/**
 * Valida rigorosamente um arquivo PDF:
 * - Confere magic bytes '%PDF-'
 * - Abre com pdf-lib e confirma que possui ao menos 1 página
 * - Extrai texto/metadados brutos procurando datas de validade, códigos de autenticidade e situação
 */
export async function inspecionarPdf(buffer: Buffer): Promise<PdfInspectionResult> {
  // 1. Verificação de magic bytes
  const magic = buffer.subarray(0, 5).toString('ascii');
  if (!magic.startsWith('%PDF-')) {
    return {
      valido: false,
      numeroPaginas: 0,
      tamanhoBytes: buffer.length,
      mensagemErro: 'O arquivo enviado não possui o cabeçalho válido de um documento PDF (%PDF-).',
    };
  }

  try {
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const numeroPaginas = doc.getPageCount();

    if (numeroPaginas < 1) {
      return {
        valido: false,
        numeroPaginas: 0,
        tamanhoBytes: buffer.length,
        mensagemErro: 'O documento PDF não possui páginas válidas.',
      };
    }

    // 2. Extração de padrões de texto no stream bruto do PDF
    const textoBruto = buffer.toString('binary');

    // Expressões regulares para datas brasileiras comuns em certidões
    const regexData = /(\d{2})[./-](\d{2})[./-](\d{4})/g;
    const matchesData = [...textoBruto.matchAll(regexData)].map((m) => `${m[1]}/${m[2]}/${m[3]}`);

    // Procura por data de validade específica
    let dataValidade: string | undefined;
    const regexValidade = /(?:validad[ea]|válid[ao]\s+até|expira(?:ção)?|vence\s+em)[:\s]*(\d{2}[./-]\d{2}[./-]\d{4})/i;
    const matchValidade = textoBruto.match(regexValidade);
    if (matchValidade) {
      dataValidade = matchValidade[1].replace(/[.-]/g, '/');
    } else if (matchesData.length >= 2) {
      // Em muitas certidões a 1ª data é emissão e a 2ª ou última é validade
      dataValidade = matchesData[matchesData.length - 1];
    } else if (matchesData.length === 1) {
      dataValidade = matchesData[0];
    }

    // Procura por data de emissão
    let dataEmissao: string | undefined;
    const regexEmissao = /(?:emiss[aã]o|expedi[cç][aã]o|emitid[ao]\s+em)[:\s]*(\d{2}[./-]\d{2}[./-]\d{4})/i;
    const matchEmissao = textoBruto.match(regexEmissao);
    if (matchEmissao) {
      dataEmissao = matchEmissao[1].replace(/[.-]/g, '/');
    } else if (matchesData.length > 0) {
      dataEmissao = matchesData[0];
    }

    // Procura situação fiscal
    let situacao = 'Regular';
    if (/positiva\s+com\s+efeitos?\s+de\s+negativa/i.test(textoBruto)) {
      situacao = 'Positiva com Efeitos de Negativa';
    } else if (/negativa/i.test(textoBruto) || /inexist[eê]ncia\s+de\s+registro/i.test(textoBruto)) {
      situacao = 'Negativa';
    } else if (/positiva/i.test(textoBruto)) {
      situacao = 'Positiva';
    }

    // Procura código de autenticidade / controle
    let codigoAutenticidade: string | undefined;
    const regexAutenticidade = /(?:c[oó]digo\s+(?:de\s+)?(?:controle|autenticidade|valida[cç][aã]o)|autentica[cç][aã]o)[:\s]*([A-Z0-9.-]{6,32})/i;
    const matchAut = textoBruto.match(regexAutenticidade);
    if (matchAut) {
      codigoAutenticidade = matchAut[1].trim();
    }

    const diasAteVencer = calcularDiasAteVencer(dataValidade);

    return {
      valido: true,
      numeroPaginas,
      tamanhoBytes: buffer.length,
      dataEmissao: dataEmissao || new Date().toLocaleDateString('pt-BR'),
      dataValidade,
      diasAteVencer,
      situacao,
      codigoAutenticidade,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Falha ao analisar a estrutura do arquivo PDF.';
    return {
      valido: false,
      numeroPaginas: 0,
      tamanhoBytes: buffer.length,
      mensagemErro: errorMsg,
    };
  }
}

/**
 * Cria a Folha de Rosto Institucional e junta os 7 PDFs em um arquivo unificado
 */
export async function compilarPdfComFolhaDeRosto(
  cnpj: string,
  cnpjFormatado: string,
  razaoSocial: string | undefined,
  certidoesInfo: Record<string, any>,
  pastaCnpj: string
): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();
  const fontRegular = await mergedPdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await mergedPdf.embedFont(StandardFonts.HelveticaBold);

  // 1. Cria a Folha de Rosto (Página de Abertura da GELIC)
  const coverPage = mergedPdf.addPage([595.28, 841.89]); // A4 padrão
  const { width, height } = coverPage.getSize();

  // Cores institucionais GoiásFomento
  const primaryNavy = rgb(7 / 255, 54 / 255, 66 / 255); // #073642
  const secondaryOchre = rgb(184 / 255, 125 / 255, 43 / 255); // #B87D2B
  const slateText = rgb(30 / 255, 41 / 255, 59 / 255); // #1E293B
  const mutedText = rgb(100 / 255, 116 / 255, 139 / 255); // #64748B
  const borderLine = rgb(226 / 255, 232 / 255, 240 / 255); // #E2E8F0
  const bgHeader = rgb(248 / 255, 250 / 255, 251 / 255); // #F8FAFB
  const successGreen = rgb(5 / 255, 150 / 255, 105 / 255); // #059669
  const alertRed = rgb(220 / 255, 38 / 255, 38 / 255); // #DC2626

  // Faixa superior institucional
  coverPage.drawRectangle({
    x: 0,
    y: height - 120,
    width: width,
    height: 120,
    color: primaryNavy,
  });

  // Linha dourada institucional GoiásFomento
  coverPage.drawRectangle({
    x: 0,
    y: height - 124,
    width: width,
    height: 4,
    color: secondaryOchre,
  });

  // Título e Subtítulo Institucional
  coverPage.drawText('GOIÁSFOMENTO - AGÊNCIA DE FOMENTO DE GOIÁS S.A.', {
    x: 40,
    y: height - 50,
    size: 14,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  coverPage.drawText('GELIC - GERÊNCIA DE LICITAÇÕES E CONTRATOS', {
    x: 40,
    y: height - 72,
    size: 11,
    font: fontBold,
    color: secondaryOchre,
  });

  coverPage.drawText('PASTA CONSOLIDADA DE REGULARIDADE FISCAL E TRABALHISTA', {
    x: 40,
    y: height - 95,
    size: 10,
    font: fontRegular,
    color: rgb(0.9, 0.95, 0.98),
  });

  // Caixa de Identificação da Entidade / Município
  coverPage.drawRectangle({
    x: 40,
    y: height - 200,
    width: width - 80,
    height: 65,
    color: bgHeader,
    borderColor: borderLine,
    borderWidth: 1,
  });

  coverPage.drawText('DADOS DO CREDENCIADO / PROPONENTE', {
    x: 55,
    y: height - 150,
    size: 9,
    font: fontBold,
    color: mutedText,
  });

  coverPage.drawText(`CNPJ: ${cnpjFormatado}`, {
    x: 55,
    y: height - 170,
    size: 12,
    font: fontBold,
    color: slateText,
  });

  if (razaoSocial) {
    coverPage.drawText(`Razão Social: ${razaoSocial}`, {
      x: 55,
      y: height - 188,
      size: 10,
      font: fontRegular,
      color: slateText,
    });
  }

  const dataHoraEmissao = new Date().toLocaleString('pt-BR');
  coverPage.drawText(`Data de Compilação: ${dataHoraEmissao}`, {
    x: width - 240,
    y: height - 170,
    size: 9,
    font: fontRegular,
    color: mutedText,
  });

  // Cabeçalho da Tabela das 7 Certidões
  let yPos = height - 235;

  coverPage.drawText('RELAÇÃO DE DOCUMENTOS DE HABILITAÇÃO EXIGIDOS (7 SAÍDAS)', {
    x: 40,
    y: yPos,
    size: 10,
    font: fontBold,
    color: primaryNavy,
  });

  yPos -= 15;

  // Linha de cabeçalho da tabela
  coverPage.drawRectangle({
    x: 40,
    y: yPos - 18,
    width: width - 80,
    height: 22,
    color: primaryNavy,
  });

  coverPage.drawText('Nº', { x: 48, y: yPos - 12, size: 8, font: fontBold, color: rgb(1, 1, 1) });
  coverPage.drawText('DOCUMENTO / CERTIDÃO', { x: 70, y: yPos - 12, size: 8, font: fontBold, color: rgb(1, 1, 1) });
  coverPage.drawText('ÓRGÃO EMISSOR', { x: 250, y: yPos - 12, size: 8, font: fontBold, color: rgb(1, 1, 1) });
  coverPage.drawText('SITUAÇÃO', { x: 370, y: yPos - 12, size: 8, font: fontBold, color: rgb(1, 1, 1) });
  coverPage.drawText('VALIDADE', { x: 450, y: yPos - 12, size: 8, font: fontBold, color: rgb(1, 1, 1) });
  coverPage.drawText('STATUS', { x: 515, y: yPos - 12, size: 8, font: fontBold, color: rgb(1, 1, 1) });

  yPos -= 22;

  // Linhas da tabela com cada uma das 7 certidões
  let countRegular = 0;

  for (const codigo of LISTA_CODIGOS_CERTIDOES) {
    const config = CERTIDOES_CATALOGO[codigo];
    const certData = certidoesInfo[codigo] || {};
    const isOk = certData.status === 'ok';
    if (isOk) countRegular++;

    const rowHeight = 30;
    const isEven = parseInt(config.numero, 10) % 2 === 0;

    coverPage.drawRectangle({
      x: 40,
      y: yPos - rowHeight,
      width: width - 80,
      height: rowHeight,
      color: isEven ? bgHeader : rgb(1, 1, 1),
      borderColor: borderLine,
      borderWidth: 0.5,
    });

    // Número
    coverPage.drawText(config.numero, {
      x: 48,
      y: yPos - 18,
      size: 9,
      font: fontBold,
      color: slateText,
    });

    // Nome Curto
    coverPage.drawText(config.nomeCurto, {
      x: 70,
      y: yPos - 14,
      size: 9,
      font: fontBold,
      color: slateText,
    });

    coverPage.drawText(config.nomeArquivoPadrao, {
      x: 70,
      y: yPos - 25,
      size: 7,
      font: fontRegular,
      color: mutedText,
    });

    // Órgão
    coverPage.drawText(config.orgao.length > 22 ? config.orgao.substring(0, 20) + '...' : config.orgao, {
      x: 250,
      y: yPos - 18,
      size: 8,
      font: fontRegular,
      color: slateText,
    });

    // Situação
    const situacaoTexto = certData.situacao || (isOk ? 'Regular' : 'Não anexado');
    coverPage.drawText(situacaoTexto.length > 15 ? situacaoTexto.substring(0, 14) + '...' : situacaoTexto, {
      x: 370,
      y: yPos - 18,
      size: 8,
      font: fontRegular,
      color: isOk ? slateText : mutedText,
    });

    // Validade
    const validadeTexto = certData.data_validade || certData.dataValidade || '-';
    coverPage.drawText(validadeTexto, {
      x: 450,
      y: yPos - 18,
      size: 8,
      font: fontRegular,
      color: slateText,
    });

    // Status
    const statusTexto = isOk ? 'REGULAR' : 'PENDENTE';
    coverPage.drawText(statusTexto, {
      x: 515,
      y: yPos - 18,
      size: 8,
      font: fontBold,
      color: isOk ? successGreen : alertRed,
    });

    yPos -= rowHeight;
  }

  // Caixa de Resumo e Assinatura Técnica
  yPos -= 25;
  coverPage.drawRectangle({
    x: 40,
    y: yPos - 75,
    width: width - 80,
    height: 75,
    color: bgHeader,
    borderColor: borderLine,
    borderWidth: 1,
  });

  coverPage.drawText('PARECER TÉCNICO DE CONFERÊNCIA INICIAL', {
    x: 55,
    y: yPos - 20,
    size: 9,
    font: fontBold,
    color: primaryNavy,
  });

  const textoResumo =
    countRegular === 7
      ? 'Todas as 7 certidões foram anexadas, validadas e anexadas sequencialmente a este processo.'
      : `Constam ${countRegular} de 7 certidões regulares. Verifique as pendências assinaladas antes da homologação.`;

  coverPage.drawText(textoResumo, {
    x: 55,
    y: yPos - 38,
    size: 9,
    font: fontRegular,
    color: countRegular === 7 ? successGreen : alertRed,
  });

  coverPage.drawText(
    'Documento gerado eletronicamente para fins de instrução processual na Gerência de Licitações e Contratos (GELIC).',
    {
      x: 55,
      y: yPos - 55,
      size: 8,
      font: fontRegular,
      color: mutedText,
    }
  );

  coverPage.drawText('Responsável TI / GELIC: Operador Autorizado', {
    x: width - 260,
    y: yPos - 55,
    size: 8,
    font: fontBold,
    color: slateText,
  });

  // Rodapé institucional
  coverPage.drawText('GoiásFomento - Av. Goiás, 91 - St. Central, Goiânia - GO | www.goiasfomento.com', {
    x: 40,
    y: 30,
    size: 7.5,
    font: fontRegular,
    color: mutedText,
  });

  // 2. Anexa cada um dos 7 arquivos PDF existentes na ordem oficial
  for (const codigo of LISTA_CODIGOS_CERTIDOES) {
    const config = CERTIDOES_CATALOGO[codigo];
    const arquivoPath = path.join(pastaCnpj, config.nomeArquivoPadrao);

    if (fs.existsSync(arquivoPath)) {
      try {
        const fileBuffer = fs.readFileSync(arquivoPath);
        const certPdf = await PDFDocument.load(fileBuffer, { ignoreEncryption: true });
        const copiedPages = await mergedPdf.copyPages(certPdf, certPdf.getPageIndices());

        for (const page of copiedPages) {
          mergedPdf.addPage(page);
        }
      } catch (err) {
        console.error(`Erro ao anexar ${config.nomeArquivoPadrao}:`, err);
      }
    }
  }

  return await mergedPdf.save();
}

/**
 * Empacota a pasta do CNPJ em arquivo ZIP com LEIA-ME oficial
 */
export async function gerarZipCnpj(
  cnpj: string,
  cnpjFormatado: string,
  razaoSocial: string | undefined,
  pastaCnpj: string
): Promise<Buffer> {
  const zip = new JSZip();

  // 1. Cria texto explicativo LEIA-ME
  let resumoTexto = `========================================================================\n`;
  resumoTexto += `GOIÁSFOMENTO - AGÊNCIA DE FOMENTO DE GOIÁS S.A.\n`;
  resumoTexto += `GELIC - GERÊNCIA DE LICITAÇÕES E CONTRATOS\n`;
  resumoTexto += `PASTA DE HABILITAÇÃO FISCAL E TRABALHISTA\n`;
  resumoTexto += `========================================================================\n\n`;
  resumoTexto += `CNPJ: ${cnpjFormatado}\n`;
  if (razaoSocial) resumoTexto += `Razão Social: ${razaoSocial}\n`;
  resumoTexto += `Data de Exportação: ${new Date().toLocaleString('pt-BR')}\n\n`;
  resumoTexto += `RELAÇÃO DOS 7 DOCUMENTOS:\n`;

  let arquivosEncontrados = 0;

  for (const codigo of LISTA_CODIGOS_CERTIDOES) {
    const config = CERTIDOES_CATALOGO[codigo];
    const filePath = path.join(pastaCnpj, config.nomeArquivoPadrao);
    const existe = fs.existsSync(filePath);

    resumoTexto += `\n[${config.numero}] ${config.nomeCompleto}\n`;
    resumoTexto += `    Arquivo: ${config.nomeArquivoPadrao}\n`;
    resumoTexto += `    Órgão:   ${config.orgao}\n`;
    resumoTexto += `    Status:  ${existe ? 'ANEXADO / OK' : 'PENDENTE'}\n`;

    if (existe) {
      arquivosEncontrados++;
      const fileData = fs.readFileSync(filePath);
      zip.file(config.nomeArquivoPadrao, fileData);
    }
  }

  resumoTexto += `\n------------------------------------------------------------------------\n`;
  resumoTexto += `Total de certidões reunidas: ${arquivosEncontrados} de 7.\n`;
  resumoTexto += `========================================================================\n`;

  zip.file('LEIA-ME_GELIC.txt', resumoTexto);

  return await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
