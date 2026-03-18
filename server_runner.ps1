# Server Runner Script
param(
    [string]$ServerPath = "E:\Tansporte_IA\server.js",
    [int]$HealthInterval = 30,
    [int]$ReportInterval = 300,
    [int]$Port = 3002
)

$startTime = Get-Date
$restartCount = 0
$totalRequests = 0
$isRunning = $false
$nodeProcess = $null

function Write-Log {
    param([string]$Message)
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $logMessage = "[$timestamp] $Message"
    Write-Host $logMessage
    Add-Content -Path "E:\Tansporte_IA\server_runner.log" -Value $logMessage
}

function Get-ServerUptime {
    param([datetime]$StartTime)
    $span = (Get-Date) - $StartTime
    $hours = [math]::Floor($span.TotalHours)
    $minutes = $span.Minutes
    return "$hours horas, $minutes minutos"
}

function Check-Health {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:$Port/health" -TimeoutSec 5 -ErrorAction Stop
        return $response.StatusCode -eq 200
    } catch {
        return $false
    }
}

function Kill-OldProcesses {
    $processes = Get-Process -Name "node" -ErrorAction SilentlyContinue | Where-Object { 
        $_.CommandLine -like "*server.js*" 
    }
    if ($processes) {
        Write-Log "[WARNING] Matando proceso anterior en puerto $Port..."
        $processes | ForEach-Object { Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue }
        Start-Sleep -Seconds 2
    }
}

function Start-Server {
    Kill-OldProcesses
    
    Write-Log "[START] Iniciando servidor..."
    $nodeProcess = Start-Process -FilePath "node" -ArgumentList $ServerPath -PassThru -NoNewWindow -RedirectStandardOutput "E:\Tansporte_IA\server_out.log" -RedirectStandardError "E:\Tansporte_IA\server_err.log"
    
    Start-Sleep -Seconds 3
    
    if (Check-Health) {
        $script:isRunning = $true
        Write-Log "[OK] Servidor iniciado correctamente"
        return $true
    } else {
        Write-Log "[ERROR] Servidor no respondio en /health"
        return $false
    }
}

Write-Log "========================================="
Write-Log "       SERVER RUNNER INICIADO"
Write-Log "========================================="
Write-Log "Servidor: $ServerPath"
Write-Log "Puerto: $Port"
Write-Log "Health check cada: $HealthInterval seg"
Write-Log "Reporte cada: $ReportInterval seg"
Write-Log "========================================="

Start-Server

if (-not $isRunning) {
    $restartCount++
    Write-Log "[RESTART] REINICIANDO SERVIDOR... (Intento $restartCount)"
    Start-Server
}

$lastReport = Get-Date
$lastHealthCheck = Get-Date

while ($true) {
    $now = Get-Date
    
    if ($nodeProcess -and $nodeProcess.HasExited) {
        $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
        Write-Log "[$timestamp] [RESTART] REINICIANDO SERVIDOR... (Proceso murio - Codigo: $($nodeProcess.ExitCode))"
        $restartCount++
        Start-Server
    }
    
    if (($now - $lastHealthCheck).TotalSeconds -ge $HealthInterval) {
        if (-not (Check-Health)) {
            Write-Log "[WARNING] Health check fallo - Reiniciando..."
            $restartCount++
            Start-Server
        } else {
            Write-Log "[OK] Health check OK"
        }
        $lastHealthCheck = $now
    }
    
    if (($now - $lastReport).TotalSeconds -ge $ReportInterval) {
        $uptime = Get-ServerUptime -StartTime $startTime
        Write-Log "========================================="
        Write-Log "[REPORT] Server OK - Uptime: $uptime - Reinicios: $restartCount"
        Write-Log "========================================="
        $lastReport = $now
    }
    
    Start-Sleep -Seconds 5
}
