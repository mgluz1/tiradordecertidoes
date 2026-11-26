import React, { useState } from 'react';
import {
  Copy,
  Check,
  ExternalLink,
  FileArchive,
  FileCheck2,
  Play,
  Sparkles,
  AlertCircle,
  Building2,
  FileText,
} from 'lucide-react';
import {
  mascararCnpj,
  limparCnpj,
  validarCnpj,
  CertidaoCodigo,
  CERTIDOES_CATALOGO,
  LISTA_CODIGOS_CERTIDOES,
  CertidaoState,
} from '../types/certidoes';

interface CnpjControlBarProps {
  cnpj: string;
  onChangeCnpj: (novoCnpj: string) => void;
  razaoSocial: string;
  onChangeRazaoSocial: (novaRazao: string) => void;
  onSalvarCnpj: () => void;
  certidoes: Record<CertidaoCodigo, CertidaoState>;
  onAbrirTodosPortais: () => void;
  onEmitirAutomaticos: () => void;
  onDownloadZip: () => void;
  onCompilarPdf: () => void;
  isLoadingAction: boolean;
  proximaCertidaoPendente?: CertidaoCodigo;
  onFocarCertidao: (codigo: CertidaoCodigo) => void;
}

export const CnpjControlBar: React.FC<CnpjControlBarProps> = ({
  cnpj,
  onChangeCnpj,
  razaoSocial,
  onChangeRazaoSocial,
  onSalvarCnpj,
  certidoes,
  onAbrirTodosPortais,
  onEmitirAutomaticos,
  onDownloadZip,
  onCompilarPdf,
  isLoadingAction,
  proximaCertidaoPendente,
  onFocarCertidao,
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
    setTimeout(() => setCopiadoMascara(false), 2000);
  };

  const copiarPuro = () => {
    if (!cnpjLimpo) return;
    navigator.clipboard.writeText(cnpjLimpo);
    setCopiadoPuro(true);
    setTimeout(() => setCopiadoPuro(false), 2000);
  };

  const totalOk = LISTA_CODIGOS_CERTIDOES.filter((c) => certidoes[c]?.status === 'ok').length;
  const porcentagemConcluida = Math.round((totalOk / 7) * 100);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2">
      <div className="bg-white border border-[#e5e2db] rounded-[14px] p-5 sm:p-6 shadow-sm space-y-5">
        {/* Linha Superior: Eyebrow e Status */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#f3f1ec] pb-3">
          <div className="flex items-center gap-2">
            <span className="eyebrow text-[#2d6a4f]">CONSULTA DE HABILITAÇÃO FISCAL · CNPJ</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#5b6577]">
            <span>Formato suportado:</span>
            <span className="font-mono text-[#0f172a] bg-[#f3f1ec] px-1.5 py-0.5 rounded text-[11px]">
              Tradicional e Alfanumérico (RFB)
            </span>
          </div>
        </div>

        {/* Linha dos Campos: CNPJ, Botões de Cópia e Razão Social */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          {/* Input de CNPJ */}
          <div className="lg:col-span-4 space-y-1.5">
            <label className="block text-xs font-semibold text-[#0f172a] uppercase tracking-wide">
              CNPJ do Proponente / Entidade
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={mascararCnpj(cnpj)}
                onChange={(e) => onChangeCnpj(e.target.value)}
                placeholder="00.000.000/0000-00"
                maxLength={18}
                className={`w-full h-11 px-3.5 text-base font-mono tabular-nums font-semibold tracking-wide bg-[#f8f7f4] border rounded-[6px] transition-all outline-none ${
                  cnpjLimpo.length === 14
                    ? isCnpjValido
                      ? 'border-[#2d6a4f] bg-white ring-1 ring-[#2d6a4f]'
                      : 'border-[#c2410c] bg-white ring-1 ring-[#c2410c]'
                    : 'border-[#e5e2db] focus:border-[#2d6a4f] focus:bg-white'
                }`}
              />
              {cnpjLimpo.length === 14 && (
                <div className="absolute right-3">
                  {isCnpjValido ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#1b4332] bg-[#e7f0e9] border border-[#d3e4d8] px-2 py-0.5 rounded">
                      <Check className="w-3 h-3 text-[#1b4332]" />
                      Válido
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#b42318] bg-[#fdecea] border border-[#fecdca] px-2 py-0.5 rounded">
                      <AlertCircle className="w-3 h-3 text-[#b42318]" />
                      Inválido
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Botões Rápidos de Cópia */}
          <div className="lg:col-span-3 flex items-center gap-2">
            <button
              onClick={copiarComMascara}
              type="button"
              className="btn-secondary-ghost flex-1 h-11 px-3 text-xs flex items-center justify-center gap-1.5"
              title="Copiar CNPJ formatado com pontos e traço"
            >
              {copiadoMascara ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1b4332]" />
                  <span className="text-[#1b4332] font-semibold">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#5b6577]" />
                  <span>Com Máscara</span>
                </>
              )}
            </button>

            <button
              onClick={copiarPuro}
              type="button"
              className="btn-secondary-ghost flex-1 h-11 px-3 text-xs flex items-center justify-center gap-1.5"
              title="Copiar somente os caracteres sem pontuação"
            >
              {copiadoPuro ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1b4332]" />
                  <span className="text-[#1b4332] font-semibold">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#5b6577]" />
                  <span>Sem Pontuação</span>
                </>
              )}
            </button>
          </div>

          {/* Razão Social */}
          <div className="lg:col-span-5 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#0f172a] uppercase tracking-wide">
                Razão Social / Município
              </label>
              <button
                type="button"
                onClick={onSalvarCnpj}
                className="text-[11px] text-[#1b4332] hover:underline font-semibold"
              >
                Gravar
              </button>
            </div>
            <div className="relative">
              <input
                type="text"
                value={razaoSocial}
                onChange={(e) => onChangeRazaoSocial(e.target.value)}
                onBlur={onSalvarCnpj}
                placeholder="Identificação do credenciado na licitação..."
                className="w-full h-11 px-3.5 text-sm bg-[#f8f7f4] focus:bg-white border border-[#e5e2db] rounded-[6px] focus:border-[#2d6a4f] outline-none transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Linha de Barra de Progresso e Ações Globais */}
        <div className="pt-3 border-t border-[#f3f1ec] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Barra de Progresso Minimalista */}
          <div className="flex-1 max-w-sm">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[#5b6577] font-medium">Progresso da Pasta:</span>
              <span className="font-mono font-bold text-[#1b4332] tabular-nums">
                {totalOk} de 7 certidões ({porcentagemConcluida}%)
              </span>
            </div>
            <div className="w-full bg-[#f3f1ec] rounded-full h-2 overflow-hidden border border-[#e5e2db]">
              <div
                className="h-full bg-[#1b4332] transition-all duration-300"
                style={{ width: `${porcentagemConcluida}%` }}
              />
            </div>
          </div>

          {/* Ações Globais */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Abrir Todos os Portais */}
            <button
              onClick={onAbrirTodosPortais}
              type="button"
              className="btn-secondary-ghost h-10 px-3.5 text-xs flex items-center gap-1.5 shadow-sm"
              title="Abre todas as 6 abas governamentais em nova janela"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#5b6577]" />
              <span>Abrir Portais</span>
            </button>

            {/* Emitir Automáticos */}
            <button
              onClick={onEmitirAutomaticos}
              disabled={isLoadingAction}
              type="button"
              className="btn-secondary-ghost h-10 px-3.5 text-xs flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              title="Disparar scripts Playwright locais"
            >
              <Play className="w-3.5 h-3.5 text-[#1b4332]" />
              <span>Emitir Automáticos</span>
            </button>

            {/* Baixar ZIP */}
            <button
              onClick={onDownloadZip}
              type="button"
              className="btn-secondary-ghost h-10 px-3.5 text-xs flex items-center gap-1.5 shadow-sm"
              title="Baixar arquivo ZIP com as certidões da pasta"
            >
              <FileArchive className="w-3.5 h-3.5 text-[#5b6577]" />
              <span>Baixar ZIP ({totalOk})</span>
            </button>

            {/* Compilar em PDF Único com Folha de Rosto GELIC */}
            <button
              onClick={onCompilarPdf}
              type="button"
              className="btn-primary-green h-10 px-4 text-xs flex items-center gap-2 shadow-sm font-semibold"
              title="Compilar todos os documentos em PDF único com a Folha de Rosto Oficial da GELIC"
            >
              <FileCheck2 className="w-4 h-4 text-white" />
              <span>Juntar em PDF Único (GELIC)</span>
            </button>
          </div>
        </div>

        {/* Guia da Próxima Certidão Pendente */}
        {proximaCertidaoPendente && totalOk < 7 && (
          <div className="bg-[#fdf6ea] border border-[#f0c27a] rounded-[8px] px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#c2410c]">
              <Sparkles className="w-4 h-4 text-[#d97706] shrink-0" />
              <span>
                <strong>Próxima certidão pendente:</strong>{' '}
                <span className="font-mono">[{CERTIDOES_CATALOGO[proximaCertidaoPendente].numero}]</span>{' '}
                {CERTIDOES_CATALOGO[proximaCertidaoPendente].nomeCompleto}
              </span>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => onFocarCertidao(proximaCertidaoPendente)}
                type="button"
                className="font-semibold text-[#c2410c] hover:underline"
              >
                Localizar Cartão
              </button>
              <a
                href={CERTIDOES_CATALOGO[proximaCertidaoPendente].url}
                target="_blank"
                rel="noreferrer"
                className="bg-[#c2410c] hover:bg-[#9a3412] text-white px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Abrir Portal</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
