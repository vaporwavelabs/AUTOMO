@echo off
title AUTONOMO STARTUP SEQUENCE

echo [1/3] Running Pre-Flight Checks...
powershell -ExecutionPolicy Bypass -File "%~dp0scripts\init.ps1"
if %errorlevel% neq 0 (
    echo Pre-flight checks failed.
    pause
    exit /b %errorlevel%
)

echo [2/3] Starting Backend (FastAPI)...
start "AUTONOMO - BACKEND" cmd /c "cd %~dp0backend && .venv\Scripts\activate && uvicorn main:app --host 127.0.0.1 --port 4001"

echo [3/3] Starting Frontend (Vite)...
start "AUTONOMO - FRONTEND" cmd /c "cd %~dp0ui && npm run dev"

echo.
echo AUTONOMO Initialized.
echo - Backend: http://localhost:4001
echo - Frontend: http://localhost:5173
echo.
pause
