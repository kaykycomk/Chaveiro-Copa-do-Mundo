@echo off
chcp 65001 >nul
title Powerade Chaveiro

echo.
echo  Powerade Chaveiro - Iniciando...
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

cd /d "%~dp0backend"
if not exist "node_modules" (
    echo  Instalando dependencias do servidor...
    call npm install --silent
    if errorlevel 1 (
        echo  A instalacao do servidor falhou. Confira a internet e tente de novo.
        pause
        exit /b 1
    )
)

cd /d "%~dp0frontend"
if not exist "node_modules" (
    echo  Instalando dependencias do app...
    call npm install --silent
    if errorlevel 1 (
        echo  A instalacao do app falhou. Confira a internet e tente de novo.
        pause
        exit /b 1
    )
)

cd /d "%~dp0backend"
node porta-em-uso.js 3001
if errorlevel 1 (
    echo  Iniciando servidor...
    start "Servidor" /min cmd /c "node server.js || pause"
    timeout /t 2 /nobreak >nul
) else (
    echo  O servidor ja esta aberto.
)

node porta-em-uso.js 5173
if errorlevel 1 (
    echo  Abrindo navegador...
    cd /d "%~dp0frontend"
    start "App" cmd /c "npx vite --port 5173 --strictPort --open || pause"
) else (
    echo  O app ja esta aberto.
    start http://localhost:5173
)

exit
