@echo off
REM ==============================================================================
REM start_dashboard.bat: Launch Node.js + MySQL Backend & React Frontend
REM Energy & Power Grid Big Data Analytics Dashboard
REM ==============================================================================

echo ========================================================================
echo   STARTING ENERGY & POWER GRID BIG DATA WEB DASHBOARD (MySQL + Node)
echo ========================================================================

cd /d "%~dp0"

echo [1/2] Launching Node.js + MySQL API Server on http://localhost:8000 ...
start "Grid Backend (Node + MySQL)" cmd /k "node dashboard\backend\server.js"

echo [2/2] Launching React Vite Frontend on http://localhost:5173 ...
start "Grid Frontend (React)" cmd /k "cd dashboard\frontend && npx vite --port 5173"

echo ========================================================================
echo Dashboard is starting!
echo Frontend: http://localhost:5173
echo Backend API Health: http://localhost:8000/api/health
echo ========================================================================
