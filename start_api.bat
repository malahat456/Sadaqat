@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

echo ============================================
echo  VerifyMe - ML API Setup ^& Start
echo ============================================

if not exist "python-api\model\fake_news_model.pkl" (
    echo ERROR: Model files not found in python-api\model\
    echo Place fake_news_model.pkl and label_encoder.pkl in python-api\model\
    pause
    exit /b 1
)

set "VENV_PY=%~dp0python-api\.venv\Scripts\python.exe"
set "VENV_ACT=%~dp0python-api\.venv\Scripts\activate.bat"

:: Recreate venv if missing, broken, or incomplete
if not exist "%VENV_PY%" goto :create_venv
if not exist "%VENV_ACT%" goto :recreate_venv
"%VENV_PY%" -m pip --version >nul 2>&1
if errorlevel 1 goto :recreate_venv
echo [1/4] Virtual environment OK.
goto :install_deps

:create_venv
echo [1/4] Creating virtual environment...
python -m venv "python-api\.venv"
if errorlevel 1 (
    echo ERROR: Could not create venv. Install Python 3.10+ from https://www.python.org/
    pause
    exit /b 1
)
goto :install_deps

:recreate_venv
echo [1/4] Repairing broken virtual environment...
if exist "python-api\.venv" rmdir /s /q "python-api\.venv"
python -m venv "python-api\.venv"
if errorlevel 1 (
    echo ERROR: Could not recreate venv.
    pause
    exit /b 1
)

:install_deps
echo [2/4] Installing dependencies ^(may take several minutes on first run^)...
"%VENV_PY%" -m pip install --upgrade pip --quiet
"%VENV_PY%" -m pip install -r "python-api\requirements.txt"
if errorlevel 1 (
    echo ERROR: pip install failed.
    pause
    exit /b 1
)

echo [3/4] Checking spaCy language model...
"%VENV_PY%" -c "import spacy; spacy.load('en_core_web_sm'); print('spaCy model OK')" 2>nul
if errorlevel 1 (
    echo      Downloading spaCy language model en_core_web_sm...
    "%VENV_PY%" -m spacy download en_core_web_sm
)

netstat -ano | findstr /R /C:":8000 .*LISTENING" >nul 2>&1
if not errorlevel 1 (
    echo.
    echo ERROR: Port 8000 is already in use.
    echo   - Stop Django deepfake server if it is on 8000: use start_deepfake.bat ^(port 8001^) instead.
    echo   - Or end the process:  netstat -ano ^| findstr :8000
    echo.
    pause
    exit /b 1
)

echo [4/4] Starting ML API on http://127.0.0.1:8000 ...
echo.
echo  Press Ctrl+C to stop the server.
echo ============================================
cd /d "%~dp0python-api"
"%VENV_PY%" -m uvicorn main:app --host 127.0.0.1 --port 8000
