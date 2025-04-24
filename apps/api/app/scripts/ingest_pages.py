#!/usr/bin/env python3
"""
Script to ingest scraped pages into the database.
Usage: python -m app.scripts.ingest_pages
"""
import json
import os
import sys
import uuid
from pathlib import Path
import asyncio
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.future import select
from sqlalchemy.orm import sessionmaker

# Add the project directory to the sys.path
project_dir = Path(__file__).resolve().parents[3]
sys.path.append(str(project_dir))

from app.core.config import settings
from app.models.page import Page, OriginalPage

# Path to the output directory containing scraped JSON files
OUTPUT_DIR = project_dir.parent.parent / "output"

async def ingest_pages():
    """Import pages from the scraped JSON files into the database."""
    print(f"Looking for JSON files in: {OUTPUT_DIR}")
    
    if not OUTPUT_DIR.exists():
        print(f"Error: Output directory does not exist: {OUTPUT_DIR}")
        return
    
    # Use a raw database URL string
    # This replaces the PostgresDsn object with a plain string
    db_url = "postgresql+asyncpg://postgres:102030@localhost:5432/gold-nextgen"
    print(f"Using database: {db_url}")
    
    # Create async database engine
    engine = create_async_engine(db_url)
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    
    # Get list of JSON files
    json_files = list(OUTPUT_DIR.glob("melligold.com_*.json"))
    print(f"Found {len(json_files)} JSON files")
    
    # Process each JSON file
    async with async_session() as session:
        for json_file in json_files:
            try:
                # Extract the slug from the filename
                filename = json_file.stem
                slug = filename.replace("melligold.com_", "").replace("_", "/").replace("#", "")
                
                if not slug:
                    print(f"Skipping file with invalid slug: {json_file}")
                    continue
                
                print(f"Processing: {slug}")
                
                # Read the JSON file
                with open(json_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                
                # Extract content
                title = data.get("title", f"Page: {slug}")
                content = data.get("content", "")
                raw_html = data.get("html", "")
                
                # Check if OriginalPage exists
                result = await session.execute(
                    select(OriginalPage).where(OriginalPage.slug == slug)
                )
                original_page = result.scalars().first()
                
                if original_page:
                    # Update existing OriginalPage
                    original_page.title = title
                    original_page.raw_html = raw_html
                else:
                    # Create new OriginalPage
                    original_page = OriginalPage(
                        id=str(uuid.uuid4()),
                        slug=slug,
                        title=title,
                        raw_html=raw_html
                    )
                    session.add(original_page)
                
                # Check if Page exists
                result = await session.execute(
                    select(Page).where(Page.slug == slug)
                )
                page = result.scalars().first()
                
                if page:
                    # Update existing Page
                    page.title = title
                    page.content = content
                    page.meta_description = title[:255] if title else ""
                else:
                    # Create new Page
                    page = Page(
                        id=str(uuid.uuid4()),
                        slug=slug,
                        title=title,
                        content=content,
                        meta_description=title[:255] if title else "",
                        is_published=True
                    )
                    session.add(page)
                
                await session.commit()
                print(f"✅ Imported: {slug}")
                
            except Exception as e:
                print(f"Error processing {json_file}: {e}")
                await session.rollback()
    
    await engine.dispose()
    print("Import completed successfully")


if __name__ == "__main__":
    asyncio.run(ingest_pages()) 