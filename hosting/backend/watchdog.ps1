# Simple PowerShell watchdog to keep backend running
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File .\backend\watchdog.ps1
$python = "C:\Users\willi\AppData\Local\Programs\Python\Python314\python.exe"
$scriptPath = Join-Path $PSScriptRoot "main.py"
while ($true) {
    Write-Host "Starting backend: $python $scriptPath"
    $proc = Start-Process -FilePath $python -ArgumentList $scriptPath -PassThru
    $proc.WaitForExit()
    $exit = $proc.ExitCode
    Write-Host "Backend exited with code $exit - restarting in 2 seconds..."
    Start-Sleep -Seconds 2
}
