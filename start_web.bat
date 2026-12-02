@echo off
cd /d "%~dp0"

echo ============================================
echo  VerifyMe - Web App Setup ^& Start
echo ============================================

:: Check if Node.js is installed
node -v >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed.
    echo Download it from https://nodejs.org and re-run this script.
    pause
    exit /b 1
)

:: Install npm packages if node_modules doesn't exist
if not exist "node_modules" (
    echo [1/2] Installing npm packages - this may take a minute...
    npm install
) else (
    echo [1/2] node_modules found, skipping install.
)

:: Start Next.js dev server
echo [2/2] Starting web app on http://localhost:3000 ...
echo.
echo  Press Ctrl+C to stop the server.
echo ============================================
npm run dev
