# Run the withdrawal worker
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootPath = Split-Path -Parent $scriptPath
Set-Location $rootPath

# Activate the virtual environment
& ".\.venv\Scripts\Activate.ps1"

# Run the worker
python -m apps.api.app.worker.withdrawal_consumer 