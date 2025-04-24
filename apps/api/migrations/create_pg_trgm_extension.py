#!/usr/bin/env python3
"""
Migration to add pg_trgm extension to PostgreSQL
This enables text similarity search capabilities
"""
import os
import sys
from pathlib import Path

# Add the project directory to the sys.path
project_dir = Path(__file__).resolve().parents[2]
sys.path.append(str(project_dir))

from tortoise import Tortoise, run_async
from app.core.config import settings


async def migrate():
    """Create pg_trgm extension and add GIN indexes for full-text search."""
    print("Creating pg_trgm extension...")
    
    # Convert SQLAlchemy URL format to Tortoise format
    DB_URL = str(settings.DATABASE_URI).replace('postgresql+psycopg', 'postgres')
    
    # Connect to the database
    await Tortoise.init(
        db_url=DB_URL,
        modules={"models": ["app.users.models", "aerich.models"]},
    )
    
    # Create pg_trgm extension
    conn = Tortoise.get_connection("default")
    
    # Check if the extension already exists
    result = await conn.execute_query("SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm'")
    if not result[1]:
        print("Adding pg_trgm extension...")
        await conn.execute_query("CREATE EXTENSION IF NOT EXISTS pg_trgm")
        print("pg_trgm extension created successfully")
    else:
        print("pg_trgm extension already exists")
    
    # Create GIN index on users table for search
    print("Creating GIN indexes...")
    await conn.execute_query("""
        CREATE INDEX IF NOT EXISTS users_search_idx ON users USING GIN (
            to_tsvector('simple', first_name || ' ' || last_name || ' ' || email)
        )
    """)
    
    # Create GIN index for Page model (assuming it exists)
    try:
        await conn.execute_query("""
            CREATE INDEX IF NOT EXISTS pages_search_idx ON pages USING GIN (
                to_tsvector('simple', title || ' ' || content)
            )
        """)
        print("GIN indexes created successfully")
    except Exception as e:
        print(f"Warning: Could not create pages index: {e}")
        
    await Tortoise.close_connections()
    print("Migration completed successfully")


if __name__ == "__main__":
    run_async(migrate()) 