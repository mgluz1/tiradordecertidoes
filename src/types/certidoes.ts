/**
 * Definições e tipos oficiais para as 7 certidões da GELIC (GoiásFomento)
 */

export type CertidaoCodigo =
  | '01_FGTS'
  | '02_FGTS_VALIDADA'
  | '03_RECEITA_FEDERAL'
  | '04_TRABALHISTA'
  | '05_SEFAZ'
  | '06_TRIBUTOS_MUNICIPAIS'
  | '07_CADIN';

export type ModoEmissao = 'manual' | 'automatico' | 'api';

export type StatusCertidao = 'pendente' | 'ok' | 'atencao' | 'vencida' | 'erro' | 'manual';

export interface CertidaoConfig {
  codigo: CertidaoCodigo;
  numero: string;
  nomeCurto: string;
  nomeCompleto: string;
  orgao: string;
  esfera: 'Federal' | 'Estadual' | 'Municipal';
  url: string;
  nomeArquivoPadrao: string;
  avisoEspecial?: string;
  modosDisponiveis: ModoEmissao[];
  modoPadrao: ModoEmissao;
  validadeDiasPadrao: number;
  dicaPortal?: string;
}

export interface CertidaoState {
  codigo: CertidaoCodigo;
  filename: string;
  status: StatusCertidao;
  modo: ModoEmissao;
  dataEmissao?: string;
  dataValidade?: string;
  diasAteVencer?: number | null;
  situacao?: string; // Ex: "Negativa", "Positiva com Efeitos de Negativa", "Regular"
  codigoAutenticidade?: string;
  numeroPaginas?: number;
  tamanhoBytes?: number;
  hasFile: boolean;
  urlFile?: string;
  observacoes?: string;
  atualizadoEm?: string;
}

export interface CnpjData {
  cnpj: string;
  cnpjFormatado: string;
  razaoSocial?: string;
  certidoes: Record<CertidaoCodigo, CertidaoState>;
  criadoEm?: string;
  atualizadoEm?: string;
}

export const CERTIDOES_CATALOGO: Record<CertidaoCodigo, CertidaoConfig> = {
  '01_FGTS': {
    codigo: '01_FGTS',
    numero: '01',
    nomeCurto: 'FGTS - CRF',
    nomeCompleto: 'Certificado de Regularidade do FGTS (CRF)',
    orgao: 'Caixa Econômica Federal',
    esfera: 'Federal',
    url: 'https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf',
    nomeArquivoPadrao: '01_FGTS.pdf',
    modosDisponiveis: ['manual', 'automatico', 'api'],
    modoPadrao: 'manual',
    validadeDiasPadrao: 30,
    avisoEspecial: 'Mesmo portal do Histórico (02). Após informar o CNPJ, clicar em "Certificado de Regularidade do FGTS - CRF".',
    dicaPortal: 'Após consulta do CNPJ, clique no link de postback "Certificado de Regularidade do FGTS - CRF" e salve o documento impresso/gerado.',
  },
  '02_FGTS_VALIDADA': {
    codigo: '02_FGTS_VALIDADA',
    numero: '02',
    nomeCurto: 'FGTS - Histórico',
    nomeCompleto: 'Histórico do Empregador (FGTS Validada)',
    orgao: 'Caixa Econômica Federal',
    esfera: 'Federal',
    url: 'https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf',
    nomeArquivoPadrao: '02_FGTS_VALIDADA.pdf',
    modosDisponiveis: ['manual', 'automatico', 'api'],
    modoPadrao: 'manual',
    validadeDiasPadrao: 30,
    avisoEspecial: 'Emitida na mesma sessão da Caixa (01). Clicar na opção "Consulta Histórico do Empregador".',
    dicaPortal: 'Na mesma tela de resultado da Caixa, selecione "Consulta Histórico do Empregador" para obter o espelho de validação.',
  },
  '03_RECEITA_FEDERAL': {
    codigo: '03_RECEITA_FEDERAL',
    numero: '03',
    nomeCurto: 'Receita Federal e PGFN',
    nomeCompleto: 'Certidão Negativa de Débitos Relativos a Créditos Tributários Federais e à Dívida Ativa da União',
    orgao: 'Receita Federal / PGFN',
    esfera: 'Federal',
    url: 'https://servicos.receitafederal.gov.br/servico/certidoes/#/home/cnpj',
    nomeArquivoPadrao: '03_RECEITA_FEDERAL.pdf',
    modosDisponiveis: ['manual', 'automatico', 'api'],
    modoPadrao: 'manual',
    validadeDiasPadrao: 180,
    dicaPortal: 'Informe o CNPJ no campo e clique em Consultar. A certidão conjunta RFB/PGFN é emitida em PDF.',
  },
  '04_TRABALHISTA': {
    codigo: '04_TRABALHISTA',
    numero: '04',
    nomeCurto: 'Trabalhista (CNDT)',
    nomeCompleto: 'Certidão Negativa de Débitos Trabalhistas (CNDT)',
    orgao: 'Tribunal Superior do Trabalho - TST',
    esfera: 'Federal',
    url: 'https://www.tst.jus.br/certidao1',
    nomeArquivoPadrao: '04_TRABALHISTA.pdf',
    modosDisponiveis: ['manual', 'automatico', 'api'],
    modoPadrao: 'manual',
    validadeDiasPadrao: 180,
    avisoEspecial: 'O TST pode ativar verificação hCaptcha ou bloquear scripts automatizados (acesso negado). Modo manual sempre garantido.',
    dicaPortal: 'Clique em "Emitir Certidão", digite o CNPJ e resolva o captcha caso solicitado.',
  },
  '05_SEFAZ': {
    codigo: '05_SEFAZ',
    numero: '05',
    nomeCurto: 'SEFAZ-GO (Estadual)',
    nomeCompleto: 'Certidão de Débito Inscrito em Dívida Ativa e Regularidade Fiscal Estadual',
    orgao: 'Secretaria da Economia de Goiás (SEFAZ-GO)',
    esfera: 'Estadual',
    url: 'https://www.sefaz.go.gov.br/Certidao/Emissao/',
    nomeArquivoPadrao: '05_SEFAZ.pdf',
    modosDisponiveis: ['manual', 'automatico', 'api'],
    modoPadrao: 'manual',
    validadeDiasPadrao: 90,
    avisoEspecial: 'Portal oficial de Goiás. Se houver proteção de WAF/bloqueio automático, utilizar o modo manual assistido.',
    dicaPortal: 'Selecione "Pessoa Jurídica", informe o CNPJ e clique em Emitir.',
  },
  '06_TRIBUTOS_MUNICIPAIS': {
    codigo: '06_TRIBUTOS_MUNICIPAIS',
    numero: '06',
    nomeCurto: 'Tributos Municipais (Goiânia)',
    nomeCompleto: 'Certidão Negativa de Débitos de Tributos Municipais (SCCER)',
    orgao: 'Prefeitura de Goiânia',
    esfera: 'Municipal',
    url: 'https://www.goiania.go.gov.br/sistemas/sccer/asp/sccer00300f0.asp',
    nomeArquivoPadrao: '06_TRIBUTOS_MUNICIPAIS.pdf',
    modosDisponiveis: ['manual', 'automatico', 'api'],
    modoPadrao: 'manual',
    validadeDiasPadrao: 60,
    avisoEspecial: 'ATENÇÃO: Possui captcha de imagem tradicional obrigatório. O campo é identificado como "CPF/CNPJ".',
    dicaPortal: 'Preencha o campo "CPF/CNPJ" e digite os caracteres da imagem captcha exibida na tela.',
  },
  '07_CADIN': {
    codigo: '07_CADIN',
    numero: '07',
    nomeCurto: 'CADIN Estadual (Goiás)',
    nomeCompleto: 'Declaração de Inexistência de Registro no CADIN Estadual',
    orgao: 'SEFAZ-GO / CADIN Estadual',
    esfera: 'Estadual',
    url: 'https://cdn-consultas.sefaz.go.gov.br/cdn-consultas/pendencia/report/DeclaracaoCADIN',
    nomeArquivoPadrao: '07_CADIN.pdf',
    modosDisponiveis: ['manual', 'automatico', 'api'],
    modoPadrao: 'manual',
    validadeDiasPadrao: 30,
    dicaPortal: 'Informe o CNPJ da entidade ou município credenciado para gerar a declaração CADIN.',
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
 * Validação rigorosa de CNPJ brasileiro:
 * Suporta o formato numérico padrão de 14 dígitos (com cálculo de dígitos verificadores)
 * E também o novo formato alfanumérico da Receita Federal (IN RFB nº 2.229/2024),
 * no qual os 12 primeiros caracteres podem ser letras (A-Z) ou algarismos (0-9)
 * e os 2 últimos são dígitos verificadores calculados pelo valor ASCII - 48.
 */
export function validarCnpj(valor: string): boolean {
  if (!valor) return false;
  const limpo = valor.trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (limpo.length !== 14) return false;

  // Se for puramente numérico com todos os dígitos iguais (ex: 00000000000000)
  if (/^(\d)\1{13}$/.test(limpo)) return false;

  // Cálculo dos dígitos verificadores pelo padrão alfanumérico/numérico oficial RFB
  const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const getValorCaractere = (c: string): number => {
    const code = c.charCodeAt(0);
    // Para '0'-'9', código ASCII 48 a 57 => 0 a 9
    // Para 'A'-'Z', código ASCII 65 a 90 => code - 48
    return code - 48;
  };

  try {
    let soma1 = 0;
    for (let i = 0; i < 12; i++) {
      soma1 += getValorCaractere(limpo[i]) * pesos1[i];
    }
    let resto1 = soma1 % 11;
    let dig1 = resto1 < 2 ? 0 : 11 - resto1;
    if (parseInt(limpo[12], 10) !== dig1) return false;

    let soma2 = 0;
    for (let i = 0; i < 13; i++) {
      soma2 += getValorCaractere(limpo[i]) * pesos2[i];
    }
    let resto2 = soma2 % 11;
    let dig2 = resto2 < 2 ? 0 : 11 - resto2;
    return parseInt(limpo[13], 10) === dig2;
  } catch {
    return false;
  }
}

/**
 * Aplica máscara de CNPJ: XX.XXX.XXX/XXXX-XX
 */
export function mascararCnpj(valor: string): string {
  if (!valor) return '';
  const limpo = valor.trim().toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14);
  if (limpo.length <= 2) return limpo;
  if (limpo.length <= 5) return `${limpo.slice(0, 2)}.${limpo.slice(2)}`;
  if (limpo.length <= 8) return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5)}`;
  if (limpo.length <= 12) return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 8)}/${limpo.slice(8)}`;
  return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 8)}/${limpo.slice(8, 12)}-${limpo.slice(12, 14)}`;
}

/**
 * Limpa o CNPJ mantendo apenas caracteres alfanuméricos válidos
 */
export function limparCnpj(valor: string): string {
  if (!valor) return '';
  return valor.trim().toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14);
}

/**
 * Calcula os dias restantes até o vencimento a partir de uma string de data (YYYY-MM-DD ou DD/MM/YYYY)
 */
export function calcularDiasAteVencer(dataStr?: string): number | null {
  if (!dataStr) return null;
  let dataValidade: Date;

  if (dataStr.includes('/')) {
    const partes = dataStr.split('/');
    if (partes.length === 3) {
      dataValidade = new Date(parseInt(partes[2], 10), parseInt(partes[1], 10) - 1, parseInt(partes[0], 10));
    } else {
      return null;
    }
  } else {
    dataValidade = new Date(dataStr);
  }

  if (isNaN(dataValidade.getTime())) return null;

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  dataValidade.setHours(0, 0, 0, 0);

  const diffMs = dataValidade.getTime() - hoje.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}
