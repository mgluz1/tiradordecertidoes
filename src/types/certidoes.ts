/**
 * Catálogo dos 7 portais oficiais de certidões da GELIC (GoiásFomento),
 * validação de CNPJ (numérico e alfanumérico) e tipos do relatório de unificação.
 */

export type CertidaoCodigo =
  | '01_FGTS'
  | '02_FGTS_VALIDADA'
  | '03_RECEITA_FEDERAL'
  | '04_TRABALHISTA'
  | '05_SEFAZ'
  | '06_TRIBUTOS_MUNICIPAIS'
  | '07_CADIN';

export interface CertidaoConfig {
  codigo: CertidaoCodigo;
  numero: string;
  nomeCurto: string;
  nomeCompleto: string;
  orgao: string;
  esfera: 'Federal' | 'Estadual' | 'Municipal';
  url: string;
  dicaPortal: string;
  alertaPortal?: string;
  passoAPasso: string[];
}

export interface MergeReportItem {
  nome: string;
  tipo_provavel: string;
  paginas: number;
  convertido: boolean;
}

export interface MergeReport {
  itens: MergeReportItem[];
  total_paginas: number;
  tamanho_bytes: number;
  nome_arquivo_saida: string;
  mensagem_fidelidade: string;
}

export const CERTIDOES_CATALOGO: Record<CertidaoCodigo, CertidaoConfig> = {
  '01_FGTS': {
    codigo: '01_FGTS',
    numero: '01',
    nomeCurto: 'FGTS — Certificado (CRF)',
    nomeCompleto: 'Certificado de Regularidade do FGTS (CRF)',
    orgao: 'Caixa Econômica Federal',
    esfera: 'Federal',
    url: 'https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf',
    dicaPortal: 'Informe o CNPJ e clique em "Certificado de Regularidade do FGTS - CRF".',
    alertaPortal: 'Mesmo portal do item 02 (Histórico).',
    passoAPasso: [
      'Cole o CNPJ sem pontuação no campo Inscrição e clique em Consultar.',
      'Clique no link "Certificado de Regularidade do FGTS - CRF" (postback JSF).',
      'Clique em Visualizar / Imprimir e salve em PDF.',
    ],
  },
  '02_FGTS_VALIDADA': {
    codigo: '02_FGTS_VALIDADA',
    numero: '02',
    nomeCurto: 'FGTS — Histórico do Empregador',
    nomeCompleto: 'Histórico do Empregador (FGTS Validada)',
    orgao: 'Caixa Econômica Federal',
    esfera: 'Federal',
    url: 'https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf',
    dicaPortal: 'Na mesma tela da Caixa, clique em "Consulta Histórico do Empregador".',
    alertaPortal: 'Emitida na mesma sessão do item 01.',
    passoAPasso: [
      'Aproveite a consulta aberta na Caixa Econômica Federal.',
      'Clique em "Consulta Histórico do Empregador" (postback JSF).',
      'Imprima ou salve a página como PDF.',
    ],
  },
  '03_RECEITA_FEDERAL': {
    codigo: '03_RECEITA_FEDERAL',
    numero: '03',
    nomeCurto: 'Receita Federal e PGFN',
    nomeCompleto: 'Certidão de Débitos Relativos a Créditos Tributários Federais e à Dívida Ativa da União',
    orgao: 'Receita Federal / PGFN',
    esfera: 'Federal',
    url: 'https://servicos.receitafederal.gov.br/servico/certidoes/#/home/cnpj',
    dicaPortal: 'Informe o CNPJ, resolva o hCaptcha e baixe o PDF da certidão conjunta.',
    passoAPasso: [
      'Cole o CNPJ no campo principal do serviço de certidões.',
      'Resolva o desafio hCaptcha exibido na tela.',
      'Baixe o arquivo PDF oficial gerado pelo portal.',
    ],
  },
  '04_TRABALHISTA': {
    codigo: '04_TRABALHISTA',
    numero: '04',
    nomeCurto: 'Trabalhista (CNDT)',
    nomeCompleto: 'Certidão Negativa de Débitos Trabalhistas (CNDT)',
    orgao: 'Tribunal Superior do Trabalho — TST',
    esfera: 'Federal',
    url: 'https://www.tst.jus.br/certidao1',
    dicaPortal: 'Clique em "Emitir Certidão", informe o CNPJ e conclua a verificação.',
    passoAPasso: [
      'Na página do TST, clique em "Emitir Certidão".',
      'Cole o CNPJ e resolva o captcha solicitado.',
      'Clique em Emitir para baixar o PDF da CNDT.',
    ],
  },
  '05_SEFAZ': {
    codigo: '05_SEFAZ',
    numero: '05',
    nomeCurto: 'SEFAZ-GO (Estadual)',
    nomeCompleto: 'Certidão de Débito Inscrito em Dívida Ativa Estadual',
    orgao: 'Secretaria da Economia de Goiás',
    esfera: 'Estadual',
    url: 'https://www.sefaz.go.gov.br/Certidao/Emissao/',
    dicaPortal: 'Selecione "Pessoa Jurídica", informe o CNPJ e clique em Emitir.',
    passoAPasso: [
      'Marque "Pessoa Jurídica" no portal da SEFAZ-GO.',
      'Cole o CNPJ e clique em Emitir Certidão.',
      'Salve o PDF gerado.',
    ],
  },
  '06_TRIBUTOS_MUNICIPAIS': {
    codigo: '06_TRIBUTOS_MUNICIPAIS',
    numero: '06',
    nomeCurto: 'Tributos Municipais (Goiânia)',
    nomeCompleto: 'Certidão Negativa de Tributos Municipais (SCCER)',
    orgao: 'Prefeitura de Goiânia',
    esfera: 'Municipal',
    url: 'https://www.goiania.go.gov.br/sistemas/sccer/asp/sccer00300f0.asp',
    dicaPortal: 'Preencha o campo "CPF/CNPJ" e digite os caracteres do captcha de imagem.',
    alertaPortal: 'Captcha de imagem obrigatório.',
    passoAPasso: [
      'Localize o campo "CPF/CNPJ" no formulário SCCER.',
      'Cole o CNPJ e digite manualmente as letras/números da imagem.',
      'Gere e salve a certidão em PDF.',
    ],
  },
  '07_CADIN': {
    codigo: '07_CADIN',
    numero: '07',
    nomeCurto: 'CADIN Estadual (Goiás)',
    nomeCompleto: 'Declaração de Inexistência de Registro no CADIN Estadual',
    orgao: 'SEFAZ-GO / CADIN Estadual',
    esfera: 'Estadual',
    url: 'https://cdn-consultas.sefaz.go.gov.br/cdn-consultas/pendencia/report/DeclaracaoCADIN',
    dicaPortal: 'Informe o CNPJ da entidade ou município credenciado para gerar a declaração.',
    passoAPasso: [
      'Cole o CNPJ no formulário do CADIN Estadual.',
      'Conclua a verificação exibida pelo portal.',
      'Baixe a declaração em PDF.',
    ],
  },
};

export const LISTA_CODIGOS_CERTIDOES: CertidaoCodigo[] = [
  '01_FGTS',
  '02_FGTS_VALIDADA',
  '03_RECEITA_FEDERAL',
  '04_TRABALHISTA',
  '05_SEFAZ',
  '06_TRIBUTOS_MUNICIPAIS',
  '07_CADIN',
];

/**
 * Validação rigorosa de CNPJ brasileiro (padrão numérico e novo alfanumérico IN RFB 2.229/2024).
 */
export function validarCnpj(valor: string): boolean {
  if (!valor) return false;
  const limpo = valor.trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (limpo.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(limpo)) return false;
  if (!/^\d{2}$/.test(limpo.slice(12, 14))) return false;

  const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const getValor = (c: string): number => c.charCodeAt(0) - 48;

  try {
    let soma1 = 0;
    for (let i = 0; i < 12; i++) soma1 += getValor(limpo[i]) * pesos1[i];
    const r1 = soma1 % 11;
    const d1 = r1 < 2 ? 0 : 11 - r1;
    if (parseInt(limpo[12], 10) !== d1) return false;

    let soma2 = 0;
    for (let i = 0; i < 13; i++) soma2 += getValor(limpo[i]) * pesos2[i];
    const r2 = soma2 % 11;
    const d2 = r2 < 2 ? 0 : 11 - r2;
    return parseInt(limpo[13], 10) === d2;
  } catch {
    return false;
  }
}

export function mascararCnpj(valor: string): string {
  if (!valor) return '';
  const limpo = valor.trim().toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14);
  if (limpo.length <= 2) return limpo;
  if (limpo.length <= 5) return `${limpo.slice(0, 2)}.${limpo.slice(2)}`;
  if (limpo.length <= 8) return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5)}`;
  if (limpo.length <= 12) return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 8)}/${limpo.slice(8)}`;
  return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 8)}/${limpo.slice(8, 12)}-${limpo.slice(12, 14)}`;
}

export function limparCnpj(valor: string): string {
  if (!valor) return '';
  return valor.trim().toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14);
}

/**
 * Pré-visualização no cliente do tipo provável pelo nome do arquivo (espelha certidoes/merge.py).
 * Apenas informativo — nunca usado para reordenar.
 */
export function identificarTipoProvavelPreview(nomeArquivo: string): string {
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
