import React, { useState, useEffect } from 'react';
import { X, Download, Save, Check, FileText, AlertCircle, Calendar } from 'lucide-react';
import { CertidaoCodigo, CERTIDOES_CATALOGO, CertidaoState } from '../types/certidoes';

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  cnpj: string;
  codigo?: CertidaoCodigo;
  certidaoState?: CertidaoState;
  onSaveMetadata: (codigo: CertidaoCodigo, data: {
    dataValidade?: string;
    situacao?: string;
    codigoAutenticidade?: string;
    observacoes?: string;
  }) => Promise<void>;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  isOpen,
  onClose,
  cnpj,
  codigo,
  certidaoState,
  onSaveMetadata,
}) => {
  if (!isOpen || !codigo) return null;

  const config = CERTIDOES_CATALOGO[codigo];
  const fileUrl = `/api/files/${cnpj}/${codigo}`;

  const [dataValidade, setDataValidade] = useState(certidaoState?.dataValidade || '');
  const [situacao, setSituacao] = useState(certidaoState?.situacao || 'Regular');
  const [codigoAutenticidade, setCodigoAutenticidade] = useState(certidaoState?.codigoAutenticidade || '');
  const [observacoes, setObservacoes] = useState(certidaoState?.observacoes || '');
  const [isSaving, setIsSaving] = useState(false);
  const [salvoComSucesso, setSalvoComSucesso] = useState(false);

  useEffect(() => {
    if (certidaoState) {
      setDataValidade(certidaoState.dataValidade || '');
      setSituacao(certidaoState.situacao || 'Regular');
      setCodigoAutenticidade(certidaoState.codigoAutenticidade || '');
      setObservacoes(certidaoState.observacoes || '');
    }
  }, [certidaoState]);

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSaveMetadata(codigo, {
        dataValidade,
        situacao,
        codigoAutenticidade,
        observacoes,
      });
      setSalvoComSucesso(true);
      setTimeout(() => setSalvoComSucesso(false), 2500);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0f1d16]/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[14px] shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden border border-[#cfcac0]">
        {/* Cabeçalho do Modal */}
        <div className="bg-[#f8f7f4] px-6 py-4 flex items-center justify-between border-b border-[#e5e2db]">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-[6px] bg-[#1b4332] text-white font-mono font-bold text-xs flex items-center justify-center shrink-0">
              {config.numero}
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#0f172a]">
                {config.nomeCompleto}
              </h2>
              <p className="text-xs text-[#5b6577] font-mono mt-0.5">
                Arquivo: {config.nomeArquivoPadrao} · {config.orgao}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={fileUrl}
              download={config.nomeArquivoPadrao}
              className="btn-secondary-ghost h-9 px-3 text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-[#5b6577]" />
              <span>Baixar Arquivo</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 text-[#5b6577] hover:text-[#0f172a] hover:bg-[#f3f1ec] rounded transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Corpo: Visualizador de PDF + Painel de Conferência de Dados */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-[#f3f1ec]">
          <div className="flex-1 h-full min-h-[400px] bg-[#16291f] p-3 relative flex flex-col">
            <iframe
              src={fileUrl}
              title={`Visualização de ${config.nomeCurto}`}
              className="w-full h-full rounded-[8px] border border-[#2d6a4f]/40 bg-white"
            />
          </div>

          {/* Painel Lateral */}
          <div className="w-full lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-[#e5e2db] p-5 flex flex-col justify-between overflow-y-auto">
            <form onSubmit={handleSalvar} className="space-y-4">
              <div>
                <span className="eyebrow text-[#2d6a4f] text-[10px] block mb-1">
                  Conferência do Operador
                </span>
                <p className="text-xs text-[#5b6577] leading-relaxed">
                  Confira as páginas do documento e ajuste os dados que serão compilados na Folha de Rosto Oficial.
                </p>
              </div>

              {/* Data de Validade */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#0f172a] uppercase font-mono text-[11px]">
                  Data de Validade (DD/MM/AAAA)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={dataValidade}
                    onChange={(e) => setDataValidade(e.target.value)}
                    placeholder="DD/MM/AAAA"
                    className="w-full h-9 px-3 text-xs font-mono font-bold bg-[#f8f7f4] border border-[#e5e2db] rounded-[6px] focus:border-[#1b4332] outline-none"
                  />
                  <Calendar className="w-3.5 h-3.5 text-[#5b6577] absolute right-3 top-2.5" />
                </div>
              </div>

              {/* Situação */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#0f172a] uppercase font-mono text-[11px]">
                  Situação Fiscal
                </label>
                <select
                  value={situacao}
                  onChange={(e) => setSituacao(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-[#f8f7f4] border border-[#e5e2db] rounded-[6px] focus:border-[#1b4332] outline-none font-medium"
                >
                  <option value="Regular">Regular</option>
                  <option value="Negativa">Negativa</option>
                  <option value="Positiva com Efeitos de Negativa">Positiva com Efeitos de Negativa</option>
                  <option value="Positiva">Positiva (Irregular)</option>
                  <option value="Inexistência de Registro">Inexistência de Registro</option>
                </select>
              </div>

              {/* Código de Autenticidade */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#0f172a] uppercase font-mono text-[11px]">
                  Código de Autenticidade
                </label>
                <input
                  type="text"
                  value={codigoAutenticidade}
                  onChange={(e) => setCodigoAutenticidade(e.target.value)}
                  placeholder="Ex: 2024.1234.ABCD.9876"
                  className="w-full h-9 px-3 text-xs font-mono bg-[#f8f7f4] border border-[#e5e2db] rounded-[6px] focus:border-[#1b4332] outline-none"
                />
              </div>

              {/* Anotações */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#0f172a] uppercase font-mono text-[11px]">
                  Anotações da Licitação
                </label>
                <textarea
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  rows={3}
                  placeholder="Anotações para a comissão da GELIC..."
                  className="w-full p-2.5 text-xs bg-[#f8f7f4] border border-[#e5e2db] rounded-[6px] focus:border-[#1b4332] outline-none resize-none"
                />
              </div>

              {/* Botão de Salvar */}
              <button
                type="submit"
                disabled={isSaving}
                className="btn-primary-green w-full h-9 text-xs flex items-center justify-center gap-1.5 shadow-sm font-semibold disabled:opacity-50"
              >
                {salvoComSucesso ? (
                  <>
                    <Check className="w-4 h-4 text-[#86d6a8]" />
                    <span>Dados Salvos!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Salvar Alterações</span>
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-[#f3f1ec] text-[11px] text-[#5b6577] font-mono leading-relaxed">
              Persistido localmente no SQLite. Os dados atualizados são gravados na Folha de Rosto Oficial.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
