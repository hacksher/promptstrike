@echo off
echo.
echo  ====================================================
echo   PromptStrike - AI Red Teaming ^& Pentest Studio
echo  ====================================================
echo.

echo [1] Run as Desktop App (Tauri - recommended)
echo [2] Run in Browser (dev mode)
echo.
set /p choice="Choose mode [1/2]: "

if "%choice%"=="2" goto browser

:desktop
echo.
echo [*] Launching PromptStrike Desktop App...
echo [*] This will open a native window automatically.
echo.
cd /d "%~dp0\frontend"
npm run tauri:dev
goto end

:browser
echo.
echo [*] Starting PromptStrike backend...
start "PromptStrike Backend" /min cmd /c "cd /d "%~dp0\backend" && .\venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000"
timeout /t 3 /nobreak >nul

echo [*] Starting PromptStrike frontend...
cd /d "%~dp0\frontend"
npm run dev

:end
