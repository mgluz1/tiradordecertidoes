/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tirador de Certidões - GELIC / GoiásFomento
 * Design inspirado na arquitetura editorial e minimalista de conciliador.chiarelli.dev
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { CnpjControlBar } from './components/CnpjControlBar';
import { CertidaoCard } from './components/CertidaoCard';
import { PdfViewerModal } from './components/PdfViewerModal';
import { HistoricoModal, ItemHistoricoCnpj } from './components/HistoricoModal';
import {
  CertidaoCodigo,
  CertidaoState,
  ModoEmissao,
  CERTIDOES_CATALOGO,
  LISTA_CODIGOS_CERTIDOES,
  limparCnpj,
  mascararCnpj,
} from './types/certidoes';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Shield,
  Layers,
  Lock,
} from 'lucide-react';

export default function App() {
  const [cnpj, setCnpj] = useState<string>('00.000.000/0001-91');
  const [razaoSocial, setRazaoSocial] = useState<string>('Banco do Brasil S.A.');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingAction, setIsLoadingAction] = useState<boolean>(false);
  const [toast, setToast] = useState<{ tipo: 'sucesso' | 'erro' | 'info'; mensagem: string } | null>(null);

  // Estado das 7 certidões
  const [certidoes, setCertidoes] = useState<Record<CertidaoCodigo, CertidaoState>>(() => {
    const inicial: any = {};
    for (const codigo of LISTA_CODIGOS_CERTIDOES) {
      const config = CERTIDOES_CATALOGO[codigo];
      inicial[codigo] = {
        codigo,
        filename: config.nomeArquivoPadrao,
        status: 'pendente',
        modo: config.modoPadrao,
        hasFile: false,
      };
    }
    return inicial;
  });

  // Modais
  const [modalPdfCodigo, setModalPdfCodigo] = useState<CertidaoCodigo | null>(null);
  const [isHistoricoOpen, setIsHistoricoOpen] = useState<boolean>(false);
  const [historicoItens, setHistoricoItens] = useState<ItemHistoricoCnpj[]>([]);

  // Carrega histórico de CNPJs
  const carregarHistorico = useCallback(async () => {
    try {
      const res = await fetch('/api/cnpjs');
      if (res.ok) {
        const data = await res.json();
        setHistoricoItens(data);
      }
    } catch (e) {
      console.error('Falha ao carregar histórico:', e);
    }
  }, []);

  // Notificação toast temporária
  const exibirToast = (tipo: 'sucesso' | 'erro' | 'info', mensagem: string) => {
    setToast({ tipo, mensagem });
    setTimeout(() => {
      setToast((atual) => (atual?.mensagem === mensagem ? null : atual));
    }, 4000);
  };

  // Carrega certidões do CNPJ informado
  const carregarCertidoesCnpj = useCallback(async (cnpjParaCarregar: string) => {
    const limpo = limparCnpj(cnpjParaCarregar);
    if (!limpo || limpo.length < 14) return;

    setIsLoading(true);
    try {
      const res = await fetch(`/api/certidoes/${limpo}`);
      if (res.ok) {
        const data = await res.json();
        if (data.razaoSocial && !razaoSocial) {
          setRazaoSocial(data.razaoSocial);
        }
        setCertidoes(data.certidoes);
      }
    } catch (err: any) {
      console.error('Erro ao buscar certidões:', err);
    } finally {
      setIsLoading(false);
    }
  }, [razaoSocial]);

  useEffect(() => {
    carregarHistorico();
  }, [carregarHistorico]);

  useEffect(() => {
    const limpo = limparCnpj(cnpj);
    if (limpo.length === 14) {
      carregarCertidoesCnpj(limpo);
    }
  }, [cnpj, carregarCertidoesCnpj]);

  // Salvar dados do CNPJ
  const handleSalvarCnpj = async () => {
    const limpo = limparCnpj(cnpj);
    if (!limpo) return;

    try {
      const res = await fetch('/api/cnpjs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cnpj: limpo, razaoSocial }),
      });
      if (res.ok) {
        exibirToast('sucesso', 'Cadastro do CNPJ atualizado com sucesso no banco de dados.');
        carregarHistorico();
      }
    } catch (e) {
      exibirToast('erro', 'Falha ao salvar dados do CNPJ.');
    }
  };

  // Upload manual assistido de PDF
  const handleUploadFile = async (codigo: CertidaoCodigo, file: File) => {
    const limpo = limparCnpj(cnpj);
    if (!limpo) {
      throw new Error('Informe um CNPJ antes de anexar a certidão.');
    }

    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`/api/upload/${limpo}/${codigo}`, {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Falha ao validar e salvar o arquivo.');
    }

    exibirToast(
      'sucesso',
      `Certidão [${CERTIDOES_CATALOGO[codigo].numero}] anexada e validada!`
    );

    await carregarCertidoesCnpj(limpo);
    await carregarHistorico();
  };

  // Exclusão de arquivo
  const handleDeleteFile = async (codigo: CertidaoCodigo) => {
    const limpo = limparCnpj(cnpj);
    if (!limpo) return;

    try {
      const res = await fetch(`/api/files/${limpo}/${codigo}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        exibirToast('info', `Certidão [${CERTIDOES_CATALOGO[codigo].numero}] removida.`);
        await carregarCertidoesCnpj(limpo);
        await carregarHistorico();
      }
    } catch (e) {
      exibirToast('erro', 'Falha ao remover arquivo.');
    }
  };

  // Mudança de modo
  const handleChangeModo = (codigo: CertidaoCodigo, modo: ModoEmissao) => {
    setCertidoes((prev) => ({
      ...prev,
      [codigo]: {
        ...prev[codigo],
        modo,
      },
    }));
  };

  // Executar automação Playwright
  const handleExecutarAutomatico = async (codigo: CertidaoCodigo) => {
    const limpo = limparCnpj(cnpj);
    if (!limpo) return;

    setIsLoadingAction(true);
    try {
      const res = await fetch(`/api/executar-automatico/${limpo}/${codigo}`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        exibirToast(
          'info',
          `Playwright: ${data.mensagem}`
        );
      }
    } catch (e) {
      exibirToast('erro', 'Falha ao acionar automação.');
    } finally {
      setIsLoadingAction(false);
    }
  };

  // Salvar metadados editados no modal
  const handleSaveMetadata = async (
    codigo: CertidaoCodigo,
    dados: {
      dataValidade?: string;
      situacao?: string;
      codigoAutenticidade?: string;
      observacoes?: string;
    }
  ) => {
    const limpo = limparCnpj(cnpj);
    if (!limpo) return;

    const res = await fetch(`/api/certidoes/${limpo}/${codigo}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });

    if (res.ok) {
      await carregarCertidoesCnpj(limpo);
      await carregarHistorico();
    }
  };

  // Abrir todos os portais
  const handleAbrirTodosPortais = () => {
    const limpo = limparCnpj(cnpj);
    if (limpo) {
      navigator.clipboard.writeText(limpo);
    }

    const portais = [
      CERTIDOES_CATALOGO['01_FGTS'].url,
      CERTIDOES_CATALOGO['03_RECEITA_FEDERAL'].url,
      CERTIDOES_CATALOGO['04_TRABALHISTA'].url,
      CERTIDOES_CATALOGO['05_SEFAZ'].url,
      CERTIDOES_CATALOGO['06_TRIBUTOS_MUNICIPAIS'].url,
      CERTIDOES_CATALOGO['07_CADIN'].url,
    ];

    portais.forEach((url) => {
      window.open(url, '_blank');
    });

    exibirToast(
      'info',
      'Portais governamentais abertos em abas. CNPJ copiado para a área de transferência.'
    );
  };

  // Emitir automáticos
  const handleEmitirAutomaticos = async () => {
    const limpo = limparCnpj(cnpj);
    if (!limpo) return;

    exibirToast(
      'info',
      'Acionando emissão automática Playwright para o FGTS (01 CRF e 02 Histórico).'
    );
    await handleExecutarAutomatico('01_FGTS');
  };

  // Download do ZIP
  const handleDownloadZip = () => {
    const limpo = limparCnpj(cnpj);
    if (!limpo) return;
    window.location.href = `/api/download-zip/${limpo}`;
    exibirToast('sucesso', 'Download do arquivo ZIP iniciado...');
  };

  // Compilar em PDF Único
  const handleCompilarPdf = () => {
    const limpo = limparCnpj(cnpj);
    if (!limpo) return;
    window.location.href = `/api/compilar-pdf/${limpo}`;
    exibirToast(
      'sucesso',
      'Compilando PDF único com Folha de Rosto Oficial da GELIC...'
    );
  };

  const proximaCertidaoPendente = LISTA_CODIGOS_CERTIDOES.find(
    (c) => certidoes[c]?.status !== 'ok'
  );

  const totalOk = LISTA_CODIGOS_CERTIDOES.filter((c) => certidoes[c]?.status === 'ok').length;

  const focarCertidao = (codigo: CertidaoCodigo) => {
    const elemento = document.getElementById(`card-${codigo}`);
    if (elemento) {
      elemento.scrollIntoView({ behavior: 'smooth', block: 'center' });
      elemento.classList.add('ring-2', 'ring-[#1b4332]');
      setTimeout(() => {
        elemento.classList.remove('ring-2', 'ring-[#1b4332]');
      }, 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f7f4] flex flex-col font-body selection:bg-[#d3e4d8] selection:text-[#1b4332]">
      {/* Cabeçalho */}
      <Header
        totalOk={totalOk}
        totalCertidoes={7}
        onOpenHistorico={() => setIsHistoricoOpen(true)}
        historicoCount={historicoItens.length}
      />

      {/* Barra de Controle de CNPJ */}
      <CnpjControlBar
        cnpj={cnpj}
        onChangeCnpj={setCnpj}
        razaoSocial={razaoSocial}
        onChangeRazaoSocial={setRazaoSocial}
        onSalvarCnpj={handleSalvarCnpj}
        certidoes={certidoes}
        onAbrirTodosPortais={handleAbrirTodosPortais}
        onEmitirAutomaticos={handleEmitirAutomaticos}
        onDownloadZip={handleDownloadZip}
        onCompilarPdf={handleCompilarPdf}
        isLoadingAction={isLoadingAction}
        proximaCertidaoPendente={proximaCertidaoPendente}
        onFocarCertidao={focarCertidao}
      />

      {/* Toast Flutuante */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-3 duration-300">
          <div
            className={`px-4 py-3 rounded-[8px] shadow-lg border text-xs font-medium flex items-center gap-2 max-w-md ${
              toast.tipo === 'sucesso'
                ? 'bg-[#e7f0e9] border-[#d3e4d8] text-[#1b4332]'
                : toast.tipo === 'erro'
                ? 'bg-[#fdecea] border-[#fecdca] text-[#b42318]'
                : 'bg-[#0f172a] border-[#334155] text-white'
            }`}
          >
            {toast.tipo === 'sucesso' && <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1b4332]" />}
            {toast.tipo === 'erro' && <AlertCircle className="w-4 h-4 shrink-0 text-[#b42318]" />}
            {toast.tipo === 'info' && <Info className="w-4 h-4 text-[#86d6a8] shrink-0" />}
            <span>{toast.mensagem}</span>
          </div>
        </div>
      )}

      {/* Conteúdo Principal: Grid das 7 Certidões */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Título da Seção */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#e5e2db] pb-3">
          <div>
            <span className="eyebrow text-[#2d6a4f]">HABILITAÇÃO FISCAL E TRABALHISTA</span>
            <h2 className="font-display text-xl font-bold text-[#0f172a] mt-0.5">
              Relação dos 7 Documentos Exigidos
            </h2>
          </div>
          <p className="text-xs text-[#5b6577] font-mono">
            Arquivos armazenados localmente em: <span className="text-[#0f172a]">certidoes/&lt;CNPJ&gt;/</span>
          </p>
        </div>

        {/* Grid dos 7 Cartões */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {LISTA_CODIGOS_CERTIDOES.map((codigo) => (
            <CertidaoCard
              key={codigo}
              config={CERTIDOES_CATALOGO[codigo]}
              state={certidoes[codigo]}
              cnpj={cnpj}
              onUploadFile={handleUploadFile}
              onDeleteFile={handleDeleteFile}
              onViewPdf={(cod) => setModalPdfCodigo(cod)}
              onChangeModo={handleChangeModo}
              onExecutarAutomatico={handleExecutarAutomatico}
              isProcessing={isLoadingAction}
            />
          ))}
        </div>

        {/* Bloco de Rastreabilidade e Arquitetura Local */}
        <div className="bg-white border border-[#e5e2db] rounded-[14px] p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4 text-[#1b4332]" />
            <h3 className="font-display text-sm font-bold text-[#0f172a]">
              Arquitetura de Segurança & Processamento Local · GELIC
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#5b6577] leading-relaxed">
            <div className="space-y-1">
              <p className="font-semibold text-[#0f172a] flex items-center gap-1.5 font-mono text-[11px] uppercase">
                <Lock className="w-3.5 h-3.5 text-[#2d6a4f]" />
                1. Sem Vazamento de Dados
              </p>
              <p>
                Os relatórios, certidões e CNPJs são consultados e processados exclusivamente na máquina do operador de TI. Nenhum documento é enviado para servidores em nuvem.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-[#0f172a] flex items-center gap-1.5 font-mono text-[11px] uppercase">
                <Layers className="w-3.5 h-3.5 text-[#2d6a4f]" />
                2. Validação Rigorosa de Páginas
              </p>
              <p>
                Nenhum PDF é marcado como regular sem passar pela leitura do cabeçalho binário, contagem real de páginas e verificação de prazos de validade.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-[#0f172a] flex items-center gap-1.5 font-mono text-[11px] uppercase">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2d6a4f]" />
                3. Folha de Rosto Compilada
              </p>
              <p>
                O botão de compilação gera um documento PDF único já com a Folha de Rosto Oficial da GELIC, pronto para inclusão direta no processo administrativo.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Modal de Pré-visualização do PDF */}
      {modalPdfCodigo && (
        <PdfViewerModal
          isOpen={true}
          onClose={() => setModalPdfCodigo(null)}
          cnpj={limparCnpj(cnpj)}
          codigo={modalPdfCodigo}
          certidaoState={certidoes[modalPdfCodigo]}
          onSaveMetadata={handleSaveMetadata}
        />
      )}

      {/* Modal de Histórico de CNPJs */}
      <HistoricoModal
        isOpen={isHistoricoOpen}
        onClose={() => setIsHistoricoOpen(false)}
        itens={historicoItens}
        onSelecionarCnpj={(novoCnpj) => {
          setCnpj(mascararCnpj(novoCnpj));
          carregarCertidoesCnpj(novoCnpj);
        }}
      />
    </div>
  );
}
