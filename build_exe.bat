@echo off
title Building PromptStrike Standalone Executable
cd /d "%~dp0"

echo.
echo  ====================================================
echo    PromptStrike - Compiling Standalone Executable
echo  ====================================================
echo.

echo [*] Step 1/3: Building Next.js static UI...
cd frontend
call npm run build
if %errorlevel% neq 0 (
    echo [!] Frontend build failed.
    exit /b %errorlevel%
)
cd ..

echo.
echo [*] Step 2/3: Compiling Python Backend and WebView via PyInstaller...
.\backend\venv\Scripts\pyinstaller.exe --noconfirm --distpath dist_release PromptStrike.spec
if %errorlevel% neq 0 (
    echo [!] PyInstaller build failed.
    exit /b %errorlevel%
)

echo.
echo [*] Step 3/3: Build Complete!
echo [+] Executable located at: dist_release\PromptStrike\PromptStrike.exe
echo.
