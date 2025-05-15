# Run the auto order worker
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootPath = Split-Path -Parent $scriptPath
Set-Location $rootPath

# Activate the virtual environment
& ".\.venv\Scripts\Activate.ps1"

# Run the worker
python -m apps.api.app.worker.auto_order_worker 