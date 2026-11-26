import React, { useRef, useState } from 'react';
import {
  ExternalLink,
  Copy,
  Check,
  Upload,
  Trash2,
  Eye,
  AlertCircle,
  Clock,
  Play,
  FileCheck2,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import {
  CertidaoCodigo,
  CertidaoConfig,
  CertidaoState,
  ModoEmissao,
  mascararCnpj,
  limparCnpj,
} from '../types/certidoes';

interface CertidaoCardProps {
  config: CertidaoConfig;
  state: CertidaoState;
  cnpj: string;
  onUploadFile: (codigo: CertidaoCodigo, file: File) => Promise<void>;
  onDeleteFile: (codigo: CertidaoCodigo) => Promise<void>;
  onViewPdf: (codigo: CertidaoCodigo) => void;
  onChangeModo: (codigo: CertidaoCodigo, modo: ModoEmissao) => void;
  onExecutarAutomatico: (codigo: CertidaoCodigo) => Promise<void>;
  isProcessing?: boolean;
}

export const CertidaoCard: React.FC<CertidaoCardProps> = ({
  config,
  state,
  cnpj,
  onUploadFile,
  onDeleteFile,
  onViewPdf,
  onChangeModo,
  onExecutarAutomatico,
  isProcessing = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  const cnpjLimpo = limparCnpj(cnpj);

  const handleCopiarCnpj = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!cnpjLimpo) return;
    navigator.clipboard.writeText(cnpjLimpo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setErroLocal(null);
      try {
        await onUploadFile(config.codigo, file);
      } catch (err: any) {
        setErroLocal(err.message || 'Falha ao processar o arquivo PDF.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setErroLocal(null);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      try {
        await onUploadFile(config.codigo, file);
      } catch (err: any) {
        setErroLocal(err.message || 'Falha ao processar o arquivo PDF.');
      }
    }
  };

  const formatarTamanho = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getBadgeStatus = () => {
    if (state.hasFile && state.status === 'ok') {
      if (state.diasAteVencer !== null && state.diasAteVencer !== undefined) {
        if (state.diasAteVencer < 0) {
          return {
            label: 'VENCIDA',
            bg: 'bg-[#fdecea] text-[#b42318] border-[#fecdca]',
            icon: ShieldAlert,
          };
        }
        if (state.diasAteVencer <= 5) {
          return {
            label: `A VENCER (${state.diasAteVencer}D)`,
            bg: 'bg-[#fdf6ea] text-[#c2410c] border-[#f0c27a]',
            icon: Clock,
          };
        }
      }
      return {
        label: 'REGULAR',
        bg: 'bg-[#e7f0e9] text-[#1b4332] border-[#d3e4d8]',
        icon: ShieldCheck,
      };
    }

    if (state.status === 'erro') {
      return {
        label: 'ERRO',
        bg: 'bg-[#fdecea] text-[#b42318] border-[#fecdca]',
        icon: AlertCircle,
      };
    }

    return {
      label: 'PENDENTE',
      bg: 'bg-[#f3f1ec] text-[#5b6577] border-[#e5e2db]',
      icon: Clock,
    };
  };

  const badge = getBadgeStatus();
  const BadgeIcon = badge.icon;

  return (
    <div
      id={`card-${config.codigo}`}
      className={`bg-white border rounded-[14px] transition-all duration-200 flex flex-col justify-between shadow-sm overflow-hidden ${
        state.hasFile
          ? 'border-[#cfcac0]'
          : 'border-[#e5e2db] hover:border-[#cfcac0]'
      }`}
    >
      {/* Topo do Cartão: Número, Nome e Badge */}
      <div className="p-5 border-b border-[#f3f1ec] space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="w-7 h-7 rounded-[6px] bg-[#f3f1ec] border border-[#e5e2db] text-[#1b4332] font-mono text-xs font-bold flex items-center justify-center shrink-0">
              {config.numero}
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-[#0f172a] leading-snug">
                {config.nomeCurto}
              </h3>
              <p className="text-xs text-[#5b6577] mt-0.5">
                {config.orgao} · <span className="font-mono text-[11px] text-[#0f172a]">{config.esfera}</span>
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[5px] text-[10.5px] font-mono font-bold border tracking-wide shrink-0 ${badge.bg}`}
          >
            <BadgeIcon className="w-3 h-3" />
            <span>{badge.label}</span>
          </span>
        </div>

        {/* Nome do arquivo padronizado */}
        <div className="flex items-center justify-between text-[11px] font-mono bg-[#f8f7f4] px-2.5 py-1.5 rounded-[6px] border border-[#e5e2db] text-[#5b6577]">
          <span className="font-semibold text-[#0f172a]">{config.nomeArquivoPadrao}</span>
          <span>~{config.validadeDiasPadrao}d validade</span>
        </div>

        {/* Alerta Específico do Portal (se houver) */}
        {config.avisoEspecial && (
          <div className="text-[11.5px] leading-relaxed text-[#c2410c] bg-[#fdf6ea] border border-[#f0c27a] p-2.5 rounded-[6px] flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-[#d97706] shrink-0 mt-0.5" />
            <span>{config.avisoEspecial}</span>
          </div>
        )}
      </div>

      {/* Seção Central: Seletor de Modo, Ações e Dropzone */}
      <div className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
        <div>
          {/* Seletor de Modos (Estilo Segmented Control Conciliador) */}
          <div className="flex items-center justify-between mb-1.5">
            <span className="eyebrow text-[#5b6577] text-[10px]">Modo de Coleta:</span>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-[#f3f1ec] rounded-[6px] border border-[#e5e2db] text-xs font-medium">
            <button
              type="button"
              onClick={() => onChangeModo(config.codigo, 'manual')}
              className={`py-1 px-1.5 rounded transition-all text-center ${
                state.modo === 'manual'
                  ? 'bg-white text-[#0f172a] shadow-sm font-semibold'
                  : 'text-[#5b6577] hover:text-[#0f172a]'
              }`}
            >
              Manual
            </button>
            <button
              type="button"
              onClick={() => onChangeModo(config.codigo, 'automatico')}
              className={`py-1 px-1.5 rounded transition-all text-center ${
                state.modo === 'automatico'
                  ? 'bg-white text-[#0f172a] shadow-sm font-semibold'
                  : 'text-[#5b6577] hover:text-[#0f172a]'
              }`}
            >
              Automático
            </button>
            <button
              type="button"
              onClick={() => onChangeModo(config.codigo, 'api')}
              className={`py-1 px-1.5 rounded transition-all text-center ${
                state.modo === 'api'
                  ? 'bg-white text-[#0f172a] shadow-sm font-semibold'
                  : 'text-[#5b6577] hover:text-[#0f172a]'
              }`}
            >
              API
            </button>
          </div>

          {/* Botões Rápidos: Abrir Portal e Copiar CNPJ */}
          <div className="flex items-center gap-2 mt-3">
            <a
              href={config.url}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary-ghost flex-1 h-9 px-3 text-xs flex items-center justify-center gap-1.5"
              title="Abrir o portal governamental em nova aba"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#5b6577]" />
              <span>Abrir Portal</span>
            </a>

            <button
              type="button"
              onClick={handleCopiarCnpj}
              className="btn-secondary-ghost h-9 px-3 text-xs flex items-center justify-center gap-1"
              title="Copiar CNPJ limpo para preencher o portal"
            >
              {copiado ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1b4332]" />
                  <span className="text-[#1b4332] font-semibold">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#5b6577]" />
                  <span>CNPJ</span>
                </>
              )}
            </button>

            {state.modo === 'automatico' && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => onExecutarAutomatico(config.codigo)}
                className="btn-primary-green h-9 px-3 text-xs flex items-center justify-center gap-1 disabled:opacity-50"
                title="Executar automação Playwright local"
              >
                <Play className="w-3.5 h-3.5 text-white" />
                <span>Executar</span>
              </button>
            )}
          </div>
        </div>

        {/* Zona de Drop / Upload do PDF */}
        <div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".pdf,application/pdf"
            className="hidden"
          />

          {state.hasFile ? (
            /* Painel do Arquivo Anexado */
            <div className="bg-[#f8f7f4] border border-[#e5e2db] rounded-[8px] p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-[#e7f0e9] text-[#1b4332] rounded-[5px] shrink-0">
                    <FileCheck2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#0f172a] truncate max-w-[170px]" title={state.filename}>
                      {state.filename}
                    </p>
                    <p className="text-[11px] text-[#5b6577] font-mono">
                      {formatarTamanho(state.tamanhoBytes)}
                      {state.numeroPaginas ? ` · ${state.numeroPaginas} pág(s)` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onViewPdf(config.codigo)}
                    className="p-1.5 text-[#5b6577] hover:text-[#0f172a] hover:bg-[#f3f1ec] rounded transition-colors"
                    title="Visualizar documento PDF"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFile(config.codigo)}
                    className="p-1.5 text-[#5b6577] hover:text-[#b42318] hover:bg-[#fdecea] rounded transition-colors"
                    title="Excluir arquivo e retornar a pendente"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Informações Extraídas de Validade e Situação */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#e5e2db] text-[11px]">
                <div>
                  <span className="text-[#5b6577] block text-[10px] uppercase font-mono">Validade:</span>
                  <span className="font-bold text-[#0f172a] font-mono">
                    {state.dataValidade || 'Identificar no PDF'}
                  </span>
                </div>
                <div>
                  <span className="text-[#5b6577] block text-[10px] uppercase font-mono">Situação:</span>
                  <span className="font-semibold text-[#1b4332] truncate block">
                    {state.situacao || 'Regular'}
                  </span>
                </div>
              </div>

              {state.codigoAutenticidade && (
                <div className="text-[10.5px] text-[#5b6577] bg-white p-1.5 rounded border border-[#e5e2db] font-mono truncate">
                  Autenticidade: {state.codigoAutenticidade}
                </div>
              )}

              {/* Botão de Substituição */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full text-[11px] text-[#1b4332] hover:underline font-semibold text-center pt-1 block"
              >
                Substituir por outro PDF
              </button>
            </div>
          ) : (
            /* Área de Arraste e Solte (Conciliador local file drop) */
            <div
              onDrop={handleDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-[8px] p-4 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-[#1b4332] bg-[#e7f0e9]/40'
                  : 'border-[#cfcac0] hover:border-[#1b4332] bg-[#f8f7f4] hover:bg-white'
              }`}
            >
              <Upload
                className={`w-5 h-5 mx-auto mb-1.5 transition-transform ${
                  isDragging ? 'scale-110 text-[#1b4332]' : 'text-[#5b6577]'
                }`}
              />
              <p className="text-xs font-semibold text-[#0f172a]">
                Arraste o PDF baixado ou <span className="text-[#1b4332] underline">procure</span>
              </p>
              <p className="text-[10.5px] text-[#5b6577] font-mono mt-0.5">
                Salva automaticamente na pasta oficial
              </p>
            </div>
          )}

          {erroLocal && (
            <div className="mt-2 text-[11px] text-[#b42318] bg-[#fdecea] border border-[#fecdca] p-2 rounded flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-[#b42318] shrink-0 mt-0.5" />
              <span>{erroLocal}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
