# PowerShell script to run the MelliGold NextGen API server
# This script runs the FastAPI server with proper configuration

Write-Host "======================================" -ForegroundColor Cyan
Write-Host "  MelliGold NextGen API Server Runner  " -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Function to check if PostgreSQL is running
function Test-PostgreSQL {
    try {
        $conn = New-Object System.Data.Odbc.OdbcConnection
        $conn.ConnectionString = "Driver={PostgreSQL ODBC Driver(UNICODE)};Server=localhost;Port=5432;Database=postgres;Uid=postgres;Pwd=102030;"
        $conn.Open()
        $conn.Close()
        return $true
    }
    catch {
        return $false
    }
}

# Function to check if environment variables are set
function Test-EnvFile {
    param (
        [string]$envPath
    )
    
    if (Test-Path $envPath) {
        Write-Host "Environment file found at $envPath" -ForegroundColor Green
        return $true
    }
    else {
        Write-Host "Environment file not found at $envPath" -ForegroundColor Yellow
        return $false
    }
}

# Check if PostgreSQL is running
Write-Host "Checking PostgreSQL connection..." -ForegroundColor Yellow
if (Test-PostgreSQL) {
    Write-Host "PostgreSQL is running and accessible." -ForegroundColor Green
}
else {
    Write-Host "PostgreSQL might not be running or credentials are incorrect." -ForegroundColor Red
    Write-Host "Please ensure PostgreSQL is running on localhost:5432 with correct credentials." -ForegroundColor Red
    Write-Host "Continuing anyway, but the API might not work correctly..." -ForegroundColor Yellow
}

# Check environment files
$rootEnvPath = ".env"
$apiEnvPath = "apps/api/.env"

Test-EnvFile -envPath $rootEnvPath
Test-EnvFile -envPath $apiEnvPath

# Fix the environment file in apps/api directory to remove schema parameter
Write-Host "Updating environment variables..." -ForegroundColor Yellow
$envContent = "ENVIRONMENT=dev`nDEBUG=true`nVERSION=0.1.0`nAPI_V1_STR=/api/v1`nSECRET_KEY=qwtqwubYA0pN1GMmKsFKHMw_WCbboJvdTAgM9Fq-UyM`nSERVER_HOST=http://localhost:8000`nDATABASE_URI=postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen`nDATABASE_URL=postgresql://postgres:102030@localhost:5432/gold-nextgen`nDB_POOL_SIZE=5`nDB_MAX_OVERFLOW=10`nDB_ECHO=false"
Set-Content -Path apps/api/.env -Value $envContent -Encoding utf8
Write-Host "Environment variables updated." -ForegroundColor Green

# Ask which app to run
Write-Host ""
Write-Host "Which API server would you like to run?" -ForegroundColor Cyan
Write-Host "1. Full API (app.main:app)" -ForegroundColor White
Write-Host "2. Simple API (simple_app:app)" -ForegroundColor White
Write-Host "3. Minimal API (minimal_app:app)" -ForegroundColor White
$choice = Read-Host "Enter your choice (1-3)"

# Set the app and log level based on choice
$appModule = "app.main:app"
$logLevel = "info"
$workingDir = ""

switch ($choice) {
    "1" { 
        $appModule = "app.main:app"
        $workingDir = "apps/api"
        Write-Host "Running full API server..." -ForegroundColor Cyan
    }
    "2" { 
        $appModule = "simple_app:app"
        $workingDir = "."
        Write-Host "Running simple API server..." -ForegroundColor Cyan
    }
    "3" { 
        $appModule = "minimal_app:app"
        $workingDir = "."
        Write-Host "Running minimal API server..." -ForegroundColor Cyan
    }
    default { 
        Write-Host "Invalid choice. Running minimal API server..." -ForegroundColor Yellow
        $appModule = "minimal_app:app"
        $workingDir = "."
    }
}

# Set working directory based on choice
if ($workingDir -ne "") {
    if (Test-Path $workingDir) {
        Set-Location $workingDir
        Write-Host "Changed directory to $workingDir" -ForegroundColor Green
    }
    else {
        Write-Host "Directory $workingDir not found. Running from current directory." -ForegroundColor Yellow
    }
}

# Ask for log level
Write-Host ""
Write-Host "Select log level:" -ForegroundColor Cyan
Write-Host "1. debug (most verbose)" -ForegroundColor White
Write-Host "2. info (default)" -ForegroundColor White
Write-Host "3. warning (less verbose)" -ForegroundColor White
Write-Host "4. error (least verbose)" -ForegroundColor White
$logChoice = Read-Host "Enter your choice (1-4)"

switch ($logChoice) {
    "1" { $logLevel = "debug" }
    "2" { $logLevel = "info" }
    "3" { $logLevel = "warning" }
    "4" { $logLevel = "error" }
    default { $logLevel = "info" }
}

# Ask for host and port
$hostName = Read-Host "Enter host (default: 127.0.0.1)"
if ([string]::IsNullOrWhiteSpace($hostName)) {
    $hostName = "127.0.0.1"
}

$port = Read-Host "Enter port (default: 8000)"
if ([string]::IsNullOrWhiteSpace($port)) {
    $port = "8000"
}

# Ask if user wants to run with reload
$useReload = Read-Host "Run with reload? (y/n) (default: n)"
$reloadFlag = ""
if ($useReload -eq "y" -or $useReload -eq "Y") {
    $reloadFlag = "--reload"
    Write-Host "Using reload mode (server will restart on file changes)" -ForegroundColor Yellow
}

# Run the server
Write-Host ""
Write-Host "Starting API server at http://${hostName}:${port}" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop the server"
Write-Host ""

# Use Start-Process to run in a new window to avoid auto-shutdown
$command = "python -m uvicorn $appModule --host $hostName --port $port --log-level $logLevel $reloadFlag"
Write-Host "Running command: $command" -ForegroundColor Yellow

if ($choice -eq "3") {
    # For minimal app, run it directly
    Write-Host "Running minimal app directly for better stability" -ForegroundColor Cyan
    python ./minimal_app.py
}
else {
    # Use Start-Process to open in a new window
    try {
        $pythonPath = (Get-Command python).Source
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $pythonPath
        $psi.Arguments = "-m uvicorn $appModule --host $hostName --port $port --log-level $logLevel $reloadFlag"
        $psi.UseShellExecute = $false
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $psi.WorkingDirectory = (Get-Location).Path
        
        $process = New-Object System.Diagnostics.Process
        $process.StartInfo = $psi
        $process.Start() | Out-Null
        
        Write-Host "Server started in background with process ID: $($process.Id)" -ForegroundColor Green
        
        # Output the server logs in real-time
        while (!$process.HasExited) {
            if (!$process.StandardOutput.EndOfStream) {
                $line = $process.StandardOutput.ReadLine()
                Write-Host $line
            }
            if (!$process.StandardError.EndOfStream) {
                $line = $process.StandardError.ReadLine()
                Write-Host $line -ForegroundColor Red
            }
            Start-Sleep -Milliseconds 100
        }
    }
    catch {
        Write-Host "Error starting server: $_" -ForegroundColor Red
        Write-Host "Falling back to direct Invoke-Expression" -ForegroundColor Yellow
        Invoke-Expression $command
    }
} 