@echo off
title Autonomo System Launcher

echo Starting Ollama...
start /min "" cmd /c "ollama serve"

echo Starting Autonomo Backend Core...
start /min "" cmd /c "cd /d d:\AUTOMO\autonomo\backend && .venv\Scripts\activate && uvicorn main:app --host 127.0.0.1 --port 4001"

echo Starting Autonomo Frontend Engine...
start /min "" cmd /c "cd /d d:\AUTOMO\autonomo\ui && npm run dev"

echo Waiting for systems to initialize...
timeout /t 6 /nobreak > nul

"C:\Program Files\Google\Chrome\Application\chrome.exe" --app=http://localhost:5173 --new-window
exit
