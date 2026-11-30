import React, { useState } from 'react';
import {
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  Circle,
  HelpCircle,
  X,
} from 'lucide-react';
import { CertidaoCodigo, CertidaoConfig, limparCnpj } from '../types/certidoes';

interface CertidaoCardProps {
  config: CertidaoConfig;
  cnpj: string;
  marcadaBaixada: boolean;
  onToggleBaixada: (codigo: CertidaoCodigo) => void;
  onAbrirPortalComCopia: (codigo: CertidaoCodigo) => void;
}

export const CertidaoCard: React.FC<CertidaoCardProps> = ({
  config,
  cnpj,
  marcadaBaixada,
  onToggleBaixada,
  onAbrirPortalComCopia,
}) => {
  const [copiado, setCopiado] = useState(false);
  const [mostrarPassos, setMostrarPassos] = useState(false);

  const cnpjLimpo = limparCnpj(cnpj);

  const handleCopiarCnpj = () => {
    if (!cnpjLimpo) return;
    navigator.clipboard.writeText(cnpjLimpo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  return (
    <article
      className={`relative bg-white border rounded-[14px] p-4 sm:p-5 transition-all duration-200 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden h-full ${
        marcadaBaixada
          ? 'border-[#c8dacd] bg-[#fcfdfb]'
          : 'border-[#e5e2db] hover:border-[#cfcac0]'
      }`}
    >
      {/* Topo: Índice, Órgão, Título e marcação manual */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[#5b6577] min-w-0">
            <span className="font-mono font-bold text-[#1b4332] tabular-nums shrink-0">
              {config.numero}
            </span>
            <span aria-hidden="true" className="text-[#cfcac0]">·</span>
            <span className="truncate">{config.orgao}</span>
          </div>

          <button
            type="button"
            onClick={() => onToggleBaixada(config.codigo)}
            className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              marcadaBaixada
                ? 'text-[#1b4332] font-semibold'
                : 'text-[#6b7280] hover:text-[#0f172a]'
            }`}
            title="Marcar se você já baixou esta certidão no computador"
          >
            {marcadaBaixada ? (
              <CheckCircle2 className="w-4 h-4 text-[#1b4332]" />
            ) : (
              <Circle className="w-4 h-4 text-[#cfcac0]" />
            )}
            <span>{marcadaBaixada ? 'Baixada' : 'Marcar'}</span>
          </button>
        </div>

        <h3 className="font-display text-[17px] font-bold text-[#0f172a] leading-snug tracking-tight">
          {config.nomeCurto}
        </h3>

        <p className="text-[13px] text-[#5b6577] leading-relaxed">
          {config.dicaPortal}
          {config.alertaPortal && (
            <span className="text-[#9a3412] font-medium"> {config.alertaPortal}</span>
          )}
        </p>
      </div>

      {/* Rodapé do Card: Ações diretas + Passo a passo */}
      <div className="pt-3 border-t border-[#eeebe4] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onAbrirPortalComCopia(config.codigo)}
            className="btn-primary-green h-9 px-3.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            title={`Abre ${config.url} em nova aba`}
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span>Abrir portal</span>
          </button>

          <button
            type="button"
            onClick={handleCopiarCnpj}
            disabled={!cnpjLimpo}
            className="btn-secondary-ghost h-9 w-9 2xl:w-auto 2xl:px-3 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-45 shrink-0"
            title="Copiar CNPJ sem pontuação"
          >
            {copiado ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#1b4332]" />
                <span className="hidden 2xl:inline text-[#1b4332]">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#5b6577]" />
                <span className="hidden 2xl:inline">CNPJ</span>
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMostrarPassos(true)}
          className="text-xs font-medium text-[#5b6577] hover:text-[#1b4332] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          title="Ver passo a passo da emissão"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Passos</span>
        </button>
      </div>

      {/* Painel de passos sobreposto dentro do card */}
      {mostrarPassos && (
        <div className="absolute inset-0 z-10 bg-white/98 backdrop-blur-[2px] p-4 flex flex-col justify-between">
          <div className="overflow-y-auto pr-1 space-y-2">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#eeebe4]">
              <span className="text-xs font-mono font-bold text-[#1b4332]">
                {config.numero} · PASSO A PASSO
              </span>
              <button
                type="button"
                onClick={() => setMostrarPassos(false)}
                className="text-[#5b6577] hover:text-[#0f172a] p-0.5 rounded cursor-pointer"
                title="Fechar passos"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-xs text-[#334155] space-y-1.5 list-decimal list-inside">
              {config.passoAPasso.map((passo, idx) => (
                <li key={idx} className="leading-relaxed">
                  {passo}
                </li>
              ))}
            </ol>
          </div>

          <div className="pt-2 border-t border-[#eeebe4] flex items-center justify-between gap-2">
            <a
              href={config.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-mono text-[#6b7280] hover:text-[#1b4332] truncate"
              title={config.url}
            >
              {config.url.replace(/^https?:\/\//, '')}
            </a>
            <button
              type="button"
              onClick={() => setMostrarPassos(false)}
              className="text-xs font-semibold text-[#1b4332] hover:underline shrink-0 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </article>
  );
};
