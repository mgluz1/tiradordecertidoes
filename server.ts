import express from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import multer from 'multer';
import { PDFDocument } from 'pdf-lib';

const execFileAsync = promisify(execFile);

const app = express();
const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';
const ROOT_DIR = process.cwd();
const MAX_ARQUIVOS = 8;
const FRASE_FIDELIDADE = 'Nada foi alterado, redimensionado ou recomprimido.';

app.use(express.json());

// Servir ativos públicos (logomarca GoiásFomento)
app.use('/assets', express.static(path.resolve(ROOT_DIR, 'public/assets')));
app.use('/public', express.static(path.resolve(ROOT_DIR, 'public')));

// Upload estritamente em memória (até 8 arquivos, 25MB por arquivo)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: MAX_ARQUIVOS,
    fileSize: 25 * 1024 * 1024,
  },
});

function resolverPythonBin(): string | null {
  const venvUnix = path.resolve(ROOT_DIR, '.venv/bin/python');
  const venvWin = path.resolve(ROOT_DIR, '.venv/Scripts/python.exe');
  if (fs.existsSync(venvUnix)) return venvUnix;
  if (fs.existsSync(venvWin)) return venvWin;
  return 'python3';
}

function identificarTipoFallback(nomeArquivo: string): string {
  const lower = nomeArquivo.toLowerCase();
  const stem = nomeArquivo.replace(/\.[^.]+$/, '');
  if (lower.includes('cadin') || lower.includes('declaracaocadin')) return 'CADIN';
  if (
    lower.includes('goiania.go.gov.br_sistemas_sccer') ||
    lower.includes('sccer') ||
    lower.includes('débitos municipais') ||
    lower.includes('debitos municipais') ||
    lower.includes('tributos municipais') ||
    lower.includes('tributos_municipais')
  ) {
    return 'Tributos Municipais';
  }
  if (lower.includes('sefaz')) return 'SEFAZ-GO';
  if (
    lower.includes('fgts') ||
    lower.includes('crf') ||
    lower.includes('histórico do empregador') ||
    lower.includes('historico do empregador') ||
    lower.includes('historico_do_empregador') ||
    lower.includes('hist_rico_do_empregador') ||
    lower.includes('regularidade do empregador') ||
    lower.includes('regularidade_do_empregador')
  ) {
    return 'FGTS';
  }
  if (lower.includes('trabalhista') || lower.includes('cndt') || lower.includes('tst')) {
    return 'CNDT (provável)';
  }
  if (
    lower.includes('receita federal') ||
    lower.includes('receita_federal') ||
    lower.includes('pgfn')
  ) {
    return 'Receita Federal (provável)';
  }
  if (/certidao_[0-9a-z]{8,14}/i.test(lower)) {
    return `Certidão ${stem} (tipo provável: CNDT)`;
  }
  if (/certidao-[0-9a-z]{8,14}/i.test(lower)) {
    return `Certidão ${stem} (tipo provável: Receita Federal)`;
  }
  return `Certidão ${stem} (tipo provável: Não identificado)`;
}

function gerarNomeSaidaFallback(cnpj: string): string {
  const digitos = cnpj.replace(/\D/g, '');
  if (!digitos) return 'CERTIDOES_UNIFICADAS.pdf';
  const hoje = new Date().toISOString().slice(0, 10);
  return `CERTIDOES_UNIFICADAS_${digitos}_${hoje}.pdf`;
}

interface ItemRelatorioNode {
  nome: string;
  tipo_provavel: string;
  paginas: number;
  convertido: boolean;
}

interface RelatorioNode {
  itens: ItemRelatorioNode[];
  total_paginas: number;
  tamanho_bytes: number;
  nome_arquivo_saida: string;
  mensagem_fidelidade: string;
}

class NodeMergeError extends Error {
  tipoErro: string;
  arquivo: string | null;
  constructor(mensagem: string, tipoErro: string, arquivo: string | null = null) {
    super(mensagem);
    this.tipoErro = tipoErro;
    this.arquivo = arquivo;
  }
}

/**
 * Fallback fiel em Node (pdf-lib) acionado automaticamente apenas quando Python/pypdf
 * não está disponível no container publicado (ex.: Cloud Run sem .venv).
 * Copia páginas originais via copyPages() sem capa, marca d'água, recompressão ou bookmarks.
 */
async function unificarComPdfLibFallback(
  entradas: Array<{ name: string; buffer: Buffer }>,
  ordemRaw: string,
  cnpj: string
): Promise<{ pdfBytes: Buffer; relatorio: RelatorioNode }> {
  let ordenadas = entradas;
  if (ordemRaw) {
    const ordem = JSON.parse(ordemRaw) as number[];
    if (
      !Array.isArray(ordem) ||
      ordem.length !== entradas.length ||
      [...ordem].sort((a, b) => a - b).some((v, idx) => v !== idx)
    ) {
      throw new NodeMergeError("Parâmetro 'ordem' inválido.", 'ValueError', null);
    }
    ordenadas = ordem.map((idx) => entradas[idx]);
  }

  const outDoc = await PDFDocument.create();
  const itens: ItemRelatorioNode[] = [];
  let somaPaginas = 0;

  for (const { name, buffer } of ordenadas) {
    if (!buffer || buffer.length === 0) {
      throw new NodeMergeError(
        `O arquivo '${name}' está vazio (0 bytes).`,
        'CertidaoCorrompidaError',
        name
      );
    }

    const ext = path.extname(name).toLowerCase();

    if (ext === '.docx') {
      throw new NodeMergeError(
        `O arquivo '${name}' é .docx, mas o LibreOffice (soffice) não está instalado neste servidor. Salve o documento como PDF antes de enviar.`,
        'ConversaoDocxIndisponivelError',
        name
      );
    }

    if (ext === '.jpg' || ext === '.jpeg' || ext === '.png') {
      try {
        const img =
          ext === '.png' ? await outDoc.embedPng(buffer) : await outDoc.embedJpg(buffer);
        const page = outDoc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        somaPaginas += 1;
        itens.push({
          nome: name,
          tipo_provavel: identificarTipoFallback(name),
          paginas: 1,
          convertido: true,
        });
        continue;
      } catch {
        throw new NodeMergeError(
          `Arquivo de imagem corrompido ou ilegível: '${name}'.`,
          'CertidaoCorrompidaError',
          name
        );
      }
    }

    if (ext !== '.pdf') {
      throw new NodeMergeError(
        `Formato não suportado para '${name}'. Envie PDF, JPG, PNG ou DOCX.`,
        'CertidaoCorrompidaError',
        name
      );
    }

    let srcDoc: PDFDocument;
    try {
      srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('encrypt')) {
        throw new NodeMergeError(
          `O PDF '${name}' está criptografado/protegido por senha e não pode ser unificado.`,
          'CertidaoCriptografadaError',
          name
        );
      }
      throw new NodeMergeError(
        `O arquivo '${name}' está corrompido ou não é um PDF válido.`,
        'CertidaoCorrompidaError',
        name
      );
    }

    const numPaginas = srcDoc.getPageCount();
    if (numPaginas < 1) {
      throw new NodeMergeError(
        `O arquivo '${name}' não contém nenhuma página.`,
        'CertidaoCorrompidaError',
        name
      );
    }

    const copiedPages = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    for (const p of copiedPages) {
      outDoc.addPage(p);
    }

    somaPaginas += numPaginas;
    itens.push({
      nome: name,
      tipo_provavel: identificarTipoFallback(name),
      paginas: numPaginas,
      convertido: false,
    });
  }

  const savedBytes = await outDoc.save({ useObjectStreams: false });
  const pdfBytes = Buffer.from(savedBytes);

  const verificador = await PDFDocument.load(pdfBytes);
  const totalFinal = verificador.getPageCount();
  if (totalFinal !== somaPaginas) {
    throw new NodeMergeError(
      `Contagem de páginas divergente: esperado ${somaPaginas}, obtido ${totalFinal}.`,
      'ContagemDePaginasError',
      null
    );
  }

  return {
    pdfBytes,
    relatorio: {
      itens,
      total_paginas: totalFinal,
      tamanho_bytes: pdfBytes.length,
      nome_arquivo_saida: gerarNomeSaidaFallback(cnpj),
      mensagem_fidelidade: FRASE_FIDELIDADE,
    },
  };
}

app.get('/api/status', (_req, res) => {
  res.json({
    status: 'online',
    orgao: 'GoiásFomento',
    setor: 'GELIC - Gerência de Licitações e Contratos',
    limiteArquivosUnificacao: MAX_ARQUIVOS,
  });
});

/**
 * Unificação fiel de até 8 certidões.
 * Usa `certidoes/merge.py` (pypdf) como motor principal e recorre ao fallback fiel
 * em Node (`pdf-lib` copyPages) caso o ambiente de execução não tenha Python/pypdf instalado.
 * Todo o processamento acontece em uma única requisição e nada é salvo no servidor.
 */
const handleUnificarCertidoes: express.RequestHandler = async (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) || [];

  if (files.length === 0) {
    return res.status(400).json({ error: 'Envie ao menos 1 arquivo para unificar.' });
  }
  if (files.length > MAX_ARQUIVOS) {
    return res
      .status(400)
      .json({ error: `Limite máximo de ${MAX_ARQUIVOS} arquivos por unificação.` });
  }

  const cnpj = typeof req.body?.cnpj === 'string' ? req.body.cnpj.trim() : '';
  const ordemRaw = typeof req.body?.ordem === 'string' ? req.body.ordem.trim() : '';
  const formatoJson = req.query?.formato === 'json';

  const entradasNormalizadas = files.map((file, idx) => {
    const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const safeName = originalName.replace(/[\r\n]/g, '').trim() || `arquivo_${idx + 1}.pdf`;
    return { name: safeName, buffer: file.buffer };
  });

  // Diretório temporário exclusivo desta requisição, apagado ao final
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gelic-unificar-'));

  try {
    let pdfBytes: Buffer | null = null;
    let reportObj: RelatorioNode | null = null;
    let usarFallbackNode = false;

    const pythonBin = resolverPythonBin();
    if (pythonBin) {
      const manifest: Array<{ path: string; name: string }> = [];
      entradasNormalizadas.forEach((entrada, idx) => {
        const ext = path.extname(entrada.name).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.bin';
        const tempFilePath = path.join(tempDir, `in_${idx}${ext}`);
        fs.writeFileSync(tempFilePath, entrada.buffer);
        manifest.push({ path: tempFilePath, name: entrada.name });
      });

      const manifestPath = path.join(tempDir, 'manifest.json');
      const outputPdfPath = path.join(tempDir, 'unificado.pdf');
      const outputReportPath = path.join(tempDir, 'relatorio.json');

      fs.writeFileSync(manifestPath, JSON.stringify(manifest), 'utf8');

      const args = [
        '-W',
        'ignore::RuntimeWarning',
        '-m',
        'certidoes.merge',
        '--manifest',
        manifestPath,
        '--output-pdf',
        outputPdfPath,
        '--output-report',
        outputReportPath,
      ];
      if (cnpj) args.push('--cnpj', cnpj);
      if (ordemRaw) args.push('--ordem', ordemRaw);

      try {
        await execFileAsync(pythonBin, args, {
          cwd: ROOT_DIR,
          timeout: 90_000,
          maxBuffer: 10 * 1024 * 1024,
        });
        pdfBytes = fs.readFileSync(outputPdfPath);
        reportObj = JSON.parse(fs.readFileSync(outputReportPath, 'utf8')) as RelatorioNode;
      } catch (procErr: unknown) {
        const errCode =
          typeof procErr === 'object' && procErr !== null && 'code' in procErr
            ? String((procErr as { code?: string | number }).code || '')
            : '';
        const stderr =
          typeof procErr === 'object' && procErr !== null && 'stderr' in procErr
            ? String((procErr as { stderr?: string }).stderr || '')
            : '';

        // Se Python ou pypdf/img2pdf não estiver instalado no ambiente de deploy, usa fallback fiel em Node
        if (
          errCode === 'ENOENT' ||
          stderr.includes('No module named') ||
          stderr.includes('ModuleNotFoundError')
        ) {
          usarFallbackNode = true;
        } else {
          const lines = stderr
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean);
          const lastLine = lines[lines.length - 1] || '';
          try {
            const parsed = JSON.parse(lastLine);
            return res.status(422).json(parsed);
          } catch {
            return res.status(422).json({
              error:
                lastLine ||
                'Falha ao unificar os arquivos enviados. Verifique se nenhum PDF está corrompido ou protegido.',
              tipoErro: 'MergeExecutionError',
            });
          }
        }
      }
    } else {
      usarFallbackNode = true;
    }

    if (usarFallbackNode) {
      try {
        const resultado = await unificarComPdfLibFallback(entradasNormalizadas, ordemRaw, cnpj);
        pdfBytes = resultado.pdfBytes;
        reportObj = resultado.relatorio;
      } catch (fbErr: unknown) {
        if (fbErr instanceof NodeMergeError) {
          return res.status(422).json({
            error: fbErr.message,
            tipoErro: fbErr.tipoErro,
            arquivo: fbErr.arquivo,
          });
        }
        return res.status(422).json({
          error:
            fbErr instanceof Error
              ? fbErr.message
              : 'Falha ao unificar os arquivos enviados.',
          tipoErro: 'MergeExecutionError',
          arquivo: null,
        });
      }
    }

    if (!pdfBytes || !reportObj) {
      return res.status(500).json({ error: 'Erro interno ao gerar o PDF unificado.' });
    }

    const filename = reportObj.nome_arquivo_saida || 'CERTIDOES_UNIFICADAS.pdf';

    // Privacidade: loga apenas quantidade de arquivos e total de páginas (nunca conteúdo)
    console.log(
      `[GELIC UNIFICAR${usarFallbackNode ? ' fallback' : ''}] ${reportObj.itens.length} arquivo(s) -> ${reportObj.total_paginas} página(s) (${pdfBytes.length} bytes)`
    );

    res.setHeader('Cache-Control', 'no-store');

    if (formatoJson) {
      return res.json({
        relatorio: reportObj,
        pdfBase64: pdfBytes.toString('base64'),
      });
    }

    const reportHeaderBase64 = Buffer.from(JSON.stringify(reportObj), 'utf8').toString('base64');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Merge-Report', reportHeaderBase64);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, X-Merge-Report');
    return res.send(pdfBytes);
  } finally {
    // Descarta imediatamente os arquivos originais e o temporário da requisição
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
};

const uploadMiddleware: express.RequestHandler = (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res
          .status(400)
          .json({ error: `Você pode enviar no máximo ${MAX_ARQUIVOS} arquivos por vez.` });
      }
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Cada arquivo deve ter no máximo 25 MB.' });
      }
      return res.status(400).json({ error: err.message });
    }
    return res.status(400).json({ error: 'Erro ao processar o envio dos arquivos.' });
  });
};

app.post('/api/certidoes/unificar', uploadMiddleware, handleUnificarCertidoes);
app.post('/certidoes/unificar', uploadMiddleware, handleUnificarCertidoes);

// ==========================================
// VITE DEV SERVER OU ARQUIVOS ESTÁTICOS
// ==========================================
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(ROOT_DIR, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(ROOT_DIR, 'dist/index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[TIRADOR DE CERTIDÕES - GELIC GOIÁSFOMENTO] Painel Web ativo na porta ${PORT}`);
  });
}

startServer();
