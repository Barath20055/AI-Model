$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendRoot = Join-Path $projectRoot 'backend'
$frontendRoot = Join-Path $projectRoot 'frontend'
$python = Join-Path $backendRoot '.venv\Scripts\python.exe'
$apiUrl = 'http://127.0.0.1:8000'

function Test-ApiHealthy {
    try {
        $response = Invoke-RestMethod -Uri "$apiUrl/health" -TimeoutSec 2
        return $response.service -eq 'aiot-smart-industry-platform' -and $response.status -eq 'ok'
    } catch {
        return $false
    }
}

function Test-FrontendHealthy([int]$port) {
    try {
        $response = Invoke-RestMethod -Uri "http://127.0.0.1:$port/health" -TimeoutSec 2
        return $response.service -eq 'aiot-smart-industry-platform' -and $response.status -eq 'ok'
    } catch {
        return $false
    }
}

function Test-PortAvailable([int]$port) {
    $listener = $null
    try {
        $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
        $listener.Start()
        return $true
    } catch {
        return $false
    } finally {
        if ($listener) { $listener.Stop() }
    }
}

try {
    if (-not (Get-Command python.exe -ErrorAction SilentlyContinue) -and -not (Get-Command py.exe -ErrorAction SilentlyContinue) -and -not (Test-Path $python)) {
        throw 'Python 3.10 or newer is required. Install Python, then run START-APP.bat again.'
    }

    if (-not (Test-Path $python)) {
        Write-Host 'Creating the Python environment...'
        Push-Location $backendRoot
        try {
            if (Get-Command py.exe -ErrorAction SilentlyContinue) {
                & py -3 -m venv .venv
            } else {
                & python -m venv .venv
            }
            if ($LASTEXITCODE -ne 0) { throw 'Could not create the Python environment. Install Python 3.10 or newer.' }
        } finally {
            Pop-Location
        }
    }

    & $python -c 'import fastapi, uvicorn, requests, numpy, sklearn' 2>$null
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'Installing backend dependencies...'
        Push-Location $backendRoot
        try {
            & $python -m pip install -r requirements.txt
            if ($LASTEXITCODE -ne 0) { throw 'Could not install backend dependencies.' }
        } finally {
            Pop-Location
        }
    }

    if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
        throw 'Node.js 18 or newer is required. Install Node.js, then run START-APP.bat again.'
    }

    if (-not (Test-Path (Join-Path $frontendRoot 'node_modules\vite\bin\vite.js'))) {
        Write-Host 'Installing frontend dependencies...'
        Push-Location $frontendRoot
        try {
            & npm install
            if ($LASTEXITCODE -ne 0) { throw 'Could not install frontend dependencies. Install Node.js 18 or newer.' }
        } finally {
            Pop-Location
        }
    }

    if (-not (Test-ApiHealthy)) {
        if (-not (Test-PortAvailable 8000)) {
            throw 'Port 8000 is in use by another service. Close it and run START-APP.bat again.'
        }
        Write-Host 'Starting the backend API...'
        Start-Process -FilePath $python `
            -ArgumentList '-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000' `
            -WorkingDirectory $backendRoot `
            -WindowStyle Minimized
    }

    $webPort = $null
    for ($port = 5173; $port -le 5190; $port++) {
        if (Test-FrontendHealthy $port) {
            $webPort = $port
            break
        }
        if (Test-PortAvailable $port) {
            $webPort = $port
            break
        }
    }
    if (-not $webPort) {
        throw 'Ports 5173 through 5190 are all in use. Close another development server and try again.'
    }
    $dashboardUrl = "http://127.0.0.1:$webPort/"

    if (-not (Test-FrontendHealthy $webPort)) {
        Write-Host 'Starting the dashboard...'
        $env:AIOT_API_TARGET = $apiUrl
        Start-Process -FilePath 'cmd.exe' `
            -ArgumentList '/c', "npm run dev -- --host 127.0.0.1 --port $webPort --strictPort" `
            -WorkingDirectory $frontendRoot `
            -WindowStyle Minimized
        Remove-Item Env:\AIOT_API_TARGET
    }

    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if ((Test-ApiHealthy) -and (Test-FrontendHealthy $webPort)) {
            $ready = $true
            break
        }
        Start-Sleep -Seconds 1
    }
    if (-not $ready) {
        throw 'The app did not start. Check that ports 8000 and 5173 are available, then run START-APP.bat again.'
    }

    $edge = Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'Microsoft\Edge\Application\msedge.exe'
    $edge64 = Join-Path ([Environment]::GetFolderPath('ProgramFiles')) 'Microsoft\Edge\Application\msedge.exe'
    $chrome = Join-Path ([Environment]::GetFolderPath('ProgramFiles')) 'Google\Chrome\Application\chrome.exe'
    $localChrome = Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe'
    if (Test-Path $edge) {
        Start-Process -FilePath $edge -ArgumentList "--app=$dashboardUrl"
    } elseif (Test-Path $edge64) {
        Start-Process -FilePath $edge64 -ArgumentList "--app=$dashboardUrl"
    } elseif (Test-Path $chrome) {
        Start-Process -FilePath $chrome -ArgumentList "--app=$dashboardUrl"
    } elseif (Test-Path $localChrome) {
        Start-Process -FilePath $localChrome -ArgumentList "--app=$dashboardUrl"
    } else {
        Start-Process -FilePath $dashboardUrl
    }

    Write-Host ''
    Write-Host 'AIoT Smart Industry Platform is running.'
    Write-Host "Dashboard: $dashboardUrl"
    Write-Host 'API docs:  http://127.0.0.1:8000/docs'
} catch {
    Write-Host ''
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
