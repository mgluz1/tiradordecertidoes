import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.resolve(process.cwd(), 'certidoes.db');

export interface DbCertidaoRecord {
  id?: number;
  cnpj: string;
  codigo: string;
  filename: string;
  status: string;
  modo: string;
  data_emissao?: string;
  data_validade?: string;
  dias_ate_vencer?: number | null;
  situacao?: string;
  codigo_autenticidade?: string;
  numero_paginas?: number;
  tamanho_bytes?: number;
  observacoes?: string;
  atualizado_em?: string;
}

export interface DbCnpjRecord {
  cnpj: string;
  cnpj_formatado: string;
  razao_social?: string;
  criado_em: string;
  atualizado_em: string;
}

class CertidoesDatabase {
  private db: Database.Database;

  constructor() {
    this.db = new Database(DB_PATH);
    this.db.pragma('journal_mode = WAL');
    this.initTables();
  }

  private initTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS cnpjs (
        cnpj TEXT PRIMARY KEY,
        cnpj_formatado TEXT NOT NULL,
        razao_social TEXT,
        criado_em TEXT NOT NULL,
        atualizado_em TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS certidoes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cnpj TEXT NOT NULL,
        codigo TEXT NOT NULL,
        filename TEXT NOT NULL,
        status TEXT NOT NULL,
        modo TEXT NOT NULL DEFAULT 'manual',
        data_emissao TEXT,
        data_validade TEXT,
        dias_ate_vencer INTEGER,
        situacao TEXT,
        codigo_autenticidade TEXT,
        numero_paginas INTEGER,
        tamanho_bytes INTEGER,
        observacoes TEXT,
        atualizado_em TEXT NOT NULL,
        UNIQUE(cnpj, codigo)
      );

      CREATE TABLE IF NOT EXISTS historico_consultas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cnpj TEXT NOT NULL,
        acao TEXT NOT NULL,
        detalhe TEXT,
        timestamp TEXT NOT NULL
      );
    `);
  }

  public getCnpj(cnpj: string): DbCnpjRecord | undefined {
    const stmt = this.db.prepare('SELECT * FROM cnpjs WHERE cnpj = ?');
    return stmt.get(cnpj) as DbCnpjRecord | undefined;
  }

  public listCnpjs(): (DbCnpjRecord & { total_ok: number; total_certidoes: number })[] {
    const stmt = this.db.prepare(`
      SELECT 
        c.*,
        COALESCE(SUM(CASE WHEN cert.status = 'ok' THEN 1 ELSE 0 END), 0) as total_ok,
        COALESCE(COUNT(cert.id), 0) as total_certidoes
      FROM cnpjs c
      LEFT JOIN certidoes cert ON cert.cnpj = c.cnpj
      GROUP BY c.cnpj
      ORDER BY c.atualizado_em DESC
      LIMIT 20
    `);
    return stmt.all() as (DbCnpjRecord & { total_ok: number; total_certidoes: number })[];
  }

  public upsertCnpj(cnpj: string, cnpjFormatado: string, razaoSocial?: string) {
    const now = new Date().toISOString();
    const existing = this.getCnpj(cnpj);

    if (existing) {
      const stmt = this.db.prepare(`
        UPDATE cnpjs 
        SET cnpj_formatado = ?, razao_social = COALESCE(?, razao_social), atualizado_em = ?
        WHERE cnpj = ?
      `);
      stmt.run(cnpjFormatado, razaoSocial || null, now, cnpj);
    } else {
      const stmt = this.db.prepare(`
        INSERT INTO cnpjs (cnpj, cnpj_formatado, razao_social, criado_em, atualizado_em)
        VALUES (?, ?, ?, ?, ?)
      `);
      stmt.run(cnpj, cnpjFormatado, razaoSocial || null, now, now);
    }
  }

  public getCertidoesForCnpj(cnpj: string): DbCertidaoRecord[] {
    const stmt = this.db.prepare('SELECT * FROM certidoes WHERE cnpj = ?');
    return stmt.all(cnpj) as DbCertidaoRecord[];
  }

  public upsertCertidao(record: DbCertidaoRecord) {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO certidoes (
        cnpj, codigo, filename, status, modo, data_emissao, data_validade,
        dias_ate_vencer, situacao, codigo_autenticidade, numero_paginas,
        tamanho_bytes, observacoes, atualizado_em
      ) VALUES (
        @cnpj, @codigo, @filename, @status, @modo, @data_emissao, @data_validade,
        @dias_ate_vencer, @situacao, @codigo_autenticidade, @numero_paginas,
        @tamanho_bytes, @observacoes, @atualizado_em
      )
      ON CONFLICT(cnpj, codigo) DO UPDATE SET
        filename = excluded.filename,
        status = excluded.status,
        modo = excluded.modo,
        data_emissao = COALESCE(excluded.data_emissao, certidoes.data_emissao),
        data_validade = COALESCE(excluded.data_validade, certidoes.data_validade),
        dias_ate_vencer = excluded.dias_ate_vencer,
        situacao = COALESCE(excluded.situacao, certidoes.situacao),
        codigo_autenticidade = COALESCE(excluded.codigo_autenticidade, certidoes.codigo_autenticidade),
        numero_paginas = COALESCE(excluded.numero_paginas, certidoes.numero_paginas),
        tamanho_bytes = COALESCE(excluded.tamanho_bytes, certidoes.tamanho_bytes),
        observacoes = COALESCE(excluded.observacoes, certidoes.observacoes),
        atualizado_em = excluded.atualizado_em
    `);

    stmt.run({
      cnpj: record.cnpj,
      codigo: record.codigo,
      filename: record.filename,
      status: record.status,
      modo: record.modo || 'manual',
      data_emissao: record.data_emissao || null,
      data_validade: record.data_validade || null,
      dias_ate_vencer: record.dias_ate_vencer ?? null,
      situacao: record.situacao || null,
      codigo_autenticidade: record.codigo_autenticidade || null,
      numero_paginas: record.numero_paginas || null,
      tamanho_bytes: record.tamanho_bytes || null,
      observacoes: record.observacoes || null,
      atualizado_em: now,
    });

    // Atualiza timestamp do CNPJ
    this.db.prepare('UPDATE cnpjs SET atualizado_em = ? WHERE cnpj = ?').run(now, record.cnpj);
  }

  public deleteCertidao(cnpj: string, codigo: string) {
    const stmt = this.db.prepare('DELETE FROM certidoes WHERE cnpj = ? AND codigo = ?');
    stmt.run(cnpj, codigo);
  }

  public logOperacao(cnpj: string, acao: string, detalhe?: string) {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO historico_consultas (cnpj, acao, detalhe, timestamp)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(cnpj, acao, detalhe || null, now);
  }
}

export const db = new CertidoesDatabase();
