import React from 'react';
import { X, Building2, CheckCircle2, Clock, ArrowRight, Database } from 'lucide-react';

export interface ItemHistoricoCnpj {
  cnpj: string;
  cnpj_formatado: string;
  razao_social?: string;
  total_ok: number;
  total_certidoes: number;
  atualizado_em: string;
}

interface HistoricoModalProps {
  isOpen: boolean;
  onClose: () => void;
  itens: ItemHistoricoCnpj[];
  onSelecionarCnpj: (cnpj: string) => void;
}

export const HistoricoModal: React.FC<HistoricoModalProps> = ({
  isOpen,
  onClose,
  itens,
  onSelecionarCnpj,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0f1d16]/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[14px] shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden border border-[#cfcac0]">
        {/* Cabeçalho */}
        <div className="bg-[#f8f7f4] px-6 py-4 flex items-center justify-between border-b border-[#e5e2db]">
          <div>
            <span className="eyebrow text-[#2d6a4f] text-[10px]">Banco de Dados SQLite Local</span>
            <h2 className="font-display text-lg font-bold text-[#0f172a] mt-0.5">
              Histórico de Entidades Consultadas
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#5b6577] hover:text-[#0f172a] hover:bg-[#f3f1ec] rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lista de Registros */}
        <div className="p-5 overflow-y-auto divide-y divide-[#f3f1ec] flex-1">
          {itens.length === 0 ? (
            <div className="text-center py-12 text-[#5b6577]">
              <Building2 className="w-10 h-10 mx-auto text-[#cfcac0] mb-2" />
              <p className="font-display text-sm font-bold text-[#0f172a]">Nenhum CNPJ arquivado ainda.</p>
              <p className="text-xs text-[#5b6577] mt-1 font-mono">
                Ao consultar e validar certidões, o histórico é persistido automaticamente aqui.
              </p>
            </div>
          ) : (
            itens.map((item) => {
              const dataFormatada = new Date(item.atualizado_em).toLocaleString('pt-BR');
              const isCompleto = item.total_ok === 7;

              return (
                <div
                  key={item.cnpj}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-[#f8f7f4] px-3 rounded-[8px] transition-colors group cursor-pointer"
                  onClick={() => {
                    onSelecionarCnpj(item.cnpj);
                    onClose();
                  }}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-sm text-[#0f172a]">
                        {item.cnpj_formatado}
                      </span>
                      {isCompleto ? (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold text-[#1b4332] bg-[#e7f0e9] border border-[#d3e4d8] px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3 text-[#1b4332]" />
                          7/7 Completo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold text-[#c2410c] bg-[#fdf6ea] border border-[#f0c27a] px-2 py-0.5 rounded">
                          <Clock className="w-3 h-3 text-[#c2410c]" />
                          {item.total_ok}/7 Regulares
                        </span>
                      )}
                    </div>
                    {item.razao_social && (
                      <p className="text-xs text-[#5b6577] font-medium truncate max-w-md">
                        {item.razao_social}
                      </p>
                    )}
                    <p className="text-[10px] text-[#5b6577] font-mono">Atualizado em: {dataFormatada}</p>
                  </div>

                  <button
                    type="button"
                    className="btn-secondary-ghost text-xs px-3 py-1.5 flex items-center gap-1 group-hover:border-[#1b4332] group-hover:text-[#1b4332]"
                  >
                    <span>Carregar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Rodapé */}
        <div className="bg-[#f8f7f4] px-6 py-3 border-t border-[#e5e2db] flex justify-between items-center text-xs text-[#5b6577] font-mono">
          <span>Total: {itens.length} registro(s)</span>
          <button
            onClick={onClose}
            className="btn-secondary-ghost px-3 py-1 text-xs"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
