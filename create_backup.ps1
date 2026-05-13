$saveDir = "d:\"
$savePrefix = "AUTOMO_SavePoint_"
$saveExtension = ".zip"

# Find the next available number
$count = 1
while (Test-Path "$saveDir$savePrefix$count$saveExtension") {
    $count++
}

$backupName = "$saveDir$savePrefix$count$saveExtension"
Add-Type -AssemblyName System.IO.Compression.FileSystem

$tempDir = "d:\temp_backup_$count"
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

Copy-Item -Path "d:\AUTOMO\*" -Destination $tempDir -Recurse -Exclude "node_modules", ".venv", "*.zip", "vault", "temp_backup*" -Force

[System.IO.Compression.ZipFile]::CreateFromDirectory($tempDir, $backupName)

Remove-Item -Path $tempDir -Recurse -Force
Write-Host "Backup created at $backupName"
