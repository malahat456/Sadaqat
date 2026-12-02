@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo  VerifyMe - Deepfake API Setup ^& Start
echo ============================================

set "VENV_PY=%~dp0deepfake_detector\.venv\Scripts\python.exe"
set "VENV_ACT=%~dp0deepfake_detector\.venv\Scripts\activate.bat"

if not exist "%VENV_PY%" goto :create_venv
if not exist "%VENV_ACT%" goto :recreate_venv
"%VENV_PY%" -m pip --version >nul 2>&1
if errorlevel 1 goto :recreate_venv
echo [1/4] Virtual environment OK.
goto :install_deps

:create_venv
echo [1/4] Creating virtual environment...
python -m venv "deepfake_detector\.venv"
if errorlevel 1 (
    echo ERROR: Could not create venv.
    pause
    exit /b 1
)
goto :install_deps

:recreate_venv
echo [1/4] Repairing broken virtual environment...
if exist "deepfake_detector\.venv" rmdir /s /q "deepfake_detector\.venv"
python -m venv "deepfake_detector\.venv"

:install_deps
echo [2/4] Installing dependencies ^(PyTorch may take several minutes^)...
"%VENV_PY%" -m pip install --upgrade pip --quiet
"%VENV_PY%" -m pip install -r "deepfake_detector\requirements.txt"
if errorlevel 1 (
    echo ERROR: pip install failed.
    pause
    exit /b 1
)

echo [3/4] Applying database migrations...
cd /d "%~dp0deepfake_detector"
"%VENV_PY%" manage.py migrate --noinput

netstat -ano | findstr /R /C:":8001 .*LISTENING" >nul 2>&1
if not errorlevel 1 (
    echo.
    echo ERROR: Port 8001 is already in use.
    pause
    exit /b 1
)

echo [4/4] Starting deepfake API on http://127.0.0.1:8001 ...
echo   ^(Next.js expects DEEPFAKE_API_URL=http://127.0.0.1:8001 by default^)
echo.
echo  Press Ctrl+C to stop the server.
echo ============================================
"%VENV_PY%" manage.py runserver 8001
