/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tirador de Certidões - GELIC / GoiásFomento
 * Painel Web sem banco de dados: Direcionamento Manual dos 7 Portais + Unificação Fiel (pdf-lib, no navegador)
 */

import React, { useState, useCallback } from 'react';
import { Header, ActiveTab } from './components/Header';
import { CnpjControlBar } from './components/CnpjControlBar';
import { CertidaoCard } from './components/CertidaoCard';
import { UnificarCertidoesView, ArquivoFila } from './components/UnificarCertidoesView';
import {
  CertidaoCodigo,
  CERTIDOES_CATALOGO,
  LISTA_CODIGOS_CERTIDOES,
  limparCnpj,
} from './types/certidoes';
import { AlertCircle, CheckCircle2, Info, Layers, ArrowRight } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('portais');
  const [cnpj, setCnpj] = useState<string>('');
  const [marcadas, setMarcadas] = useState<Partial<Record<CertidaoCodigo, boolean>>>({});
  const [arquivosLote, setArquivosLote] = useState<ArquivoFila[]>([]);
  const [toast, setToast] = useState<{
    tipo: 'sucesso' | 'erro' | 'info';
    mensagem: string;
  } | null>(null);

  const exibirToast = useCallback(
    (tipo: 'sucesso' | 'erro' | 'info', mensagem: string) => {
      setToast({ tipo, mensagem });
      setTimeout(() => {
        setToast((atual) => (atual?.mensagem === mensagem ? null : atual));
      }, 3800);
    },
    []
  );

  const handleAbrirPortalComCopia = (codigo: CertidaoCodigo) => {
    const cfg = CERTIDOES_CATALOGO[codigo];
    const limpo = limparCnpj(cnpj);
    if (limpo) {
      navigator.clipboard.writeText(limpo).catch(() => {});
    }
    window.open(cfg.url, '_blank', 'noopener,noreferrer');
    exibirToast(
      'info',
      limpo
        ? `Portal ${cfg.numero} aberto e CNPJ copiado.`
        : `Portal ${cfg.numero} (${cfg.orgao}) aberto em nova aba.`
    );
  };

  const handleToggleBaixada = (codigo: CertidaoCodigo) => {
    setMarcadas((prev) => ({ ...prev, [codigo]: !prev[codigo] }));
  };

  const handleLimparSessao = () => {
    setCnpj('');
    setMarcadas({});
    setArquivosLote([]);
    exibirToast('info', 'Sessão limpa para nova consulta.');
  };

  const totalMarcadas = LISTA_CODIGOS_CERTIDOES.filter((c) => marcadas[c]).length;
  const temDadosNaSessao =
    limparCnpj(cnpj).length > 0 || totalMarcadas > 0 || arquivosLote.length > 0;

  return (
    <div className="min-h-screen bg-[#f8f7f4] flex flex-col font-body text-[#0f172a]">
      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        totalMarcadas={totalMarcadas}
        totalArquivosLote={arquivosLote.length}
        onLimparSessao={handleLimparSessao}
        temDadosNaSessao={temDadosNaSessao}
      />

      <CnpjControlBar
        cnpj={cnpj}
        onChangeCnpj={setCnpj}
        onIrParaUnificar={() => setActiveTab('unificar')}
        totalMarcadas={totalMarcadas}
        mostrarAcoesPortais={activeTab === 'portais'}
      />

      {activeTab === 'portais' ? (
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-3.5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-2 border-b border-[#e5e2db] shrink-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h2 className="font-display text-lg font-bold text-[#0f172a]">
                Portais oficiais de regularidade
              </h2>
              <span className="eyebrow text-[#2d6a4f]">7 CERTIDÕES · MANUAL</span>
            </div>
            <p className="text-xs text-[#5b6577]">
              Clique em <strong>Abrir portal</strong> para copiar o CNPJ e ir direto ao órgão emissor.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 gap-4 flex-1 lg:max-h-[560px]">
            {LISTA_CODIGOS_CERTIDOES.map((codigo) => (
              <CertidaoCard
                key={codigo}
                config={CERTIDOES_CATALOGO[codigo]}
                cnpj={cnpj}
                marcadaBaixada={Boolean(marcadas[codigo])}
                onToggleBaixada={handleToggleBaixada}
                onAbrirPortalComCopia={handleAbrirPortalComCopia}
              />
            ))}

            {/* 8º card: transição natural para unificar as certidões baixadas */}
            <aside className="bg-[#f3f1ec]/80 border border-[#e5e2db] rounded-[14px] p-4 sm:p-5 flex flex-col justify-between gap-4 h-full">
              <div className="space-y-2">
                <span className="eyebrow text-[#2d6a4f] block">08 · PASSO FINAL</span>
                <h3 className="font-display text-[17px] font-bold text-[#0f172a] leading-snug">
                  Unificar certidões em um único PDF
                </h3>
                <p className="text-[13px] text-[#5b6577] leading-relaxed">
                  Envie até <strong>8 arquivos</strong> (PDF, JPG ou PNG), defina a ordem e gere o PDF único sem alterar QR codes ou páginas.
                </p>
              </div>

              <div className="pt-3 border-t border-[#e5e2db] flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#5b6577] tabular-nums">
                  {totalMarcadas}/7 marcadas
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('unificar')}
                  className="btn-primary-green h-9 px-3.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Unificar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </aside>
          </div>
        </main>
      ) : (
        <main className="flex-1">
          <UnificarCertidoesView
            cnpj={cnpj}
            arquivos={arquivosLote}
            onChangeArquivos={setArquivosLote}
            onNotificar={exibirToast}
          />
        </main>
      )}

      <footer className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 border-t border-[#e5e2db] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5b6577] shrink-0">
        <span>GoiásFomento · GELIC — Gerência de Licitações e Contratos</span>
        <span className="font-mono text-[11px]">
          Processamento local no navegador · Nenhum arquivo sai do seu computador
        </span>
      </footer>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`px-4 py-2.5 rounded-[8px] shadow-lg border text-xs font-medium flex items-center gap-2 max-w-md ${
              toast.tipo === 'sucesso'
                ? 'bg-[#e7f0e9] border-[#d3e4d8] text-[#1b4332]'
                : toast.tipo === 'erro'
                ? 'bg-[#fdecea] border-[#fecdca] text-[#b42318]'
                : 'bg-[#0f172a] border-[#334155] text-white'
            }`}
          >
            {toast.tipo === 'sucesso' && <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1b4332]" />}
            {toast.tipo === 'erro' && <AlertCircle className="w-4 h-4 shrink-0 text-[#b42318]" />}
            {toast.tipo === 'info' && <Info className="w-4 h-4 text-[#86d6a8] shrink-0" />}
            <span>{toast.mensagem}</span>
          </div>
        </div>
      )}
    </div>
  );
}
