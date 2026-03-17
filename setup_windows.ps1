# setup_windows.ps1
# Run this from the project root: .\setup_windows.ps1

Write-Host "`n=== GazeShift Windows Setup ===" -ForegroundColor Cyan

# ── Backend ───────────────────────────────────────────────────────────────────
Write-Host "`n[1/4] Setting up Python backend..." -ForegroundColor Yellow

Set-Location backend

# Create venv
python -m venv venv
Write-Host "  venv created" -ForegroundColor Green

# Activate venv
.\venv\Scripts\Activate.ps1

# Upgrade pip silently
python -m pip install --upgrade pip --quiet

# Install dependencies
Write-Host "  Installing packages (this takes ~1 min)..." -ForegroundColor Yellow
pip install -r requirements.txt --quiet
Write-Host "  Packages installed" -ForegroundColor Green

# Create .env from example
if (-Not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "  .env created — open it and paste your TAVILY_API_KEY!" -ForegroundColor Magenta
} else {
    Write-Host "  .env already exists" -ForegroundColor Green
}

Set-Location ..

# ── Frontend ──────────────────────────────────────────────────────────────────
Write-Host "`n[2/4] Setting up React frontend..." -ForegroundColor Yellow

Set-Location frontend
npm install --silent
Write-Host "  npm packages installed" -ForegroundColor Green
Set-Location ..

Write-Host "`n=== Setup complete! ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "NEXT STEPS:" -ForegroundColor White
Write-Host "  1. Open backend\.env and set your TAVILY_API_KEY" -ForegroundColor Yellow
Write-Host "  2. In terminal 1 (backend):" -ForegroundColor White
Write-Host "       cd backend" -ForegroundColor Cyan
Write-Host "       .\venv\Scripts\Activate.ps1" -ForegroundColor Cyan
Write-Host "       python -m uvicorn main:app --reload --port 8000" -ForegroundColor Cyan
Write-Host "  3. In terminal 2 (frontend):" -ForegroundColor White
Write-Host "       cd frontend" -ForegroundColor Cyan
Write-Host "       npm run dev" -ForegroundColor Cyan
Write-Host "  4. Open http://localhost:5173 and allow camera access" -ForegroundColor White
Write-Host ""
