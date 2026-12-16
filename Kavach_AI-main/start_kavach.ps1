# Launch KAVACH Backend (port 8000) and Frontend (port 5173)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "Starting KAVACH Backend on http://localhost:8000 ..." -ForegroundColor Cyan
Start-Process -FilePath "python" -ArgumentList "-m", "uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000" -WorkingDirectory $root
Write-Host "Starting KAVACH Frontend on http://localhost:5173 ..." -ForegroundColor Cyan
Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory (Join-Path $root "frontend")
Write-Host "KAVACH is starting. Open http://localhost:5173 in your browser." -ForegroundColor Green
