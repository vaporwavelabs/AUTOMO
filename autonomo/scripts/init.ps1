param (
    [switch]$VerboseOutput
)

$ErrorActionPreference = "Stop"

function Write-Log {
    param([string]$Message, [string]$Level="INFO")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $logMsg = "[$timestamp] [$Level] $Message"
    Write-Host $logMsg
    if ($Level -eq "ERROR") {
        Write-Host "Please resolve the above error before starting Autonomo." -ForegroundColor Red
        exit 1
    }
}

Write-Log "Initializing Autonomo Pre-Flight Checks..." "INFO"

# 1. Check if Ollama is running
try {
    Write-Log "Checking local Ollama Server (localhost:11434)..." "INFO"
    $response = Invoke-WebRequest -Uri "http://localhost:11434" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Log "Ollama server is active." "INFO"
    } else {
        throw "Unexpected status code: $($response.StatusCode)"
    }
} catch {
    Write-Log "Ollama server is not reachable. Attempting to start it..." "INFO"
    try {
        Start-Process -FilePath "ollama" -ArgumentList "serve" -WindowStyle Hidden
        Start-Sleep -Seconds 5
        $response = Invoke-WebRequest -Uri "http://localhost:11434" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-Log "Successfully started Ollama server." "INFO"
        } else {
            throw "Ollama start verification failed."
        }
    } catch {
        Write-Log "Failed to start Ollama server. Ensure it is installed and try again." "ERROR"
    }
}

# 2. Check Vault Directory
$vaultPath = Join-Path $PSScriptRoot "..\vault"
if (-Not (Test-Path $vaultPath)) {
    Write-Log "Vault directory not found. Creating..." "INFO"
    New-Item -ItemType Directory -Path $vaultPath | Out-Null
}
Write-Log "Vault directory verified at: $vaultPath" "INFO"

# 3. Check for Python and Node
try {
    $pythonVer = python --version 2>&1
    Write-Log "Python is installed: $pythonVer" "INFO"
} catch {
    Write-Log "Python is not installed or not in PATH." "ERROR"
}

try {
    $nodeVer = node --version 2>&1
    Write-Log "Node.js is installed: $nodeVer" "INFO"
} catch {
    Write-Log "Node.js is not installed or not in PATH." "ERROR"
}

# 4. Check Dataverse Directory
$dataversePath = "D:\DATA_VERSE"
if (-Not (Test-Path $dataversePath)) {
    Write-Log "Dataverse directory not found. Creating at $dataversePath..." "INFO"
    New-Item -ItemType Directory -Path $dataversePath | Out-Null
}
Write-Log "Dataverse directory verified at: $dataversePath" "INFO"

Write-Log "All Pre-Flight checks passed successfully." "INFO"
exit 0
