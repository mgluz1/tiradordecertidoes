import React from 'react';
import { ExternalLink, Layers, RotateCcw } from 'lucide-react';

export type ActiveTab = 'portais' | 'unificar';

interface HeaderProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  totalMarcadas: number;
  totalArquivosLote: number;
  onLimparSessao: () => void;
  temDadosNaSessao: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onChangeTab,
  totalMarcadas,
  totalArquivosLote,
  onLimparSessao,
  temDadosNaSessao,
}) => {
  return (
    <header className="bg-white border-b border-[#e5e2db] sticky top-0 z-30 shrink-0">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Zona 1: Marca GoiásFomento / GELIC */}
        <div className="flex items-center gap-3 shrink-0">
          <img
            src="/assets/aistudio/image_b3a3c2e1.png"
            alt="GoiásFomento"
            className="h-7 w-auto object-contain shrink-0"
            referrerPolicy="no-referrer"
          />
          <span className="h-5 w-px bg-[#e5e2db] hidden sm:block" aria-hidden="true" />
          <div className="hidden sm:flex items-baseline gap-2 whitespace-nowrap">
            <span className="font-display text-[17px] font-bold tracking-tight text-[#0f172a]">
              Tirador de Certidões
            </span>
            <span className="text-xs font-mono text-[#5b6577]">GELIC</span>
          </div>
        </div>

        {/* Zona 2: Navegação (Portais Manuais | Unificar Certidões) */}
        <nav className="flex items-center gap-1 bg-[#f3f1ec] p-1 rounded-[8px] border border-[#e5e2db]">
          <button
            type="button"
            onClick={() => onChangeTab('portais')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-[6px] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'portais'
                ? 'bg-white text-[#0f172a] shadow-xs'
                : 'text-[#5b6577] hover:text-[#0f172a]'
            }`}
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#1b4332]" />
            <span>Portais (Manual)</span>
            <span className="font-mono text-[11px] tabular-nums text-[#5b6577]">
              {totalMarcadas}/7
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('unificar')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-[6px] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'unificar'
                ? 'bg-white text-[#0f172a] shadow-xs'
                : 'text-[#5b6577] hover:text-[#0f172a]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#1b4332]" />
            <span>Unificar PDFs</span>
            {totalArquivosLote > 0 && (
              <span className="font-mono text-[11px] tabular-nums text-[#1b4332]">
                {totalArquivosLote}/8
              </span>
            )}
          </button>
        </nav>

        {/* Zona 3: Limpar sessão */}
        <div className="flex items-center gap-3 shrink-0 min-w-[24px] justify-end">
          {temDadosNaSessao && (
            <button
              type="button"
              onClick={onLimparSessao}
              className="btn-secondary-ghost h-8 px-2.5 text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="Limpar CNPJ, marcações e arquivos selecionados"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#5b6577]" />
              <span className="hidden sm:inline">Nova consulta</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
