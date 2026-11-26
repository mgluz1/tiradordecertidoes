@echo off
chcp 65001 > nul
echo ==============================================================================
echo [GELIC - GOIÁSFOMENTO] Tirador de Certidões de Habilitação Fiscal e Trabalhista
echo ==============================================================================
echo.

IF NOT EXIST ".env" (
    echo [AVISO] Arquivo .env não encontrado. Copiando de .env.example...
    copy .env.example .env > nul
)

IF NOT EXIST "node_modules" (
    echo [PASSO 1/2] Instalando dependencias do Node.js...
    call npm install
)

echo [PASSO 2/2] Iniciando o servidor web local em http://127.0.0.1:3000...
echo.
echo Pressione Ctrl+C para encerrar o servidor quando terminar.
echo.
call npm run dev
