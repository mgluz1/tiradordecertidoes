import { describe, expect, it } from 'vitest';
import {
  CERTIDOES_CATALOGO,
  LISTA_CODIGOS_CERTIDOES,
  identificarTipoProvavelPreview,
  limparCnpj,
  mascararCnpj,
  validarCnpj,
} from '../src/types/certidoes';

/** Gera um CNPJ alfanumérico válido (14 caracteres) calculando os dígitos verificadores. */
function cnpjAlfanumerico(base12: string): string {
  const valor = (c: string) => c.charCodeAt(0) - 48;
  const dv = (texto: string, pesos: number[]) => {
    const soma = [...texto].reduce((acc, c, i) => acc + valor(c) * pesos[i], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = dv(base12, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = dv(base12 + d1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return `${base12}${d1}${d2}`;
}

describe('CNPJ', () => {
  it('valida CNPJ numérico (com e sem máscara)', () => {
    expect(validarCnpj('00.000.000/0001-91')).toBe(true);
    expect(validarCnpj('00000000000191')).toBe(true);
    expect(validarCnpj('00.000.000/0001-92')).toBe(false);
    expect(validarCnpj('11111111111111')).toBe(false);
    expect(validarCnpj('123')).toBe(false);
    expect(validarCnpj('')).toBe(false);
  });

  it('valida CNPJ alfanumérico', () => {
    const valido = cnpjAlfanumerico('12ABC34501DE');
    expect(valido).toHaveLength(14);
    expect(validarCnpj(valido)).toBe(true);
    expect(validarCnpj(valido.toLowerCase())).toBe(true);
    expect(validarCnpj(`${valido.slice(0, 13)}${(Number(valido[13]) + 1) % 10}`)).toBe(false);
  });

  it('aplica e remove a máscara', () => {
    expect(mascararCnpj('00000000000191')).toBe('00.000.000/0001-91');
    expect(mascararCnpj('12abc34501de35')).toBe('12.ABC.345/01DE-35');
    expect(limparCnpj(' 00.000.000/0001-91 ')).toBe('00000000000191');
    expect(limparCnpj('')).toBe('');
  });
});

describe('catálogo dos portais', () => {
  it('mantém os 7 portais oficiais em ordem, com URL https', () => {
    expect(LISTA_CODIGOS_CERTIDOES).toHaveLength(7);
    LISTA_CODIGOS_CERTIDOES.forEach((codigo, i) => {
      const cfg = CERTIDOES_CATALOGO[codigo];
      expect(cfg.numero).toBe(String(i + 1).padStart(2, '0'));
      expect(cfg.url).toMatch(/^https:\/\//);
      expect(cfg.passoAPasso.length).toBeGreaterThan(0);
    });
  });
});

describe('identificação provável do tipo pelo nome do arquivo', () => {
  it('reconhece os tipos conhecidos', () => {
    expect(identificarTipoProvavelPreview('DeclaracaoCADIN.pdf')).toBe('CADIN');
    expect(identificarTipoProvavelPreview('goiania.go.gov.br_sistemas_sccer_001.pdf')).toBe('Tributos Municipais');
    expect(identificarTipoProvavelPreview('Débitos Municipais.pdf')).toBe('Tributos Municipais');
    expect(identificarTipoProvavelPreview('SEFAZ_GO_2026.pdf')).toBe('SEFAZ-GO');
    expect(identificarTipoProvavelPreview('Trabalhista.pdf')).toBe('CNDT (provável)');
    expect(identificarTipoProvavelPreview('Receita Federal.pdf')).toBe('Receita Federal (provável)');
    expect(identificarTipoProvavelPreview('FGTS - VALIDADA.pdf')).toBe('FGTS');
  });

  it('usa o nome do arquivo quando não identifica', () => {
    expect(identificarTipoProvavelPreview('certidao_00000000000191.pdf')).toBe(
      'Certidão certidao_00000000000191 (tipo provável: CNDT)'
    );
    expect(identificarTipoProvavelPreview('Certidao-00000000000191.pdf')).toBe(
      'Certidão Certidao-00000000000191 (tipo provável: Receita Federal)'
    );
    expect(identificarTipoProvavelPreview('anexo_extra.pdf')).toBe(
      'Certidão anexo_extra (tipo provável: Não identificado)'
    );
  });
});
