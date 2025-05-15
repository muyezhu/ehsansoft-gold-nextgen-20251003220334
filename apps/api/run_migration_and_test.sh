#!/bin/bash

# Run migration and test script for wallet user_id conversion

set -e  # Exit on any error

echo "Starting wallet.user_id conversion process..."

# Activate virtual environment if it exists
if [ -d ".venv" ]; then
    echo "Activating virtual environment..."
    source .venv/bin/activate
fi

# Run migration
echo "Running database migration..."
cd apps/api
python -m alembic upgrade head

# Run test script to verify changes
echo "Running verification tests..."
python test_wallet_id_migration.py

if [ $? -eq 0 ]; then
    echo "✅ Migration and verification completed successfully!"
    
    # Update the todo-tasks.md file to mark the task as complete
    echo "Updating todo-tasks.md..."
    cd ../..
    sed -i 's/| "Unify data types: change Wallet.user_id to Integer (matching users.id) instead of String." |/| ✅ "Unify data types: change Wallet.user_id to Integer (matching users.id) instead of String." |/g' todo-tasks.md
    
    echo "Task marked as complete in todo-tasks.md"
else
    echo "❌ Verification failed. Please check the logs for errors."
    exit 1
fi 