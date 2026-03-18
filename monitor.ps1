$ErrorActionPreference = "SilentlyContinue"

while($true) {
    $log = Get-Content "E:\Tansporte_IA\server.log" -Raw
    $timestamp = Get-Date -Format "HH:mm:ss"
    
    if ($log -match "ECONNREFUSED|SyntaxError|Cannot read property|EADDRINUSE") {
        Write-Host "ERROR DETECTADO: $log"
        exit 1
    } else {
        Write-Host "[$timestamp] OK - Sin errores"
    }
    Start-Sleep 5
}