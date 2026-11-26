#!/usr/bin/env python3
"""
Tirador de Certidões - GELIC / GoiásFomento
Módulo Central de Automação (core.py)
Gerencia o ciclo de vida do Playwright, perfil persistente,
pausa assistida para resolução de CAPTCHA pelo operador e captura de diagnóstico.
"""

import os
import sys
import time
import yaml
from pathlib import Path
from typing import Optional, Tuple
from playwright.sync_api import sync_playwright, BrowserContext, Page, Playwright

BASE_DIR = Path(__file__).resolve().parent
DEBUG_DIR = BASE_DIR / "_debug"
DEBUG_DIR.mkdir(exist_ok=True)
CERTIDOES_DIR = BASE_DIR / "certidoes"
CERTIDOES_DIR.mkdir(exist_ok=True)
CONFIG_FILE = BASE_DIR / "certidoes.yaml"

def carregar_configuracoes() -> dict:
    """Carrega o arquivo certidoes.yaml de configuração."""
    if not CONFIG_FILE.exists():
        raise FileNotFoundError(f"Arquivo de configuração não encontrado: {CONFIG_FILE}")
    with open(CONFIG_FILE, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)

class AutomacaoCore:
    def __init__(self, headless: bool = False):
        self.config = carregar_configuracoes()
        self.headless = headless
        self.playwright: Optional[Playwright] = None
        self.context: Optional[BrowserContext] = None
        self.profile_dir = BASE_DIR / self.config["app"]["navegador"].get("user_data_dir", ".playwright_profile")

    def __enter__(self):
        self.iniciar()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.encerrar()

    def iniciar(self):
        """Inicializa o Playwright com perfil persistente de navegador visível."""
        self.playwright = sync_playwright().start()
        viewport = self.config["app"]["navegador"]["viewport"]

        print(f"[GELIC] Inicializando navegador (visível={not self.headless})...")
        self.context = self.playwright.chromium.launch_persistent_context(
            user_data_dir=str(self.profile_dir),
            headless=self.headless,
            viewport={"width": viewport["width"], "height": viewport["height"]},
            locale="pt-BR",
            timezone_id="America/Sao_Paulo",
            accept_downloads=True,
            args=[
                "--disable-blink-features=AutomationControlled",
                "--no-sandbox",
            ],
        )

    def encerrar(self):
        """Encerra a sessão do navegador e do Playwright."""
        if self.context:
            self.context.close()
        if self.playwright:
            self.playwright.stop()
        print("[GELIC] Sessão de navegador finalizada.")

    def obter_pagina(self) -> Page:
        """Retorna a página principal ativa ou cria uma nova aba."""
        if self.context.pages:
            return self.context.pages[0]
        return self.context.new_page()

    def pausar_para_captcha(self, page: Page, motivo: str = "CAPTCHA detectado"):
        """
        Pausa a automação, traz a janela para frente e aguarda o operador humano resolver o desafio.
        REGRA INEGOCIÁVEL: Não tenta burlar o captcha.
        """
        print("\n" + "=" * 70)
        print(f"⚠️  [INTERVENÇÃO NECESSÁRIA - GELIC] {motivo.upper()}")
        print("    O portal governamental solicitou verificação humana.")
        print("    Por favor, resolva o desafio na janela do navegador que está aberta.")
        print("=" * 70)

        try:
            page.bring_to_front()
        except Exception:
            pass

        input("👉 Pressione ENTER no terminal assim que concluir o captcha no navegador...")
        print("[GELIC] Retomando fluxo automatizado...\n")

    def salvar_debug(self, page: Page, prefixo: str) -> Tuple[Path, Path]:
        """Salva screenshot e HTML completo para investigação do operador de TI."""
        timestamp = time.strftime("%Y%m%d_%H%M%S")
        screenshot_path = DEBUG_DIR / f"{prefixo}_{timestamp}.png"
        html_path = DEBUG_DIR / f"{prefixo}_{timestamp}.html"

        try:
            page.screenshot(path=str(screenshot_path), full_page=True)
            with open(html_path, "w", encoding="utf-8") as f:
                f.write(page.content())
            print(f"[GELIC DEBUG] Evidências salvas em:\n  - {screenshot_path}\n  - {html_path}")
        except Exception as e:
            print(f"[GELIC DEBUG] Falha ao capturar evidências de debug: {e}")

        return screenshot_path, html_path

    def garantir_pasta_cnpj(self, cnpj: str) -> Path:
        """Garante a pasta destino para os arquivos em certidoes/<CNPJ>/."""
        cnpj_limpo = "".join(filter(str.isalnum, cnpj))
        pasta = CERTIDOES_DIR / cnpj_limpo
        pasta.mkdir(parents=True, exist_ok=True)
        return pasta
