@echo off
REM ===================================================
REM  GazeShift AI Commerce - Quick Start Script
REM  For Hackathon Judges: 2-Terminal Launch Setup
REM ===================================================

echo.
echo ╔═══════════════════════════════════════════════════╗
echo ║     🏆 GazeShift AI Commerce - Quick Start        ║
echo ║          Eye-Tracking E-Commerce AI               ║
echo ╚═══════════════════════════════════════════════════╝
echo.
echo Opening BACKEND and FRONTEND terminals...
echo.

REM Get the workspace root
set WORKSPACE_ROOT=c:\Users\HAI\Downloads\gazeshift-ecommerce-v2\gaze_eye_ai

REM Terminal 1: Backend (FastAPI + LangGraph)
echo Starting Backend Server (Port 8000)...
start cmd /k "cd %WORKSPACE_ROOT%\backend && ..\venv\Scripts\activate.bat && python -m uvicorn main:app --reload --port 8000"

REM Wait 3 seconds for backend to start
timeout /t 3 /nobreak

REM Terminal 2: Frontend (React + Vite)
echo Starting Frontend Server (Port 5173)...
start cmd /k "cd %WORKSPACE_ROOT%\frontend && npm run dev"

echo.
echo ╔═══════════════════════════════════════════════════╗
echo ║          ✅ SERVERS STARTING...                   ║
echo ╚═══════════════════════════════════════════════════╝
echo.
echo When ready, open your browser to:
echo.
echo   🌐 http://localhost:5173
echo.
echo Then:
echo   1. Click "Start Eye Tracking"
echo   2. Allow Camera Access
echo   3. Complete 9-Point Calibration (3 seconds)
echo   4. Look at ANY product and watch the MAGIC! ✨
echo.
echo Expected Timeline:
echo   • 0s-1s:   Product glows and scales
echo   • 2.5s:    Top 5 reviews appear
echo   • 4s:      Special offer pops up
echo   • 6s:      BUY NOW button highlights
echo   • 9s:      Auto-advance to next product
echo.
echo ╔═══════════════════════════════════════════════════╗
echo ║  For Judges: Hover over products to see effects   ║
echo ║  Eye-Tracking Mode: Look at products for 2.5s    ║
echo ║  Category Filters: Click Shoes/Audio/Watches/    ║
echo ║                    Phones to browse by category   ║
echo ╚═══════════════════════════════════════════════════╝
echo.
pause
