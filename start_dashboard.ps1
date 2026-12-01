# ==============================================================================
# start_dashboard.ps1: Launch Node.js + MySQL Backend & React Frontend
# ==============================================================================

Write-Host "========================================================================" -ForegroundColor Cyan
Write-Host "   STARTING ENERGY & POWER GRID WEB DASHBOARD (Node.js + MySQL 8.4)     " -ForegroundColor Cyan
Write-Host "========================================================================"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

Write-Host "[1/2] Starting Node.js + MySQL API Server on http://localhost:8000 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$scriptDir'; node dashboard/backend/server.js"

Write-Host "[2/2] Starting React Vite Frontend on http://localhost:5173 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$scriptDir\dashboard\frontend'; npx vite --port 5173"

Write-Host "`n========================================================================" -ForegroundColor Green
Write-Host "Dashboard Launched Successfully!" -ForegroundColor Green
Write-Host "  -> Frontend Dashboard : http://localhost:5173" -ForegroundColor White
Write-Host "  -> Backend Health API : http://localhost:8000/api/health" -ForegroundColor White
Write-Host "========================================================================"
