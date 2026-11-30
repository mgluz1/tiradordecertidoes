import React, { useRef, useState } from 'react';
import {
  Upload,
  ArrowUp,
  ArrowDown,
  Trash2,
  GripVertical,
  FileText,
  Image as ImageIcon,
  FileType,
  Layers,
  Download,
  ExternalLink,
  Eye,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import {
  MergeReport,
  identificarTipoProvavelPreview,
  limparCnpj,
} from '../types/certidoes';
import {
  unificarArquivosNoNavegador,
  UnificacaoLocalError,
} from '../utils/unificarLocal';

export interface ArquivoFila {
  id: string;
  file: File;
}

interface UnificarCertidoesViewProps {
  cnpj: string;
  arquivos: ArquivoFila[];
  onChangeArquivos: React.Dispatch<React.SetStateAction<ArquivoFila[]>>;
  onNotificar: (tipo: 'sucesso' | 'erro' | 'info', mensagem: string) => void;
}

const MAX_ARQUIVOS = 8;
const EXTENSOES_ACEITAS = ['.pdf', '.jpg', '.jpeg', '.png', '.docx'];

function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getExtensao(nome: string): string {
  const idx = nome.lastIndexOf('.');
  return idx >= 0 ? nome.slice(idx).toLowerCase() : '';
}

function precisaConversao(nome: string): boolean {
  const ext = getExtensao(nome);
  return ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.docx';
}

function base64ParaPdfBlob(b64: string): Blob {
  const binStr = atob(b64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return new Blob([bytes], { type: 'application/pdf' });
}

export const UnificarCertidoesView: React.FC<UnificarCertidoesViewProps> = ({
  cnpj,
  arquivos,
  onChangeArquivos,
  onNotificar,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDraggingUpload, setIsDraggingUpload] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [isUnificando, setIsUnificando] = useState(false);
  const [erroMerge, setErroMerge] = useState<{ mensagem: string; arquivo?: string | null } | null>(
    null
  );
  const [relatorio, setRelatorio] = useState<MergeReport | null>(null);
  const [resultadoBlobUrl, setResultadoBlobUrl] = useState<string | null>(null);
  const [mostrarPreview, setMostrarPreview] = useState(false);

  const adicionarArquivos = (lista: FileList | File[]) => {
    setErroMerge(null);
    const novos = Array.from(lista);
    const validos: ArquivoFila[] = [];
    const rejeitados: string[] = [];

    for (const file of novos) {
      const ext = getExtensao(file.name);
      const mimeValido =
        file.type === 'application/pdf' ||
        file.type === 'image/jpeg' ||
        file.type === 'image/png';
      if (!EXTENSOES_ACEITAS.includes(ext) && !mimeValido) {
        rejeitados.push(file.name);
        continue;
      }
      validos.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
      });
    }

    if (rejeitados.length > 0) {
      onNotificar(
        'erro',
        `Formato não aceito: ${rejeitados.join(', ')}. Use PDF, JPG, PNG ou DOCX.`
      );
    }

    if (validos.length === 0) return;

    onChangeArquivos((prev) => {
      const espacoDisponivel = MAX_ARQUIVOS - prev.length;
      if (espacoDisponivel <= 0) {
        onNotificar('erro', `Limite máximo de ${MAX_ARQUIVOS} arquivos atingido.`);
        return prev;
      }
      if (validos.length > espacoDisponivel) {
        onNotificar(
          'info',
          `Apenas os primeiros ${espacoDisponivel} arquivo(s) foram adicionados (limite de ${MAX_ARQUIVOS}).`
        );
      }
      return [...prev, ...validos.slice(0, espacoDisponivel)];
    });
  };

  const moverItem = (origem: number, destino: number) => {
    if (destino < 0 || destino >= arquivos.length || origem === destino) return;
    onChangeArquivos((prev) => {
      const copia = [...prev];
      const [movido] = copia.splice(origem, 1);
      copia.splice(destino, 0, movido);
      return copia;
    });
  };

  const removerItem = (id: string) => {
    onChangeArquivos((prev) => prev.filter((item) => item.id !== id));
  };

  const limparFila = () => {
    onChangeArquivos([]);
    setErroMerge(null);
    setRelatorio(null);
    if (resultadoBlobUrl) {
      URL.revokeObjectURL(resultadoBlobUrl);
      setResultadoBlobUrl(null);
    }
  };

  const baixarArquivo = (url: string, nome: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const concluirComSucesso = (blob: Blob, reportData: MergeReport) => {
    if (resultadoBlobUrl) {
      URL.revokeObjectURL(resultadoBlobUrl);
    }
    const url = URL.createObjectURL(blob);
    const nomeSaida = reportData?.nome_arquivo_saida || 'CERTIDOES_UNIFICADAS.pdf';

    setResultadoBlobUrl(url);
    setRelatorio(reportData);
    setMostrarPreview(false);
    baixarArquivo(url, nomeSaida);

    onNotificar(
      'sucesso',
      `PDF unificado gerado (${reportData?.total_paginas ?? '?'} páginas).`
    );
  };

  const handleUnificar = async () => {
    if (arquivos.length === 0) return;
    setIsUnificando(true);
    setErroMerge(null);

    const cnpjLimpo = limparCnpj(cnpj);
    let tentarFallbackNavegador = false;

    try {
      try {
        const formData = new FormData();
        arquivos.forEach((item) => {
          formData.append('files', item.file, item.file.name);
        });

        const ordem = arquivos.map((_, idx) => idx);
        formData.append('ordem', JSON.stringify(ordem));

        if (cnpjLimpo) {
          formData.append('cnpj', cnpjLimpo);
        }

        const res = await fetch('/api/certidoes/unificar?formato=json', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });

        const contentType = res.headers.get('content-type') || '';

        if (res.ok && contentType.includes('application/json')) {
          const payload = (await res.json()) as {
            relatorio: MergeReport;
            pdfBase64: string;
          };
          if (payload?.pdfBase64 && payload?.relatorio) {
            const blob = base64ParaPdfBlob(payload.pdfBase64);
            concluirComSucesso(blob, payload.relatorio);
            return;
          }
          tentarFallbackNavegador = true;
        } else if (res.status === 400 || res.status === 422) {
          let msg = `Não foi possível unificar os arquivos (HTTP ${res.status}).`;
          let arq: string | null = null;
          try {
            const errJson = await res.json();
            msg = errJson.error || errJson.detail?.error || errJson.detail || msg;
            arq = errJson.arquivo || errJson.detail?.arquivo || null;
          } catch {
            // mantém mensagem padrão
          }
          setErroMerge({ mensagem: msg, arquivo: arq });
          onNotificar('erro', msg);
          return;
        } else {
          tentarFallbackNavegador = true;
        }
      } catch {
        tentarFallbackNavegador = true;
      }

      if (tentarFallbackNavegador) {
        try {
          const { blob, relatorio: relatorioLocal } = await unificarArquivosNoNavegador(
            arquivos.map((item) => item.file),
            cnpjLimpo
          );
          concluirComSucesso(blob, relatorioLocal);
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : 'Não foi possível unificar os arquivos.';
          const arq = err instanceof UnificacaoLocalError ? err.arquivo : null;
          setErroMerge({ mensagem: msg, arquivo: arq });
          onNotificar('erro', msg);
        }
      }
    } finally {
      setIsUnificando(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-5">
      {/* Cabeçalho da Seção */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[#e5e2db]">
        <div>
          <span className="eyebrow text-[#2d6a4f]">
            UNIFICAÇÃO FIEL · PYPDF EM MEMÓRIA
          </span>
          <h2 className="font-display text-xl font-bold text-[#0f172a] mt-0.5">
            Juntar até {MAX_ARQUIVOS} certidões em um único PDF
          </h2>
        </div>
        <span className="text-xs font-mono text-[#5b6577]">
          Sem capa · Sem recompressão · Arquivos descartados após o download
        </span>
      </div>

      {/* Grid principal: Upload + Lista Reordenável | Relatório / Resultado */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Coluna Esquerda: Upload & Lista Reordenável */}
        <div className="lg:col-span-7 bg-white border border-[#e5e2db] rounded-[14px] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5">
          {/* Dropzone de upload múltiplo */}
          <div>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.docx,application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => {
                if (e.target.files) adicionarArquivos(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />

            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingUpload(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDraggingUpload(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingUpload(false);
                if (e.dataTransfer.files?.length) {
                  adicionarArquivos(e.dataTransfer.files);
                }
              }}
              className={`border border-dashed rounded-[10px] px-5 py-6 text-center cursor-pointer transition-all ${
                isDraggingUpload
                  ? 'border-[#1b4332] bg-[#e7f0e9]/50'
                  : 'border-[#cfcac0] hover:border-[#1b4332] bg-[#faf9f6] hover:bg-white'
              }`}
            >
              <Upload
                className={`w-5 h-5 mx-auto mb-2 transition-transform ${
                  isDraggingUpload ? 'scale-110 text-[#1b4332]' : 'text-[#5b6577]'
                }`}
              />
              <p className="text-sm font-semibold text-[#0f172a]">
                Arraste as certidões aqui ou{' '}
                <span className="text-[#1b4332] underline">selecione arquivos</span>
              </p>
              <p className="text-xs text-[#5b6577] mt-1">
                Até {MAX_ARQUIVOS} arquivos · PDF (mantido intacto), JPG, PNG ou DOCX
              </p>
            </div>
          </div>

          {/* Lista reordenável */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0f172a]">
                Ordem final no PDF ({arquivos.length}/{MAX_ARQUIVOS})
              </span>
              {arquivos.length > 0 && (
                <button
                  type="button"
                  onClick={limparFila}
                  className="text-xs text-[#5b6577] hover:text-[#b42318] transition-colors cursor-pointer"
                >
                  Limpar lista
                </button>
              )}
            </div>

            {arquivos.length === 0 ? (
              <div className="bg-[#f8f7f4] border border-[#eeebe4] rounded-[8px] px-4 py-6 text-center text-xs text-[#5b6577]">
                Nenhum arquivo na fila. Adicione os PDFs na ordem desejada ou arraste para reordenar depois.
              </div>
            ) : (
              <ul className="divide-y divide-[#eeebe4] border border-[#e5e2db] rounded-[8px] overflow-hidden bg-white">
                {arquivos.map((item, index) => {
                  const ext = getExtensao(item.file.name);
                  const converter = precisaConversao(item.file.name);
                  const tipoPreview = identificarTipoProvavelPreview(item.file.name);

                  return (
                    <li
                      key={item.id}
                      draggable
                      onDragStart={() => setDragIndex(index)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex !== null && dragIndex !== index) {
                          moverItem(dragIndex, index);
                        } else if (dragIndex === null && e.dataTransfer.files?.length) {
                          adicionarArquivos(e.dataTransfer.files);
                        }
                        setDragIndex(null);
                      }}
                      onDragEnd={() => setDragIndex(null)}
                      className={`px-3 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                        dragIndex === index ? 'bg-[#e7f0e9]/50' : 'hover:bg-[#faf9f6]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GripVertical
                          className="w-4 h-4 text-[#cfcac0] cursor-grab shrink-0"
                          aria-hidden="true"
                        />
                        <span className="font-mono text-xs font-bold text-[#1b4332] w-5 tabular-nums shrink-0">
                          {index + 1}.
                        </span>

                        {ext === '.pdf' ? (
                          <FileText className="w-4 h-4 text-[#1b4332] shrink-0" />
                        ) : ext === '.docx' ? (
                          <FileType className="w-4 h-4 text-[#2f5fa8] shrink-0" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-[#c2410c] shrink-0" />
                        )}

                        <div className="min-w-0">
                          <p
                            className="text-xs font-semibold text-[#0f172a] truncate"
                            title={item.file.name}
                          >
                            {item.file.name}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#5b6577] flex-wrap">
                            <span className="truncate max-w-[240px]">{tipoPreview}</span>
                            <span aria-hidden="true" className="text-[#cfcac0]">·</span>
                            <span className="font-mono tabular-nums">
                              {formatarTamanho(item.file.size)}
                            </span>
                            {converter && (
                              <>
                                <span aria-hidden="true" className="text-[#cfcac0]">·</span>
                                <span className="text-[#c2410c] font-medium">
                                  Será convertido p/ PDF
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Controles de reordenação e remoção */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moverItem(index, index - 1)}
                          disabled={index === 0}
                          className="p-1.5 text-[#5b6577] hover:text-[#0f172a] hover:bg-[#f3f1ec] rounded disabled:opacity-30 cursor-pointer"
                          title="Mover para cima"
                          aria-label="Mover para cima"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moverItem(index, index + 1)}
                          disabled={index === arquivos.length - 1}
                          className="p-1.5 text-[#5b6577] hover:text-[#0f172a] hover:bg-[#f3f1ec] rounded disabled:opacity-30 cursor-pointer"
                          title="Mover para baixo"
                          aria-label="Mover para baixo"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removerItem(item.id)}
                          className="p-1.5 text-[#5b6577] hover:text-[#b42318] hover:bg-[#fdecea] rounded cursor-pointer ml-1"
                          title="Remover arquivo"
                          aria-label="Remover arquivo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Erro detalhado (ex: PDF criptografado ou corrompido) */}
          {erroMerge && (
            <div className="bg-[#fdecea] border border-[#fecdca] rounded-[8px] px-4 py-3 text-xs text-[#b42318] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold">{erroMerge.mensagem}</p>
                {erroMerge.arquivo && (
                  <p className="font-mono text-[11px]">Arquivo com falha: {erroMerge.arquivo}</p>
                )}
              </div>
            </div>
          )}

          {/* Botão principal Unificar */}
          <div className="pt-2 border-t border-[#eeebe4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-[#5b6577]">
              A ordem acima é preservada exatamente como definida.
            </span>

            <button
              type="button"
              onClick={handleUnificar}
              disabled={arquivos.length === 0 || isUnificando}
              className="btn-primary-green h-10 px-5 text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-45"
            >
              {isUnificando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Unificando com pypdf...</span>
                </>
              ) : (
                <>
                  <Layers className="w-4 h-4" />
                  <span>Unificar ({arquivos.length})</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Coluna Direita: Relatório da Unificação & Privacidade */}
        <div className="lg:col-span-5 space-y-4">
          {relatorio ? (
            <div className="bg-white border border-[#c8dacd] rounded-[14px] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#1b4332]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>PDF unificado com sucesso</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0f172a] mt-1">
                    Relatório da Unificação
                  </h3>
                  <p className="text-xs font-mono text-[#5b6577] break-all mt-0.5">
                    {relatorio.nome_arquivo_saida}
                  </p>
                </div>

                {resultadoBlobUrl && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMostrarPreview((v) => !v)}
                      className="btn-secondary-ghost h-9 px-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      title="Visualizar PDF unificado na tela"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#5b6577]" />
                      <span>{mostrarPreview ? 'Ocultar' : 'Ver'}</span>
                    </button>
                    <a
                      href={resultadoBlobUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary-ghost h-9 px-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      title="Abrir o PDF unificado em uma nova aba"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#5b6577]" />
                      <span>Abrir</span>
                    </a>
                    <a
                      href={resultadoBlobUrl}
                      download={relatorio.nome_arquivo_saida}
                      className="btn-primary-green h-9 px-3 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-white" />
                      <span>Baixar PDF</span>
                    </a>
                  </div>
                )}
              </div>

              {mostrarPreview && resultadoBlobUrl && (
                <div className="border border-[#e5e2db] rounded-[8px] overflow-hidden bg-[#f8f7f4]">
                  <object
                    data={resultadoBlobUrl}
                    type="application/pdf"
                    className="w-full h-[420px]"
                  >
                    <div className="p-4 text-xs text-[#5b6577] text-center space-y-2">
                      <p>Seu navegador não exibiu o PDF incorporado nesta janela.</p>
                      <a
                        href={resultadoBlobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1b4332] font-semibold underline"
                      >
                        Abrir PDF em nova aba
                      </a>
                    </div>
                  </object>
                </div>
              )}

              {/* Lista numerada na ordem final */}
              <ol className="divide-y divide-[#eeebe4] border-y border-[#eeebe4] py-1">
                {relatorio.itens.map((item, idx) => (
                  <li key={`${item.nome}-${idx}`} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="font-mono font-bold text-[#1b4332] tabular-nums shrink-0">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0f172a] break-all">{item.nome}</p>
                        <p className="text-[11px] text-[#5b6577] mt-0.5">
                          {item.tipo_provavel}
                          {item.convertido && (
                            <span className="text-[#c2410c] font-medium">
                              {' '}· Convertido para PDF
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        item.paginas > 1 ? 'font-bold text-[#0f172a]' : 'text-[#5b6577]'
                      }`}
                    >
                      {item.paginas} {item.paginas === 1 ? 'pág' : 'págs'}
                    </span>
                  </li>
                ))}
              </ol>

              {/* Totais */}
              <div className="flex items-center justify-between text-xs font-mono text-[#0f172a]">
                <span>
                  Total: <strong>{relatorio.total_paginas} páginas</strong>
                </span>
                <span className="text-[#5b6577] tabular-nums">
                  {formatarTamanho(relatorio.tamanho_bytes)}
                </span>
              </div>

              {/* Frase obrigatória de fidelidade */}
              <div className="bg-[#f4f8f5] border border-[#d3e4d8] rounded-[8px] px-3.5 py-2.5 text-xs text-[#1b4332] font-medium flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{relatorio.mensagem_fidelidade}</span>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#e5e2db] rounded-[14px] p-5 space-y-3 text-xs text-[#5b6577] leading-relaxed">
              <span className="eyebrow text-[#2d6a4f] block">GARANTIA DE INTEGRIDADE</span>
              <h3 className="font-display text-base font-bold text-[#0f172a]">
                Como funciona a unificação fiel
              </h3>
              <ul className="space-y-2 list-disc list-inside text-[#334155]">
                <li>
                  Os PDFs originais são anexados via <code className="font-mono text-[#0f172a]">pypdf</code> (
                  <code className="font-mono text-[#0f172a]">PdfWriter.append()</code>), mantendo QR codes, códigos de autenticidade e dimensões idênticas.
                </li>
                <li>
                  Nenhuma capa, carimbo, marca d'água, numeração ou recompressão é aplicada.
                </li>
                <li>
                  Imagens (<code className="font-mono">.jpg</code>/<code className="font-mono">.png</code>) e{' '}
                  <code className="font-mono">.docx</code> são convertidos apenas para entrar no lote; os PDFs permanecem intactos.
                </li>
                <li>
                  Todo o processamento ocorre dentro de uma única requisição e os arquivos originais são descartados imediatamente após o download.
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
