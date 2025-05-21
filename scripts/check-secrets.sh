#!/bin/bash

# Script to check for default/placeholder values in environment variables
# Exit with error if any secrets are found to be using default values
# Usage: ./check-secrets.sh [env_file]

set -e

ENV_FILE=${1:-.env}
RED="\033[0;31m"
GREEN="\033[0;32m"
YELLOW="\033[0;33m"
NC="\033[0m" # No Color

echo "🔐 Checking for default secrets in $ENV_FILE..."

# Check if env file exists
if [ ! -f "$ENV_FILE" ]; then
  echo -e "${RED}Error: $ENV_FILE file not found!${NC}"
  exit 1
fi

# List of known placeholder patterns to check for
PLACEHOLDER_PATTERNS=(
  "placeholder"
  "changeme"
  "change_me"
  "your_"
  "xxx"
  "XXXX"
  "example"
  "sample"
  "test"
  "_key_here"
  "your-"
  "default"
  "secret"
  "password"
  "INSERT_"
  "<[A-Za-z_]+>"  # Pattern like <API_KEY>
)

# Load the environment file
source "$ENV_FILE" 2>/dev/null || true

# Sensitive variable name patterns
SENSITIVE_VARS=(
  ".*_KEY"
  ".*_SECRET"
  ".*PASSWORD.*"
  ".*_TOKEN"
  ".*ENCRYPTION.*"
  ".*_SALT"
  ".*_ID"
  ".*_AUTH"
  "API_.*"
  ".*PRIVATE.*"
  ".*JWT.*"
  ".*_HASH"
)

# Check each potentially sensitive environment variable
found_default=false

# Parse the env file line by line
while IFS= read -r line || [[ -n "$line" ]]; do
  # Skip comments and empty lines
  [[ "$line" =~ ^#.*$ || -z "$line" ]] && continue
  
  # Extract variable name and value (supporting quoted values)
  if [[ "$line" =~ ^([A-Za-z0-9_]+)=(.*)$ ]]; then
    var_name="${BASH_REMATCH[1]}"
    var_value="${BASH_REMATCH[2]}"
    
    # Remove quotes from value if present
    var_value=$(echo "$var_value" | sed -E 's/^"(.*)"$/\1/; s/^'"'"'(.*)"'"'"'$/\1/')
    
    # Check if this is a sensitive variable
    is_sensitive=false
    for pattern in "${SENSITIVE_VARS[@]}"; do
      if [[ "$var_name" =~ $pattern ]]; then
        is_sensitive=true
        break
      fi
    done
    
    # Skip non-sensitive variables
    [ "$is_sensitive" = false ] && continue
    
    # Skip empty variables
    [ -z "$var_value" ] && continue
    
    # Check for placeholder patterns
    for pattern in "${PLACEHOLDER_PATTERNS[@]}"; do
      if [[ "$var_value" =~ $pattern ]]; then
        echo -e "${RED}⚠️ Default/placeholder value detected for ${YELLOW}$var_name${NC}"
        found_default=true
        break
      fi
    done
    
    # Check for short secrets (less than 8 chars)
    if [[ ${#var_value} -lt 8 && "$var_name" != *"PORT"* && "$var_name" != *"HOST"* ]]; then
      echo -e "${RED}⚠️ Suspiciously short value for ${YELLOW}$var_name${NC} (only ${#var_value} characters)"
      found_default=true
    fi
  fi
done < "$ENV_FILE"

if [ "$found_default" = true ]; then
  echo -e "${RED}❌ Default secrets were found. Please update them with real values before deploying.${NC}"
  exit 1
else
  echo -e "${GREEN}✅ No default secrets detected!${NC}"
  exit 0
fi 