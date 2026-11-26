#!/usr/bin/env python3
"""
Tirador de Certidões - GELIC / GoiásFomento
Emissão Automatizada do FGTS: 01_FGTS.pdf (CRF) e 02_FGTS_VALIDADA.pdf (Histórico)
Na mesma sessão no portal da Caixa Econômica Federal.

Recalibrar seletores:
  playwright codegen https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf
"""

import sys
import time
from pathlib import Path
from core import AutomacaoCore, carregar_configuracoes

# Seletores isolados para fácil calibração
URL_PORTAL_CAIXA = "https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf"
SELETOR_INPUT_CNPJ = "input[name*='inscricao'], input[id*='txtInscricao'], input[type='text']"
SELETOR_BOTAO_CONSULTAR = "input[type='submit'][value*='Consultar'], button:has-text('Consultar')"
SELETOR_LINK_CRF = "a:has-text('Certificado de Regularidade do FGTS - CRF')"
SELETOR_LINK_HISTORICO = "a:has-text('Consulta Histórico do Empregador')"
SELETOR_BOTAO_IMPRIMIR = "input[value*='Imprimir'], button:has-text('Imprimir'), a:has-text('Imprimir')"

def emitir_fgts_duplo(cnpj: str) -> bool:
    cnpj_limpo = "".join(filter(str.isalnum, cnpj))
    print(f"\n[GELIC] Iniciando emissão FGTS (01 CRF e 02 Histórico) para o CNPJ: {cnpj_limpo}")

    with AutomacaoCore(headless=False) as bot:
        page = bot.obter_pagina()
        pasta_destino = bot.garantir_pasta_cnpj(cnpj_limpo)
        arquivo_01 = pasta_destino / "01_FGTS.pdf"
        arquivo_02 = pasta_destino / "02_FGTS_VALIDADA.pdf"

        try:
            print(f"[GELIC] Acessando portal da Caixa: {URL_PORTAL_CAIXA}")
            page.goto(URL_PORTAL_CAIXA, wait_until="networkidle", timeout=45000)

            # Preenchimento do CNPJ
            page.wait_for_selector(SELETOR_INPUT_CNPJ, timeout=15000)
            page.fill(SELETOR_INPUT_CNPJ, cnpj_limpo)
            time.sleep(0.5)

            # Verifica se há desafio/captcha na tela inicial
            if page.locator("iframe[src*='recaptcha'], .h-captcha, img[src*='captcha']").count() > 0:
                bot.pausar_para_captcha(page, "Captcha detectado na consulta do FGTS")

            print("[GELIC] Clicando em Consultar...")
            page.click(SELETOR_BOTAO_CONSULTAR)
            page.wait_for_load_state("networkidle", timeout=30000)

            # Verificação de bloqueio ou erro
            conteudo = page.content().lower()
            if "acesso negado" in conteudo or "bloqueio" in conteudo:
                print("[GELIC ALERTA] Acesso bloqueado pelo portal da Caixa. Converter para MANUAL ASSISTIDO.")
                bot.salvar_debug(page, "fgts_bloqueio")
                return False

            # Se houver captcha após o submit
            if "captcha" in conteudo and page.locator("input[name*='captcha']").count() > 0:
                bot.pausar_para_captcha(page, "Resolução de desafio Caixa")

            # -------------------------------------------------------------
            # PASSO 1: Emissão do 01_FGTS.pdf (Certificado CRF)
            # -------------------------------------------------------------
            print("[GELIC] Localizando opção 'Certificado de Regularidade do FGTS - CRF'...")
            link_crf = page.locator(SELETOR_LINK_CRF)
            if link_crf.count() > 0:
                with page.expect_download(timeout=10000) as download_info:
                    try:
                        link_crf.first.click()
                    except Exception:
                        pass
                
                try:
                    download = download_info.value
                    download.save_as(str(arquivo_01))
                    print(f"✅ [01_FGTS.pdf] Salvo com sucesso em: {arquivo_01}")
                except Exception:
                    # Se não gerou download direto, imprime a página atual em PDF
                    page.pdf(path=str(arquivo_01), format="A4", print_background=True)
                    print(f"✅ [01_FGTS.pdf] Página impressa em PDF em: {arquivo_01}")
            else:
                # Tenta impressão direta do espelho
                page.pdf(path=str(arquivo_01), format="A4", print_background=True)
                print(f"ℹ️ [01_FGTS.pdf] Gerado por espelho impresso em: {arquivo_01}")

            # -------------------------------------------------------------
            # PASSO 2: Emissão do 02_FGTS_VALIDADA.pdf (Histórico na mesma sessão)
            # -------------------------------------------------------------
            print("[GELIC] Localizando opção 'Consulta Histórico do Empregador'...")
            link_hist = page.locator(SELETOR_LINK_HISTORICO)
            if link_hist.count() > 0:
                link_hist.first.click()
                page.wait_for_load_state("networkidle", timeout=15000)
                time.sleep(1)
                page.pdf(path=str(arquivo_02), format="A4", print_background=True)
                print(f"✅ [02_FGTS_VALIDADA.pdf] Salvo com sucesso em: {arquivo_02}")
            else:
                print("⚠️ [02_FGTS_VALIDADA.pdf] Link de histórico não encontrado na página atual.")
                bot.salvar_debug(page, "fgts_historico_nao_encontrado")

            print("\n[GELIC] Emissão da sessão FGTS finalizada!")
            return True

        except Exception as e:
            print(f"❌ [GELIC ERRO] Falha no fluxo automático do FGTS: {e}")
            bot.salvar_debug(page, "fgts_erro_execucao")
            print("👉 O operador pode concluir a emissão via MODO MANUAL ASSISTIDO na interface web sem perder progresso.")
            return False

if __name__ == "__main__":
    cnpj_arg = sys.argv[1] if len(sys.argv) > 1 else "00000000000191"
    emitir_fgts_duplo(cnpj_arg)
