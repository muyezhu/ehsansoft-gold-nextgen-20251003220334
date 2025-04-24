#!/usr/bin/env python3
"""
Script to list pages stored in the database.
Use this to verify that pages were properly imported.

Usage: python -m app.scripts.list_pages
"""
import sys
import asyncio
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.future import select
from sqlalchemy.orm import sessionmaker

# Add the project directory to the sys.path
project_dir = Path(__file__).resolve().parents[3]
sys.path.append(str(project_dir))

from app.models.page import Page, OriginalPage

async def list_pages():
    """List pages from the database."""
    print("Listing pages from the database...")
    
    # Define the database URL
    db_url = "postgresql+asyncpg://postgres:102030@localhost:5432/gold-nextgen"
    print(f"Using database: {db_url}")
    
    # Create async database engine
    engine = create_async_engine(db_url)
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    
    # Query the database
    async with async_session() as session:
        result = await session.execute(select(Page).order_by(Page.slug))
        pages = result.scalars().all()
        
        print(f"\nFound {len(pages)} pages:")
        for page in pages:
            print(f"- {page.slug}: {page.title}")
        
        # Count original pages
        result = await session.execute(select(OriginalPage))
        original_pages = result.scalars().all()
        print(f"\nFound {len(original_pages)} original pages")
    
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(list_pages()) 