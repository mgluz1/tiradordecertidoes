import React, { useState } from 'react';
import { Copy, Check, AlertCircle, Layers } from 'lucide-react';
import { mascararCnpj, limparCnpj, validarCnpj } from '../types/certidoes';

interface CnpjControlBarProps {
  cnpj: string;
  onChangeCnpj: (novoCnpj: string) => void;
  onIrParaUnificar: () => void;
  totalMarcadas: number;
  mostrarAcoesPortais: boolean;
}

export const CnpjControlBar: React.FC<CnpjControlBarProps> = ({
  cnpj,
  onChangeCnpj,
  onIrParaUnificar,
  totalMarcadas,
  mostrarAcoesPortais,
}) => {
  const [copiadoMascara, setCopiadoMascara] = useState(false);
  const [copiadoPuro, setCopiadoPuro] = useState(false);

  const cnpjLimpo = limparCnpj(cnpj);
  const isCnpjValido = validarCnpj(cnpjLimpo);
  const cnpjFormatado = mascararCnpj(cnpjLimpo);

  const copiarComMascara = () => {
    if (!cnpjLimpo) return;
    navigator.clipboard.writeText(cnpjFormatado);
    setCopiadoMascara(true);
    setTimeout(() => setCopiadoMascara(false), 1800);
  };

  const copiarPuro = () => {
    if (!cnpjLimpo) return;
    navigator.clipboard.writeText(cnpjLimpo);
    setCopiadoPuro(true);
    setTimeout(() => setCopiadoPuro(false), 1800);
  };

  return (
    <section className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3 shrink-0">
      <div className="bg-white border border-[#e5e2db] rounded-[12px] px-4 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Campo CNPJ + Copiadores */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="cnpj-input"
                className="text-xs font-semibold text-[#0f172a] whitespace-nowrap"
              >
                CNPJ do proponente
              </label>
              {cnpjLimpo.length === 14 && (
                isCnpjValido ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-[#1b4332]">
                    <Check className="w-3.5 h-3.5" />
                    Válido
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-[#b42318]">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Inválido
                  </span>
                )
              )}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 max-w-xl">
              <input
                id="cnpj-input"
                type="text"
                value={mascararCnpj(cnpj)}
                onChange={(e) => onChangeCnpj(e.target.value)}
                placeholder="00.000.000/0000-00"
                maxLength={18}
                className={`w-full sm:w-56 h-9 px-3 text-sm font-mono tabular-nums font-semibold tracking-wide bg-[#f8f7f4] border rounded-[6px] transition-colors outline-none ${
                  cnpjLimpo.length === 14
                    ? isCnpjValido
                      ? 'border-[#2d6a4f] bg-white focus:ring-2 focus:ring-[#2d6a4f]/15'
                      : 'border-[#b42318] bg-white focus:ring-2 focus:ring-[#b42318]/15'
                    : 'border-[#e5e2db] focus:border-[#1b4332] focus:bg-white'
                }`}
              />

              <button
                onClick={copiarPuro}
                type="button"
                disabled={!cnpjLimpo}
                className="btn-secondary-ghost h-9 px-3 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-45"
                title="Copiar somente os caracteres sem pontuação"
              >
                {copiadoPuro ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1b4332]" />
                    <span className="text-[#1b4332]">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#5b6577]" />
                    <span>Sem máscara</span>
                  </>
                )}
              </button>

              <button
                onClick={copiarComMascara}
                type="button"
                disabled={!cnpjLimpo}
                className="btn-secondary-ghost h-9 px-3 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-45"
                title="Copiar CNPJ formatado (00.000.000/0000-00)"
              >
                {copiadoMascara ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1b4332]" />
                    <span className="text-[#1b4332]">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#5b6577]" />
                    <span>Com máscara</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Ação principal */}
          {mostrarAcoesPortais && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onIrParaUnificar}
                type="button"
                className="btn-primary-green h-9 px-3.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-white" />
                <span>
                  Unificar PDFs{totalMarcadas > 0 ? ` (${totalMarcadas}/7)` : ''}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
