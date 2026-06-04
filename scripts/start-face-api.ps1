# Démarre l'API visage sur le port 8000 (Node — pas besoin de Python)
Set-Location "$PSScriptRoot\.."
Write-Host "Demarrage API visage (mock Node) sur http://localhost:8000 ..."
node scripts/face-api-mock.mjs
