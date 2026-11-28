@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo       EduCompass AI - Windows Launcher
echo ============================================

if not exist ".venv\Scripts\python.exe" (
    echo Creating a local Python environment...
    where py >nul 2>nul
    if %errorlevel%==0 (
        py -3 -m venv .venv
    ) else (
        python -m venv .venv
    )
    if errorlevel 1 (
        echo Could not create the environment. Install Python 3.11 or newer and try again.
        pause
        exit /b 1
    )
)

set "PY=.venv\Scripts\python.exe"
echo Installing required packages...
"%PY%" -m pip install --upgrade pip
if errorlevel 1 goto install_error
"%PY%" -m pip install -r backend\requirements.txt
if errorlevel 1 goto install_error

echo.
echo Checking Google AI connection...
"%PY%" backend\test_gemma.py
if errorlevel 1 (
    echo.
    echo AI connection test did not pass. The website will still start,
    echo but AI recommendations will need a working key and available model.
    echo Check backend\key.env and run this launcher again.
)

echo.
echo Starting EduCompass AI at http://127.0.0.1:5000
start "EduCompass AI" http://127.0.0.1:5000
"%PY%" backend\app.py
pause
exit /b 0

:install_error
echo Package installation failed. Check your internet connection and Python installation.
pause
exit /b 1
