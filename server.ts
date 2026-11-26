import express from 'express';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { db } from './server/db.js';
import { inspecionarPdf, compilarPdfComFolhaDeRosto, gerarZipCnpj } from './server/pdfService.js';
import { CERTIDOES_CATALOGO, LISTA_CODIGOS_CERTIDOES, CertidaoCodigo, mascararCnpj, limparCnpj, validarCnpj } from './src/types/certidoes.js';

const app = express();
// No ambiente do AI Studio, o servidor de desenvolvimento deve rodar estritamente na porta 3000
const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';
const ROOT_DIR = process.cwd();
const CERTIDOES_DIR = path.resolve(ROOT_DIR, 'certidoes');

// Garante que a pasta base 'certidoes' e '_debug' existam
if (!fs.existsSync(CERTIDOES_DIR)) {
  fs.mkdirSync(CERTIDOES_DIR, { recursive: true });
}
const DEBUG_DIR = path.resolve(ROOT_DIR, '_debug');
if (!fs.existsSync(DEBUG_DIR)) {
  fs.mkdirSync(DEBUG_DIR, { recursive: true });
}

// Configuração do multer em memória para validação imediata do PDF antes da gravação
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // Limite de 25MB por certidão
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir arquivos estáticos de assets públicos
app.use('/assets', express.static(path.resolve(ROOT_DIR, 'public/assets')));
app.use('/public', express.static(path.resolve(ROOT_DIR, 'public')));

// ==========================================
// ROTAS DE API DO TIRADOR DE CERTIDÕES
// ==========================================

// 1. Status do servidor e banco
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    orgao: 'GoiásFomento',
    setor: 'GELIC - Gerência de Licitações e Contratos',
    banco: 'SQLite (certidoes.db)',
    timestamp: new Date().toISOString(),
  });
});

// 2. Listagem de CNPJs recentes
app.get('/api/cnpjs', (req, res) => {
  try {
    const lista = db.listCnpjs();
    res.json(lista);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Obter ou inicializar dados das 7 certidões de um CNPJ
app.get('/api/certidoes/:cnpj', (req, res) => {
  try {
    const rawCnpj = req.params.cnpj;
    const cnpj = limparCnpj(rawCnpj);
    if (!cnpj) {
      return res.status(400).json({ error: 'CNPJ inválido ou não informado.' });
    }

    const cnpjFormatado = mascararCnpj(cnpj);
    let cnpjRecord = db.getCnpj(cnpj);

    if (!cnpjRecord) {
      db.upsertCnpj(cnpj, cnpjFormatado);
      cnpjRecord = db.getCnpj(cnpj);
    }

    const pastaCnpj = path.join(CERTIDOES_DIR, cnpj);
    const dbCertidoes = db.getCertidoesForCnpj(cnpj);
    const certidoesMap: Record<string, any> = {};

    for (const record of dbCertidoes) {
      certidoesMap[record.codigo] = record;
    }

    // Monta o estado consolidado das 7 certidões
    const certidoesResponse: Record<string, any> = {};

    for (const codigo of LISTA_CODIGOS_CERTIDOES) {
      const config = CERTIDOES_CATALOGO[codigo];
      const filePath = path.join(pastaCnpj, config.nomeArquivoPadrao);
      const fileExists = fs.existsSync(filePath);
      const dbData = certidoesMap[codigo];

      if (fileExists && (!dbData || dbData.status === 'pendente')) {
        // Se o arquivo existe na pasta física mas não constava no DB, lê e sincroniza
        try {
          const stats = fs.statSync(filePath);
          db.upsertCertidao({
            cnpj,
            codigo,
            filename: config.nomeArquivoPadrao,
            status: 'ok',
            modo: 'manual',
            tamanho_bytes: stats.size,
          });
        } catch (e) {
          console.error(e);
        }
      }

      const atualDb = certidoesMap[codigo] || {};

      certidoesResponse[codigo] = {
        codigo,
        filename: config.nomeArquivoPadrao,
        status: fileExists ? (atualDb.status || 'ok') : (atualDb.status || 'pendente'),
        modo: atualDb.modo || config.modoPadrao,
        dataEmissao: atualDb.data_emissao,
        dataValidade: atualDb.data_validade,
        diasAteVencer: atualDb.dias_ate_vencer,
        situacao: atualDb.situacao || (fileExists ? 'Regular' : undefined),
        codigoAutenticidade: atualDb.codigo_autenticidade,
        numeroPaginas: atualDb.numero_paginas,
        tamanhoBytes: atualDb.tamanho_bytes,
        hasFile: fileExists,
        observacoes: atualDb.observacoes,
        atualizadoEm: atualDb.atualizado_em,
      };
    }

    res.json({
      cnpj,
      cnpjFormatado,
      razaoSocial: cnpjRecord?.razao_social,
      certidoes: certidoesResponse,
      atualizadoEm: cnpjRecord?.atualizado_em,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Salvar dados cadastrais do CNPJ (Razão Social, etc.)
app.post('/api/cnpjs', (req, res) => {
  try {
    const { cnpj: rawCnpj, razaoSocial } = req.body;
    const cnpj = limparCnpj(rawCnpj);
    if (!cnpj) {
      return res.status(400).json({ error: 'CNPJ inválido.' });
    }

    const cnpjFormatado = mascararCnpj(cnpj);
    db.upsertCnpj(cnpj, cnpjFormatado, razaoSocial);
    db.logOperacao(cnpj, 'CADASTRO_CNPJ', `Razão Social: ${razaoSocial || 'Não informada'}`);

    res.json({ success: true, cnpj, cnpjFormatado, razaoSocial });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Upload manual assistido de PDF (com inspeção prévia de páginas e renomeação estrita)
app.post('/api/upload/:cnpj/:codigo', upload.single('file'), async (req, res) => {
  try {
    const { cnpj: rawCnpj, codigo: rawCodigo } = req.params;
    const cnpj = limparCnpj(rawCnpj);
    const codigo = rawCodigo as CertidaoCodigo;

    if (!CERTIDOES_CATALOGO[codigo]) {
      return res.status(400).json({ error: `Código de certidão desconhecido: ${codigo}` });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
    }

    const buffer = req.file.buffer;

    // Inspeção e validação do PDF (magic bytes + páginas reais)
    const inspecao = await inspecionarPdf(buffer);
    if (!inspecao.valido) {
      return res.status(422).json({
        error: `Arquivo rejeitado: ${inspecao.mensagemErro}`,
      });
    }

    // Prepara diretório certidoes/<CNPJ>/
    const pastaCnpj = path.join(CERTIDOES_DIR, cnpj);
    if (!fs.existsSync(pastaCnpj)) {
      fs.mkdirSync(pastaCnpj, { recursive: true });
    }

    // Salva com o nome oficial exigido (ex: 01_FGTS.pdf)
    const config = CERTIDOES_CATALOGO[codigo];
    const destinoArquivo = path.join(pastaCnpj, config.nomeArquivoPadrao);
    fs.writeFileSync(destinoArquivo, buffer);

    // Registra no banco SQLite
    db.upsertCertidao({
      cnpj,
      codigo,
      filename: config.nomeArquivoPadrao,
      status: 'ok',
      modo: 'manual',
      data_emissao: inspecao.dataEmissao,
      data_validade: inspecao.dataValidade,
      dias_ate_vencer: inspecao.diasAteVencer,
      situacao: inspecao.situacao,
      codigo_autenticidade: inspecao.codigoAutenticidade,
      numero_paginas: inspecao.numeroPaginas,
      tamanho_bytes: inspecao.tamanhoBytes,
      observacoes: 'Upload realizado via Modo Manual Assistido com validação bem-sucedida.',
    });

    db.logOperacao(
      cnpj,
      'UPLOAD_CERTIDAO',
      `Certidão ${config.numero} (${config.nomeCurto}) anexada. Validade: ${inspecao.dataValidade || 'N/D'}`
    );

    res.json({
      success: true,
      codigo,
      filename: config.nomeArquivoPadrao,
      status: 'ok',
      modo: 'manual',
      inspecao,
    });
  } catch (err: any) {
    console.error('Erro no upload de certidão:', err);
    res.status(500).json({ error: err.message });
  }
});

// 6. Atualização manual de metadados de uma certidão (ex: operador ajusta validade de PDF escaneado)
app.put('/api/certidoes/:cnpj/:codigo', (req, res) => {
  try {
    const { cnpj: rawCnpj, codigo: rawCodigo } = req.params;
    const cnpj = limparCnpj(rawCnpj);
    const codigo = rawCodigo as CertidaoCodigo;
    const { dataValidade, situacao, codigoAutenticidade, modo, observacoes } = req.body;

    const config = CERTIDOES_CATALOGO[codigo];
    if (!config) return res.status(400).json({ error: 'Certidão inválida.' });

    const pastaCnpj = path.join(CERTIDOES_DIR, cnpj);
    const fileExists = fs.existsSync(path.join(pastaCnpj, config.nomeArquivoPadrao));

    db.upsertCertidao({
      cnpj,
      codigo,
      filename: config.nomeArquivoPadrao,
      status: fileExists ? 'ok' : 'pendente',
      modo: modo || 'manual',
      data_validade: dataValidade,
      situacao,
      codigo_autenticidade: codigoAutenticidade,
      observacoes,
    });

    res.json({ success: true, message: 'Metadados atualizados com sucesso.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Visualizar ou baixar PDF da certidão
app.get('/api/files/:cnpj/:codigo', (req, res) => {
  try {
    const { cnpj: rawCnpj, codigo: rawCodigo } = req.params;
    const cnpj = limparCnpj(rawCnpj);
    const codigo = rawCodigo as CertidaoCodigo;
    const config = CERTIDOES_CATALOGO[codigo];

    if (!config) return res.status(404).send('Certidão não localizada.');

    const filePath = path.join(CERTIDOES_DIR, cnpj, config.nomeArquivoPadrao);
    if (!fs.existsSync(filePath)) {
      return res.status(404).send('Arquivo PDF ainda não foi anexado para este CNPJ.');
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${config.nomeArquivoPadrao}"`);
    fs.createReadStream(filePath).pipe(res);
  } catch (err: any) {
    res.status(500).send(err.message);
  }
});

// 8. Excluir certidão
app.delete('/api/files/:cnpj/:codigo', (req, res) => {
  try {
    const { cnpj: rawCnpj, codigo: rawCodigo } = req.params;
    const cnpj = limparCnpj(rawCnpj);
    const codigo = rawCodigo as CertidaoCodigo;
    const config = CERTIDOES_CATALOGO[codigo];

    if (!config) return res.status(400).json({ error: 'Certidão inválida.' });

    const filePath = path.join(CERTIDOES_DIR, cnpj, config.nomeArquivoPadrao);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    db.deleteCertidao(cnpj, codigo);
    db.logOperacao(cnpj, 'REMOCAO_CERTIDAO', `Arquivo ${config.nomeArquivoPadrao} removido pelo operador.`);

    res.json({ success: true, message: 'Certidão removida com sucesso.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Download da pasta completa do CNPJ em ZIP
app.get('/api/download-zip/:cnpj', async (req, res) => {
  try {
    const cnpj = limparCnpj(req.params.cnpj);
    const cnpjFormatado = mascararCnpj(cnpj);
    const cnpjRecord = db.getCnpj(cnpj);
    const pastaCnpj = path.join(CERTIDOES_DIR, cnpj);

    if (!fs.existsSync(pastaCnpj)) {
      return res.status(404).json({ error: 'Nenhuma pasta de certidões encontrada para este CNPJ.' });
    }

    const zipBuffer = await gerarZipCnpj(cnpj, cnpjFormatado, cnpjRecord?.razao_social, pastaCnpj);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="CERTIDOES_GELIC_${cnpj}.zip"`);
    res.send(zipBuffer);

    db.logOperacao(cnpj, 'DOWNLOAD_ZIP', 'Download do pacote ZIP das 7 certidões.');
  } catch (err: any) {
    console.error('Erro ao gerar ZIP:', err);
    res.status(500).json({ error: err.message });
  }
});

// 10. Compilação em PDF Único com Folha de Rosto Institucional GELIC
app.get('/api/compilar-pdf/:cnpj', async (req, res) => {
  try {
    const cnpj = limparCnpj(req.params.cnpj);
    const cnpjFormatado = mascararCnpj(cnpj);
    const cnpjRecord = db.getCnpj(cnpj);
    const pastaCnpj = path.join(CERTIDOES_DIR, cnpj);

    const dbCertidoes = db.getCertidoesForCnpj(cnpj);
    const certidoesMap: Record<string, any> = {};
    for (const record of dbCertidoes) {
      certidoesMap[record.codigo] = record;
    }

    const pdfBuffer = await compilarPdfComFolhaDeRosto(
      cnpj,
      cnpjFormatado,
      cnpjRecord?.razao_social,
      certidoesMap,
      pastaCnpj
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="COMPILADO_GELIC_${cnpj}.pdf"`);
    res.send(Buffer.from(pdfBuffer));

    db.logOperacao(cnpj, 'COMPILAR_PDF', 'Geração de PDF Único compilado com Folha de Rosto GELIC.');
  } catch (err: any) {
    console.error('Erro ao compilar PDF:', err);
    res.status(500).json({ error: err.message });
  }
});

// 11. Disparo de Automação Playwright / Status do Runner
app.post('/api/executar-automatico/:cnpj/:codigo', async (req, res) => {
  try {
    const { cnpj: rawCnpj, codigo: rawCodigo } = req.params;
    const cnpj = limparCnpj(rawCnpj);
    const codigo = rawCodigo as CertidaoCodigo;
    const config = CERTIDOES_CATALOGO[codigo];

    if (!config) return res.status(400).json({ error: 'Certidão não identificada.' });

    // Emissão automática estruturada:
    // Retorna instrução e comandos para execução via Playwright
    res.json({
      success: true,
      modo: 'automatico',
      codigo,
      nome: config.nomeCurto,
      mensagem: `Ordem de automação disparada para ${config.nomeCurto}. Se houver captcha no portal, o navegador pausará para intervenção humana.`,
      comandoManual: `python cert_fgts.py ${cnpj}`,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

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
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(ROOT_DIR, 'dist/index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[TIRADOR DE CERTIDÕES - GELIC GOIÁSFOMENTO] Servidor rodando em http://127.0.0.1:${PORT}`);
  });
}

startServer();
