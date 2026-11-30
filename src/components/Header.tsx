import React, { useEffect, useState } from 'react';
import { ExternalLink, Layers, RotateCcw, ShieldCheck } from 'lucide-react';

export type ActiveTab = 'portais' | 'unificar';

interface HeaderProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  totalMarcadas: number;
  totalArquivosLote: number;
  onLimparSessao: () => void;
  temDadosNaSessao: boolean;
}

const TOTAL_PORTAIS = 7;
const TOTAL_ARQUIVOS = 8;

/**
 * Faixa de progresso na borda inferior do navbar: um segmento por certidão (Portais)
 * ou por arquivo do lote (Unificar). Completa, muda para o ocre institucional.
 */
const FaixaProgresso: React.FC<{ total: number; preenchidos: number; descricao: string }> = ({
  total,
  preenchidos,
  descricao,
}) => {
  const completo = preenchidos >= total;
  return (
    <div
      role="img"
      aria-label={descricao}
      title={descricao}
      className="absolute inset-x-0 bottom-0 h-[3px] flex gap-[3px]"
    >
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="relative flex-1 bg-[#e5e2db] overflow-hidden">
          <span
            className={`absolute inset-0 origin-left transition-[transform,background-color] duration-500 ease-out motion-reduce:transition-none ${
              completo ? 'bg-[#b87d2b]' : 'bg-[#2d6a4f]'
            }`}
            style={{
              transform: `scaleX(${i < preenchidos ? 1 : 0})`,
              transitionDelay: `${i * 45}ms`,
            }}
          />
        </span>
      ))}
    </div>
  );
};

const FOCO =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d6a4f]';

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onChangeTab,
  totalMarcadas,
  totalArquivosLote,
  onLimparSessao,
  temDadosNaSessao,
}) => {
  const [rolou, setRolou] = useState(false);

  useEffect(() => {
    const aoRolar = () => setRolou(window.scrollY > 4);
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => window.removeEventListener('scroll', aoRolar);
  }, []);

  const emPortais = activeTab === 'portais';
  const descricaoProgresso = emPortais
    ? `${totalMarcadas} de ${TOTAL_PORTAIS} certidões marcadas como baixadas`
    : `${totalArquivosLote} de ${TOTAL_ARQUIVOS} arquivos no lote`;

  const classeAba = (ativa: boolean) =>
    `relative z-10 h-9 px-2 sm:px-4 flex items-center justify-center gap-2 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors duration-200 ${FOCO} ${
      ativa ? 'text-[#1b4332]' : 'text-[#5b6577] hover:text-[#0f172a]'
    }`;

  return (
    <header
      className={`sticky top-0 z-30 shrink-0 bg-white/85 backdrop-blur-md border-b border-[#e5e2db] transition-shadow duration-300 ${
        rolou ? 'shadow-[0_6px_20px_-12px_rgba(15,23,42,0.25)]' : ''
      }`}
    >
      <div className="relative">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 md:py-0 md:h-16 grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-2.5 md:gap-x-6">
          {/* Marca */}
          <div className="order-1 flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/image_b3a3c2e1.png"
              alt="GoiásFomento"
              className="h-8 w-auto object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="h-8 w-px bg-[#e5e2db] hidden lg:block" aria-hidden="true" />
            <div className="hidden lg:block leading-tight min-w-0">
              <p className="font-display text-[17px] font-bold tracking-tight text-[#0f172a] truncate">
                Tirador de Certidões
              </p>
              <p className="text-[11.5px] text-[#5b6577] truncate">
                Gerência de Licitações e Contratos
              </p>
            </div>
          </div>

          {/* Abas: controle segmentado com indicador deslizante */}
          <nav
            aria-label="Seções do aplicativo"
            className="order-3 col-span-2 md:order-2 md:col-span-1 relative grid grid-cols-2 p-1 rounded-full bg-[#f1eee8] border border-[#e5e2db] justify-self-stretch md:justify-self-center"
          >
            <span
              aria-hidden="true"
              className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-[0_1px_3px_rgba(15,23,42,0.12),0_0_0_1px_rgba(15,23,42,0.04)] transition-transform duration-300 ease-[cubic-bezier(0.3,0.9,0.3,1)] motion-reduce:transition-none ${
                emPortais ? 'translate-x-0' : 'translate-x-full'
              }`}
            />
            <button
              type="button"
              onClick={() => onChangeTab('portais')}
              aria-current={emPortais ? 'page' : undefined}
              className={classeAba(emPortais)}
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Portais</span>
              <span
                className={`min-w-[2.25rem] px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums text-center transition-colors ${
                  totalMarcadas >= TOTAL_PORTAIS
                    ? 'bg-[#b87d2b] text-white'
                    : totalMarcadas > 0
                      ? 'bg-[#1b4332] text-white'
                      : 'bg-[#e7e3da] text-[#5b6577]'
                }`}
              >
                {totalMarcadas}/{TOTAL_PORTAIS}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('unificar')}
              aria-current={!emPortais ? 'page' : undefined}
              className={classeAba(!emPortais)}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Unificar PDFs</span>
              {totalArquivosLote > 0 && (
                <span
                  className={`min-w-[2.25rem] px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums text-center ${
                    totalArquivosLote >= TOTAL_ARQUIVOS
                      ? 'bg-[#b87d2b] text-white'
                      : 'bg-[#1b4332] text-white'
                  }`}
                >
                  {totalArquivosLote}/{TOTAL_ARQUIVOS}
                </span>
              )}
            </button>
          </nav>

          {/* Privacidade + nova consulta */}
          <div className="order-2 md:order-3 flex items-center gap-3 justify-self-end">
            <span
              className="hidden xl:inline-flex items-center gap-1.5 text-[12px] text-[#5b6577]"
              title="Os arquivos e o CNPJ não saem do seu computador"
            >
              <ShieldCheck className="w-4 h-4 text-[#2d6a4f]" aria-hidden="true" />
              Tudo no seu navegador
            </span>
            <button
              type="button"
              onClick={onLimparSessao}
              disabled={!temDadosNaSessao}
              aria-label="Nova consulta"
              className={`btn-secondary-ghost h-9 w-9 md:w-auto md:px-3.5 rounded-full text-[13px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-opacity disabled:opacity-0 disabled:pointer-events-none max-md:disabled:hidden ${FOCO}`}
              title="Limpar CNPJ, marcações e arquivos selecionados"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#5b6577]" aria-hidden="true" />
              <span className="hidden md:inline">Nova consulta</span>
            </button>
          </div>
        </div>

        <FaixaProgresso
          total={emPortais ? TOTAL_PORTAIS : TOTAL_ARQUIVOS}
          preenchidos={emPortais ? totalMarcadas : totalArquivosLote}
          descricao={descricaoProgresso}
        />
      </div>
    </header>
  );
};
