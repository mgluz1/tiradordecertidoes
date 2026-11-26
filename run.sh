#!/usr/bin/env bash
set -e

echo "=============================================================================="
echo "[GELIC - GOIÁSFOMENTO] Tirador de Certidões de Habilitação Fiscal e Trabalhista"
echo "=============================================================================="
echo ""

if [ ! -f ".env" ]; then
    echo "[AVISO] Criando arquivo .env a partir de .env.example..."
    cp .env.example .env
fi

if [ ! -d "node_modules" ]; then
    echo "[PASSO 1/2] Instalando dependências..."
    npm install
fi

echo "[PASSO 2/2] Iniciando o servidor web local em http://127.0.0.1:3000..."
echo ""
echo "Pressione Ctrl+C para encerrar o servidor quando terminar."
echo ""
npm run dev
