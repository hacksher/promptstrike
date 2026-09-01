@echo off
title PromptStrike - AI Red Teaming Studio
cd /d "%~dp0"

echo.
echo  ====================================================
echo    PromptStrike - AI Red Teaming ^& Pentest Studio
echo  ====================================================
echo.
echo [*] Launching Native Desktop App...

.\backend\venv\Scripts\python.exe desktop.py
