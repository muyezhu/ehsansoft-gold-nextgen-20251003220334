#!/bin/bash

# Create directories for auth states if they don't exist
mkdir -p playwright/.auth

# Run the auth setup tests first
echo "Setting up authentication states..."
npx playwright test test-helpers/auth.setup.ts

# Check if auth files were created successfully
if [ -f "playwright/.auth/user.json" ] && [ -f "playwright/.auth/admin.json" ]; then
  echo "Authentication states created successfully."
else
  echo "Failed to create authentication states. Check test-helpers/auth.setup.ts."
  exit 1
fi

# Run the actual tests
echo "Running E2E tests..."
npx playwright test e2e/

# Show the report
echo "Tests completed. Opening report..."
npx playwright show-report 