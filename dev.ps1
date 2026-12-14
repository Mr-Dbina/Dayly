# Starts everything: database, API (its own window), then the app at http://localhost:8081
$ErrorActionPreference = 'Stop'
& "$PSScriptRoot\db.ps1"
Start-Process pwsh -ArgumentList '-NoExit', '-Command', 'cargo run' -WorkingDirectory "$PSScriptRoot"
Set-Location "$PSScriptRoot\app"
npx expo start --web
