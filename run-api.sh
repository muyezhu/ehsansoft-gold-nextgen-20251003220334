#!/bin/bash
# Bash script to run the MelliGold NextGen API server
# This script runs the FastAPI server with proper configuration

# Set colors
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
WHITE='\033[0;37m'
NC='\033[0m' # No Color

echo -e "${CYAN}=====================================${NC}"
echo -e "${CYAN}  MelliGold NextGen API Server Runner ${NC}"
echo -e "${CYAN}=====================================${NC}"
echo ""

# Function to check if PostgreSQL is running
function test_postgresql {
    if pg_isready -h localhost -p 5432 -U postgres >/dev/null 2>&1; then
        return 0
    else
        return 1
    fi
}

# Function to check if environment variables are set
function test_env_file {
    if [ -f "$1" ]; then
        echo -e "${GREEN}Environment file found at $1${NC}"
        return 0
    else
        echo -e "${YELLOW}Environment file not found at $1${NC}"
        return 1
    fi
}

# Check if PostgreSQL is running
echo -e "${YELLOW}Checking PostgreSQL connection...${NC}"
if test_postgresql; then
    echo -e "${GREEN}PostgreSQL is running and accessible.${NC}"
else
    echo -e "${RED}PostgreSQL might not be running or credentials are incorrect.${NC}"
    echo -e "${RED}Please ensure PostgreSQL is running on localhost:5432 with correct credentials.${NC}"
    echo -e "${YELLOW}Continuing anyway, but the API might not work correctly...${NC}"
fi

# Check environment files
ROOT_ENV_PATH=".env"
API_ENV_PATH="apps/api/.env"

test_env_file "$ROOT_ENV_PATH"
test_env_file "$API_ENV_PATH"

# Ask which app to run
echo ""
echo -e "${CYAN}Which API server would you like to run?${NC}"
echo -e "${WHITE}1. Full API (app.main:app)${NC}"
echo -e "${WHITE}2. Simple API (simple_app:app)${NC}"
echo -e "${WHITE}3. Minimal API (minimal_app:app)${NC}"
read -p "Enter your choice (1-3): " choice

# Set the app and log level based on choice
APP_MODULE="app.main:app"
LOG_LEVEL="info"

case $choice in
    1)
        APP_MODULE="app.main:app"
        echo -e "${CYAN}Running full API server...${NC}"
        ;;
    2)
        APP_MODULE="simple_app:app"
        echo -e "${CYAN}Running simple API server...${NC}"
        ;;
    3)
        APP_MODULE="minimal_app:app"
        echo -e "${CYAN}Running minimal API server...${NC}"
        ;;
    *)
        echo -e "${YELLOW}Invalid choice. Running minimal API server...${NC}"
        APP_MODULE="minimal_app:app"
        ;;
esac

# Set working directory based on choice
if [ "$choice" = "1" ]; then
    WORKING_DIR="apps/api"
    if [ -d "$WORKING_DIR" ]; then
        cd "$WORKING_DIR"
        echo -e "${GREEN}Changed directory to $WORKING_DIR${NC}"
    else
        echo -e "${YELLOW}Directory $WORKING_DIR not found. Running from current directory.${NC}"
    fi
fi

# Ask for log level
echo ""
echo -e "${CYAN}Select log level:${NC}"
echo -e "${WHITE}1. debug (most verbose)${NC}"
echo -e "${WHITE}2. info (default)${NC}"
echo -e "${WHITE}3. warning (less verbose)${NC}"
echo -e "${WHITE}4. error (least verbose)${NC}"
read -p "Enter your choice (1-4): " log_choice

case $log_choice in
    1) LOG_LEVEL="debug" ;;
    2) LOG_LEVEL="info" ;;
    3) LOG_LEVEL="warning" ;;
    4) LOG_LEVEL="error" ;;
    *) LOG_LEVEL="info" ;;
esac

# Ask for host and port
read -p "Enter host (default: 127.0.0.1): " HOST_NAME
HOST_NAME=${HOST_NAME:-127.0.0.1}

read -p "Enter port (default: 8000): " PORT
PORT=${PORT:-8000}

# Ask if user wants to run with reload
read -p "Run with reload? (y/n) (default: n): " USE_RELOAD
RELOAD_FLAG=""
if [[ $USE_RELOAD == "y" || $USE_RELOAD == "Y" ]]; then
    RELOAD_FLAG="--reload"
    echo -e "${YELLOW}Using reload mode (server will restart on file changes)${NC}"
fi

# Run the server
echo ""
echo -e "${GREEN}Starting API server at http://${HOST_NAME}:${PORT}${NC}"
echo -e "Press Ctrl+C to stop the server"
echo ""

# Run the command
COMMAND="python -m uvicorn $APP_MODULE --host $HOST_NAME --port $PORT --log-level $LOG_LEVEL $RELOAD_FLAG"
echo -e "${YELLOW}Running command: $COMMAND${NC}"
$COMMAND 