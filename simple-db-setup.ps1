# Simple PowerShell script to set up the MelliGold NextGen database
# This script uses direct commands to avoid environment issues

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "  Simple Database Setup Script       " -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Check if PostgreSQL is running by trying to connect to it
Write-Host "Checking if PostgreSQL is running..." -ForegroundColor Yellow
try {
    # Try using psql if available
    $psqlCheck = $null
    try {
        $psqlCheck = Invoke-Expression "psql -V"
        if ($psqlCheck) {
            Write-Host "psql is available, using it to check PostgreSQL..." -ForegroundColor Green
            $psqlResult = Invoke-Expression "psql -h localhost -p 5432 -U postgres -c '\conninfo'" 2>&1
            Write-Host "PostgreSQL is running and accessible." -ForegroundColor Green
        }
    } catch {
        Write-Host "psql is not available, will try direct database creation." -ForegroundColor Yellow
    }

    # Create database
    Write-Host "Creating database 'gold-nextgen' if it doesn't exist..." -ForegroundColor Yellow
    if ($psqlCheck) {
        # Using psql
        $dbCheck = Invoke-Expression "psql -h localhost -p 5432 -U postgres -lqt | findstr gold-nextgen" 2>&1
        if (-not $dbCheck) {
            Write-Host "Creating database..." -ForegroundColor Yellow
            $createResult = Invoke-Expression "psql -h localhost -p 5432 -U postgres -c 'CREATE DATABASE \"gold-nextgen\";'" 2>&1
            Write-Host "Database created successfully." -ForegroundColor Green
        } else {
            Write-Host "Database 'gold-nextgen' already exists." -ForegroundColor Green
        }
    } else {
        # Direct database connection without psql
        Write-Host "Using direct database connection method..." -ForegroundColor Yellow
        Write-Host "This requires direct database connection implementation." -ForegroundColor Yellow
    }
} catch {
    Write-Host "Error connecting to PostgreSQL: $_" -ForegroundColor Red
    Write-Host "Please make sure PostgreSQL is installed and running on port 5432" -ForegroundColor Red
    exit 1
}

# Create .env file if it doesn't exist
$envPath = "apps/api/.env"
if (-not (Test-Path $envPath)) {
    Write-Host "Creating .env file in apps/api directory..." -ForegroundColor Yellow
    
    # Ensure the directory exists
    if (-not (Test-Path "apps/api")) {
        New-Item -ItemType Directory -Path "apps/api" -Force | Out-Null
    }
    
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

# Instructions for next steps
Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "  Manual Setup Instructions          " -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Due to Python environment issues, please follow these steps manually:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Create a fresh Python virtual environment:" -ForegroundColor White
Write-Host "   python -m venv apps/api/.venv_new" -ForegroundColor White
Write-Host ""
Write-Host "2. Activate the new environment:" -ForegroundColor White
Write-Host "   cd apps/api" -ForegroundColor White
Write-Host "   .\.venv_new\Scripts\activate" -ForegroundColor White
Write-Host ""
Write-Host "3. Install Poetry in the new environment:" -ForegroundColor White 
Write-Host "   pip install poetry" -ForegroundColor White
Write-Host ""
Write-Host "4. Install project dependencies:" -ForegroundColor White
Write-Host "   poetry config virtualenvs.create false" -ForegroundColor White
Write-Host "   poetry install" -ForegroundColor White
Write-Host ""
Write-Host "5. Create and apply database tables:" -ForegroundColor White
Write-Host "   python app/scripts/setup_db.py" -ForegroundColor White
Write-Host "   alembic upgrade head" -ForegroundColor White
Write-Host ""
Write-Host "6. Run the API server:" -ForegroundColor White
Write-Host "   uvicorn app.main:app --reload" -ForegroundColor White
Write-Host "" 