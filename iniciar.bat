@echo off
chcp 65001 >nul
title Powerade Chaveiro

echo.
echo  Powerade Chaveiro - Iniciando...
echo  ─────────────────────────────────────
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  Node.js nao encontrado!
    echo  Acesse https://nodejs.org e instale a versao LTS.
    echo  Apos instalar, abra este arquivo novamente.
    echo.
    start https://nodejs.org
    pause
    exit /b 1
)

echo  Instalando dependencias do servidor...
cd /d "%~dp0backend"
if not exist "node_modules" (
    call npm install --silent
)

echo  Instalando dependencias do app...
cd /d "%~dp0frontend"
if not exist "node_modules" (
    call npm install --silent
)

echo  Iniciando servidor...
cd /d "%~dp0backend"
start "Servidor" /min cmd /c "node server.js"

timeout /t 2 /nobreak >nul

echo  Abrindo navegador...
cd /d "%~dp0frontend"
start "App" cmd /c "npx vite --open"

exit