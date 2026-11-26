import React from 'react';
import { Database, ShieldCheck, History, ArrowUpRight, CheckCircle2 } from 'lucide-react';

interface HeaderProps {
  totalOk: number;
  totalCertidoes: number;
  onOpenHistorico: () => void;
  historicoCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  totalOk,
  totalCertidoes,
  onOpenHistorico,
  historicoCount,
}) => {
  return (
    <header className="bg-white border-b border-[#e5e2db] sticky top-0 z-30">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Identificação Institucional GoiásFomento / GELIC */}
        <div className="flex items-center gap-4">
          <div className="bg-[#f8f7f4] p-1.5 rounded-lg border border-[#e5e2db] flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/image_b3a3c2e1.png"
              alt="GoiásFomento"
              className="h-8 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="hidden sm:block">
            <div className="flex items-center gap-2">
              <span className="eyebrow text-[#2d6a4f]">
                GELIC · Gerência de Licitações e Contratos
              </span>
              <span className="text-xs text-[#cfcac0]">/</span>
              <span className="text-xs font-mono text-[#5b6577]">GoiásFomento</span>
            </div>
            <h1 className="font-display text-lg lg:text-xl font-bold tracking-tight text-[#0f172a] leading-none mt-0.5">
              Tirador de Certidões
            </h1>
          </div>
        </div>

        {/* Indicadores de Sistema & Ações */}
        <div className="flex items-center gap-2.5">
          {/* Badge: Processamento 100% Local (estilo Conciliador) */}
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#e7f0e9] border border-[#d3e4d8] text-xs font-medium text-[#1b4332]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1b4332]" />
            <span className="font-mono text-[11px] tracking-wide">100% Local · Sem Nuvem</span>
          </div>

          {/* Contador de Regularidade */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#f3f1ec] border border-[#e5e2db] text-xs">
            <span className="text-[#5b6577]">Conferência:</span>
            <span className="font-mono font-bold text-[#0f172a] tabular-nums">
              {totalOk}/{totalCertidoes} regulares
            </span>
          </div>

          {/* Botão de Histórico */}
          <button
            onClick={onOpenHistorico}
            type="button"
            className="btn-secondary-ghost h-9 px-3 text-xs flex items-center gap-1.5 shadow-sm"
          >
            <History className="w-3.5 h-3.5 text-[#5b6577]" />
            <span className="font-medium">Histórico ({historicoCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
};
