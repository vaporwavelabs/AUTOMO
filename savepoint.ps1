$source = "d:\AUTOMO\autonomo"
$backupDir = "d:\AUTOMO\backups"
$dateStr = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFile = "$backupDir\autonomo_backup_$dateStr.zip"

if (!(Test-Path $backupDir)) {
    New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
}

Write-Host "Creating backup..."
Compress-Archive -Path "$source\ui\src", "$source\ui\public", "$source\ui\index.html", "$source\ui\package.json", "$source\ui\vite.config.ts", "$source\backend\main.py", "$source\backend\core" -DestinationPath $backupFile -Force
Write-Host "Backup successfully created at $backupFile"
