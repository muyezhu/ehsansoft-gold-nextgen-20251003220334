#!/bin/bash
# Shell script to set up the MelliGold NextGen database
# This script automates the setup process for the PostgreSQL database

# Set colors
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Display a header
echo -e "${CYAN}====================================${NC}"
echo -e "${CYAN}  MelliGold NextGen Database Setup  ${NC}"
echo -e "${CYAN}====================================${NC}"
echo ""

# Required secrets can be supplied via environment variables. The placeholders
# below are used if the variables are not set and should be replaced with real
# values in your local environment before running this script.
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-CHANGE_ME_DB_PASSWORD}"
JWT_SECRET_KEY="${JWT_SECRET_KEY:-CHANGE_ME_JWT_SECRET}"
SECRET_KEY="${SECRET_KEY:-CHANGE_ME_SECRET_KEY}"

# Check if .env file exists in apps/api directory
ENV_PATH="apps/api/.env"
if [ ! -f "$ENV_PATH" ]; then
    echo -e "${YELLOW}Creating .env file in apps/api directory...${NC}"
    
    mkdir -p apps/api
    
    cat > "$ENV_PATH" << 'EOL'
# MelliGold NextGen API - Environment Configuration

# Environment
ENVIRONMENT=dev

# API Settings
DEBUG=true
VERSION=0.1.0
API_V1_STR=/api/v1
SECRET_KEY=${SECRET_KEY}

# Server Settings
SERVER_HOST=http://localhost:8000

# Database Settings - PostgreSQL
DATABASE_URI=postgresql+psycopg://postgres:${POSTGRES_PASSWORD}@localhost:5432/gold-nextgen
DATABASE_URL=postgresql://postgres:${POSTGRES_PASSWORD}@localhost:5432/gold-nextgen?schema=public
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
JWT_SECRET_KEY=${JWT_SECRET_KEY}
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
EOL

    echo -e "${GREEN}.env file created successfully.${NC}"
else
    echo -e "${GREEN}.env file already exists in apps/api directory.${NC}"
fi

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check if Poetry is installed
echo -e "${YELLOW}Checking if Poetry is installed...${NC}"
if ! command_exists poetry; then
    echo -e "${RED}Poetry is not installed. Please install Poetry first:${NC}"
    echo -e "${RED}Visit: https://python-poetry.org/docs/#installation${NC}"
    echo -e "${RED}For Unix/macOS, you can use:${NC}"
    echo -e "${RED}curl -sSL https://install.python-poetry.org | python3 -${NC}"
    exit 1
else
    echo -e "${GREEN}Poetry is installed.${NC}"
fi

# Navigate to the API directory and install dependencies
echo -e "${YELLOW}Installing Python dependencies...${NC}"
cd apps/api || { echo -e "${RED}Could not navigate to apps/api directory${NC}"; exit 1; }
poetry install
echo -e "${GREEN}Dependencies installed successfully.${NC}"

# Create database if it doesn't exist
echo -e "${YELLOW}Checking PostgreSQL connection and creating database if needed...${NC}"

# Create a temporary Python script to check and create the database
cat > create_db.py << 'EOL'
import psycopg

try:
    # Connect to the default postgres database
    import os
    password = os.getenv("POSTGRES_PASSWORD", "CHANGE_ME_DB_PASSWORD")
    conn = psycopg.connect(f"host=localhost port=5432 user=postgres password={password} dbname=postgres")
    conn.autocommit = True
    cursor = conn.cursor()
    
    # Check if our database exists
    cursor.execute("SELECT 1 FROM pg_database WHERE datname = 'gold-nextgen'")
    if cursor.fetchone() is None:
        # Create the database
        cursor.execute('CREATE DATABASE "gold-nextgen"')
        print("Database 'gold-nextgen' created successfully")
    else:
        print("Database 'gold-nextgen' already exists")
        
    # Close the connection
    cursor.close()
    conn.close()
except Exception as e:
    print(f"Error: {e}")
    exit(1)
EOL

# Run the Python script
if ! poetry run python create_db.py; then
    echo -e "${RED}Failed to connect to PostgreSQL. Make sure PostgreSQL is running and accessible.${NC}"
    rm create_db.py
    exit 1
fi

rm create_db.py
echo -e "${GREEN}PostgreSQL database check completed.${NC}"

# Check for TimescaleDB extension
echo -e "${YELLOW}Checking for TimescaleDB extension...${NC}"

# Create a temporary Python script to check for TimescaleDB
cat > check_timescaledb.py << 'EOL'
import psycopg

try:
    # Connect to our database
    import os
    password = os.getenv("POSTGRES_PASSWORD", "CHANGE_ME_DB_PASSWORD")
    conn = psycopg.connect(f"host=localhost port=5432 user=postgres password={password} dbname=gold-nextgen")
    conn.autocommit = True
    cursor = conn.cursor()
    
    # Try to create the extension
    try:
        cursor.execute("CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;")
        print("TimescaleDB extension enabled successfully")
    except Exception as e:
        print(f"Could not create TimescaleDB extension: {e}")
        print("Some features may not work correctly without TimescaleDB")
        
    # Close the connection
    cursor.close()
    conn.close()
except Exception as e:
    print(f"Error: {e}")
    exit(1)
EOL

# Run the Python script
poetry run python check_timescaledb.py
rm check_timescaledb.py

# Create database tables
echo -e "${YELLOW}Creating database tables...${NC}"
if ! poetry run python app/scripts/setup_db.py; then
    echo -e "${RED}Failed to create database tables.${NC}"
    echo -e "${RED}Continuing with migrations anyway...${NC}"
else
    echo -e "${GREEN}Database tables created successfully.${NC}"
fi

# Run database migrations
echo -e "${YELLOW}Running database migrations...${NC}"
if ! poetry run alembic upgrade head; then
    echo -e "${RED}Failed to run database migrations.${NC}"
    echo -e "${RED}Please check the error messages above.${NC}"
else
    echo -e "${GREEN}Database migrations completed successfully.${NC}"
fi

# Go back to the project root
cd ../..

echo ""
echo -e "${CYAN}====================================${NC}"
echo -e "${CYAN}  Database Setup Complete!          ${NC}"
echo -e "${CYAN}====================================${NC}"
echo ""
echo -e "${YELLOW}To run the API server, use:${NC}"
echo -e "${YELLOW}cd apps/api${NC}"
echo -e "${YELLOW}poetry run uvicorn app.main:app --reload${NC}"
echo ""
