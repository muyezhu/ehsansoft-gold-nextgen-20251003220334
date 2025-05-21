# PowerShell script to set up the MelliGold NextGen database
# This script automates the setup process for the PostgreSQL database

# Display a header
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "  MelliGold NextGen Database Setup  " -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env file exists in apps/api directory
$envPath = "apps/api/.env"
if (-not (Test-Path $envPath)) {
    Write-Host "Creating .env file in apps/api directory..." -ForegroundColor Yellow
    
    $envContent = @'
# MelliGold NextGen API - Environment Configuration

# Environment
ENVIRONMENT=dev

# API Settings
DEBUG=true
VERSION=0.1.0
API_V1_STR=/api/v1
SECRET_KEY=qwtqwubYA0pN1GMmKsFKHMw_WCbboJvdTAgM9Fq-UyM

# Server Settings
SERVER_HOST=http://localhost:8000

# Database Settings - PostgreSQL
DATABASE_URI=postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen
DATABASE_URL=postgresql://postgres:102030@localhost:5432/gold-nextgen?schema=public
DB_POOL_SIZE=5
DB_MAX_OVERFLOW=10
DB_ECHO=false

# Redis Settings
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
REDIS_PASSWORD=
REDIS_URL=redis://localhost
REDIS_MAX_CONNECTIONS=10

# JWT Configuration
JWT_SECRET_KEY=09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7

# CORS Settings
BACKEND_CORS_ORIGINS=["http://localhost:3000"]
ALLOW_CREDENTIALS=true
ALLOW_METHODS=["*"]
ALLOW_HEADERS=["*"]

# Feature Flags
FEATURE_FLAG_API_V2=true
FEATURE_FLAG_ENHANCED_KYC=false
FEATURE_FLAG_NEW_TRADING_ENGINE=false
FEATURE_FLAG_WEBSOCKET_OPTIMIZATION=false
FEATURE_FLAG_ADVANCED_RISK_RULES=false

# Pagination
PAGINATION_PER_PAGE=20
'@

    Set-Content -Path $envPath -Value $envContent
    Write-Host ".env file created successfully." -ForegroundColor Green
}
else {
    Write-Host ".env file already exists in apps/api directory." -ForegroundColor Green
}

# Function to check if Poetry is installed
function Test-PoetryInstalled {
    try {
        $poetryVersion = Invoke-Expression "poetry --version"
        return $true
    }
    catch {
        return $false
    }
}

# Check if Poetry is installed
Write-Host "Checking if Poetry is installed..." -ForegroundColor Yellow
if (-not (Test-PoetryInstalled)) {
    Write-Host "Poetry is not installed. Please install Poetry first:" -ForegroundColor Red
    Write-Host "Visit: https://python-poetry.org/docs/#installation" -ForegroundColor Red
    Write-Host "For Windows, you can use:" -ForegroundColor Red
    Write-Host "(Invoke-WebRequest -Uri https://install.python-poetry.org -UseBasicParsing).Content | python -" -ForegroundColor Red
    exit 1
}
else {
    Write-Host "Poetry is installed." -ForegroundColor Green
}

# Navigate to the API directory and install dependencies
Write-Host "Installing Python dependencies..." -ForegroundColor Yellow
Set-Location -Path "apps/api"
Invoke-Expression "poetry install"
Write-Host "Dependencies installed successfully." -ForegroundColor Green

# Create database if it doesn't exist
Write-Host "Checking PostgreSQL connection and creating database if needed..." -ForegroundColor Yellow
try {
    # Try to connect to the database
    $testConnection = Invoke-Expression "poetry run python -c 'import psycopg; conn = psycopg.connect(\"host=localhost port=5432 user=postgres password=102030 dbname=postgres\"); conn.close()'"
    
    # Create the database if it doesn't exist
    $createDB = @'
import psycopg

try:
    # Connect to the default postgres database
    conn = psycopg.connect("host=localhost port=5432 user=postgres password=102030 dbname=postgres")
    conn.autocommit = True
    cursor = conn.cursor()
    
    # Check if our database exists
    cursor.execute("SELECT 1 FROM pg_database WHERE datname = 'gold-nextgen'")
    if cursor.fetchone() is None:
        # Create the database
        cursor.execute("CREATE DATABASE \"gold-nextgen\"")
        print("Database 'gold-nextgen' created successfully")
    else:
        print("Database 'gold-nextgen' already exists")
        
    # Close the connection
    cursor.close()
    conn.close()
except Exception as e:
    print(f"Error: {e}")
    exit(1)
'@

    $createDBPath = "create_db.py"
    Set-Content -Path $createDBPath -Value $createDB
    Invoke-Expression "poetry run python create_db.py"
    Remove-Item -Path $createDBPath
    
    Write-Host "PostgreSQL database check completed." -ForegroundColor Green
}
catch {
    Write-Host "Failed to connect to PostgreSQL. Make sure PostgreSQL is running and accessible." -ForegroundColor Red
    Write-Host "Error: $_" -ForegroundColor Red
    exit 1
}

# Create database tables
Write-Host "Creating database tables..." -ForegroundColor Yellow
try {
    Invoke-Expression "poetry run python app/scripts/setup_db.py"
    Write-Host "Database tables created successfully." -ForegroundColor Green
}
catch {
    Write-Host "Failed to create database tables." -ForegroundColor Red
    Write-Host "Error: $_" -ForegroundColor Red
}

# Run database migrations
Write-Host "Running database migrations..." -ForegroundColor Yellow
try {
    Invoke-Expression "poetry run alembic upgrade head"
    Write-Host "Database migrations completed successfully." -ForegroundColor Green
}
catch {
    Write-Host "Failed to run database migrations." -ForegroundColor Red
    Write-Host "Error: $_" -ForegroundColor Red
}

# Go back to the project root
Set-Location -Path "../.."

Write-Host ""
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "  Database Setup Complete!          " -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "To run the API server, use:" -ForegroundColor Yellow
Write-Host "cd apps/api" -ForegroundColor Yellow
Write-Host "poetry run uvicorn app.main:app --reload" -ForegroundColor Yellow
Write-Host "" 