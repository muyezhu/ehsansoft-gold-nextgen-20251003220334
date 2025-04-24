#!/usr/bin/env python3
"""
Migration to add pg_trgm extension to PostgreSQL
This enables text similarity search capabilities
"""
import os
import sys
import asyncio
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.sql import text

# Add the project directory to the sys.path
project_dir = Path(__file__).resolve().parents[2]
sys.path.append(str(project_dir))

from app.core.config import settings


async def migrate():
    """Create pg_trgm extension and add GIN indexes for full-text search."""
    print("Creating pg_trgm extension...")
    
    # Create async database engine
    engine = create_async_engine(settings.DATABASE_URI)
    
    async with engine.begin() as conn:
        # Check if the extension already exists
        result = await conn.execute(text("SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm'"))
        if result.rowcount == 0:
            print("Adding pg_trgm extension...")
            await conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm"))
            print("pg_trgm extension created successfully")
        else:
            print("pg_trgm extension already exists")
        
        # Create GIN index on users table for search
        print("Creating GIN indexes...")
        await conn.execute(text("""
            CREATE INDEX IF NOT EXISTS users_search_idx ON users USING GIN (
                to_tsvector('simple', first_name || ' ' || last_name || ' ' || email)
            )
        """))
        
        # Create GIN index for Page model
        try:
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS pages_search_idx ON pages USING GIN (
                    to_tsvector('simple', title || ' ' || content)
                )
            """))
            
            # Create GIN index with pg_trgm for fuzzy search
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS pages_slug_trgm_idx ON pages USING GIN (
                    slug gin_trgm_ops
                )
            """))
            
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS pages_title_trgm_idx ON pages USING GIN (
                    title gin_trgm_ops
                )
            """))
            
            await conn.execute(text("""
                CREATE INDEX IF NOT EXISTS pages_content_trgm_idx ON pages USING GIN (
                    content gin_trgm_ops
                )
            """))
            
            print("GIN indexes created successfully")
        except Exception as e:
            print(f"Warning: Could not create pages indexes: {e}")
    
    await engine.dispose()
    print("Migration completed successfully")


if __name__ == "__main__":
    asyncio.run(migrate()) 