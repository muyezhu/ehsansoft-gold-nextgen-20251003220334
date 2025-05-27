# MelliGold NextGen Database Setup Script for Windows
# This script helps set up the database for the MelliGold NextGen project

# Colors for output
function Write-ColorOutput($ForegroundColor) {
    $fc = $host.UI.RawUI.ForegroundColor
    $host.UI.RawUI.ForegroundColor = $ForegroundColor
    if ($args) {
        Write-Output $args
    }
    else {
        $input | Write-Output
    }
    $host.UI.RawUI.ForegroundColor = $fc
}

# Check if .env file exists
if (-not (Test-Path -Path ".env")) {
    Write-ColorOutput Yellow "No .env file found"
    
    $createEnv = Read-Host "Would you like to create a default .env file? (y/n)"
    
    if ($createEnv -eq "y" -or $createEnv -eq "Y") {
        $envContent = @"
# Database
DATABASE_URL=postgresql://postgres:102030@localhost:5432/gold-nextgen?schema=public

# Environment
ENVIRONMENT=dev

# Add other environment variables as needed
"@
        
        Set-Content -Path ".env" -Value $envContent
        Write-ColorOutput Green "Created .env file with default settings"
    } else {
        Write-ColorOutput Red "Please create a .env file with DATABASE_URL before running this script"
        exit 1
    }
}

Write-Host "MelliGold NextGen Database Setup" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan

# Install dependencies if needed
if (-not (Test-Path -Path "node_modules")) {
    Write-ColorOutput Yellow "Installing dependencies..."
    npm install
}

# Check PostgreSQL connection
Write-ColorOutput Yellow "Checking PostgreSQL connection..."
npx prisma db pull --force *> $null

if ($LASTEXITCODE -ne 0) {
    Write-ColorOutput Red "Failed to connect to PostgreSQL"
    Write-Host "Please make sure PostgreSQL is running and the DATABASE_URL in .env is correct"
    
    $createDb = Read-Host "Would you like to create the database? (y/n)"
    
    if ($createDb -eq "y" -or $createDb -eq "Y") {
        # Extract database name from DATABASE_URL
        $databaseUrl = (Get-Content -Path ".env" | Select-String -Pattern "DATABASE_URL=").ToString()
        $dbName = [regex]::Match($databaseUrl, '\/([^?]+)\?').Groups[1].Value
        
        if ([string]::IsNullOrEmpty($dbName)) {
            Write-ColorOutput Red "Could not determine database name from DATABASE_URL"
            exit 1
        }
        
        Write-ColorOutput Yellow "Creating database: $dbName"
        
        # Using psql command to create database
        try {
            psql -c "CREATE DATABASE `"$dbName`";" postgres
            
            if ($LASTEXITCODE -ne 0) {
                throw "Failed to create database using psql"
            }
            
            Write-ColorOutput Green "Database created successfully"
        } catch {
            Write-ColorOutput Red "Failed to create database: $_"
            Write-Host "You may need to create the database manually in PostgreSQL"
            exit 1
        }
    } else {
        exit 1
    }
}

# Generate Prisma client
Write-ColorOutput Yellow "Generating Prisma client..."
npx prisma generate

if ($LASTEXITCODE -ne 0) {
    Write-ColorOutput Red "Failed to generate Prisma client"
    exit 1
}

# Run migrations
Write-ColorOutput Yellow "Running database migrations..."
npx prisma migrate dev --name initial

if ($LASTEXITCODE -ne 0) {
    Write-ColorOutput Red "Failed to run migrations"
    exit 1
}

# Seed the database
Write-ColorOutput Yellow "Seeding the database..."
npx prisma db seed

if ($LASTEXITCODE -ne 0) {
    Write-ColorOutput Red "Failed to seed the database"
    exit 1
}

Write-ColorOutput Green "Database setup complete!"
Write-Host ""
Write-Host "You can now:"
Write-Host "- Run npx prisma studio to explore your database" -ForegroundColor Cyan
Write-Host "- Run npm run dev to start the development server" -ForegroundColor Cyan 