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

# Add the project directory to the sys.path
project_dir = Path(__file__).resolve().parents[3]
sys.path.append(str(project_dir))

from tortoise import Tortoise, run_async
from app.core.config import settings
from app.models import Page, OriginalPage

# Path to the output directory containing scraped JSON files
OUTPUT_DIR = project_dir.parent.parent / "output"

async def ingest_pages():
    """Import pages from the scraped JSON files into the database."""
    print(f"Looking for JSON files in: {OUTPUT_DIR}")
    
    if not OUTPUT_DIR.exists():
        print(f"Error: Output directory does not exist: {OUTPUT_DIR}")
        return
    
    # Convert SQLAlchemy URL format to Tortoise format
    DB_URL = str(settings.DATABASE_URI).replace('postgresql+psycopg', 'postgres')
    
    # Connect to the database
    await Tortoise.init(
        db_url=DB_URL,
        modules={"models": ["app.users.models", "app.models", "aerich.models"]},
    )
    
    # Get list of JSON files
    json_files = list(OUTPUT_DIR.glob("melligold.com_*.json"))
    print(f"Found {len(json_files)} JSON files")
    
    # Process each JSON file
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
            
            # Create or update the OriginalPage record
            original_page, created = await OriginalPage.get_or_create(
                slug=slug,
                defaults={
                    "title": title,
                    "raw_html": raw_html
                }
            )
            
            if not created:
                original_page.title = title
                original_page.raw_html = raw_html
                await original_page.save()
            
            # Create or update the Page record
            page, created = await Page.get_or_create(
                slug=slug,
                defaults={
                    "id": uuid.uuid4(),
                    "title": title,
                    "content": content,
                    "meta_description": title[:255] if title else "",
                    "is_published": True
                }
            )
            
            if not created:
                page.title = title
                page.content = content
                page.meta_description = title[:255] if title else ""
                await page.save()
            
            print(f"✅ Imported: {slug}")
            
        except Exception as e:
            print(f"Error processing {json_file}: {e}")
    
    await Tortoise.close_connections()
    print("Import completed successfully")


if __name__ == "__main__":
    run_async(ingest_pages()) 