#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color
BOLD='\033[1m'

# Check if .env file exists
if [ ! -f .env ]; then
  echo -e "${YELLOW}No .env file found${NC}"
  
  read -p "Would you like to create a default .env file? (y/n): " CREATE_ENV
  
  if [[ $CREATE_ENV == "y" || $CREATE_ENV == "Y" ]]; then
    cat > .env << EOF
# Database
DATABASE_URL=postgresql://postgres:102030@localhost:5432/gold-nextgen?schema=public

# Environment
ENVIRONMENT=dev

# Add other environment variables as needed
EOF
    echo -e "${GREEN}Created .env file with default settings${NC}"
  else
    echo -e "${RED}Please create a .env file with DATABASE_URL before running this script${NC}"
    exit 1
  fi
fi

echo -e "${BOLD}MelliGold NextGen Database Setup${NC}"
echo "=================================="

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo -e "${YELLOW}Installing dependencies...${NC}"
  npm install
fi

# Check PostgreSQL connection
echo -e "${YELLOW}Checking PostgreSQL connection...${NC}"
npx prisma db pull --force 2>/dev/null

if [ $? -ne 0 ]; then
  echo -e "${RED}Failed to connect to PostgreSQL${NC}"
  echo "Please make sure PostgreSQL is running and the DATABASE_URL in .env is correct"
  
  read -p "Would you like to create the database? (y/n): " CREATE_DB
  
  if [[ $CREATE_DB == "y" || $CREATE_DB == "Y" ]]; then
    # Extract database name from DATABASE_URL
    DB_NAME=$(grep DATABASE_URL .env | sed -E 's/.*\/([^?]+)\?.*/\1/')
    
    if [ -z "$DB_NAME" ]; then
      echo -e "${RED}Could not determine database name from DATABASE_URL${NC}"
      exit 1
    fi
    
    echo -e "${YELLOW}Creating database: $DB_NAME${NC}"
    psql -c "CREATE DATABASE \"$DB_NAME\";" postgres
    
    if [ $? -ne 0 ]; then
      echo -e "${RED}Failed to create database${NC}"
      exit 1
    fi
    
    echo -e "${GREEN}Database created successfully${NC}"
  else
    exit 1
  fi
fi

# Generate Prisma client
echo -e "${YELLOW}Generating Prisma client...${NC}"
npx prisma generate

if [ $? -ne 0 ]; then
  echo -e "${RED}Failed to generate Prisma client${NC}"
  exit 1
fi

# Run migrations
echo -e "${YELLOW}Running database migrations...${NC}"
npx prisma migrate dev --name initial

if [ $? -ne 0 ]; then
  echo -e "${RED}Failed to run migrations${NC}"
  exit 1
fi

# Seed the database
echo -e "${YELLOW}Seeding the database...${NC}"
npx prisma db seed

if [ $? -ne 0 ]; then
  echo -e "${RED}Failed to seed the database${NC}"
  exit 1
fi

echo -e "${GREEN}Database setup complete!${NC}"
echo ""
echo -e "You can now:"
echo -e "- Run ${BOLD}npx prisma studio${NC} to explore your database"
echo -e "- Run ${BOLD}npm run dev${NC} to start the development server" 