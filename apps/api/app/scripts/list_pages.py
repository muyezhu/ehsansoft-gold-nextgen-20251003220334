#!/usr/bin/env python3
"""
Script to list pages from the database
"""
import logging
import sys
from pathlib import Path
from sqlmodel import Session, create_engine, select

# Add parent directory to path to import app modules
sys.path.append(str(Path(__file__).parent.parent.parent))

from app.models import Page

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Database connection URL
DATABASE_URL = "postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen"

def list_pages():
    """
    List all pages from the database
    """
    try:
        # Create database engine
        engine = create_engine(DATABASE_URL)
        
        # Query pages from database
        with Session(engine) as session:
            pages = session.exec(select(Page)).all()
            
            # Print summary
            print(f"Total pages: {len(pages)}")
            
            # Print sample of pages
            print("\nSample of pages:")
            for page in pages[:20]:  # Show first 20 pages
                print(f"- ID: {page.id}, Slug: '{page.slug}', Title: '{page.title}'")
                
            # Print page slugs by category
            categories = {}
            for page in pages:
                # Extract first part of slug as category
                category = page.slug.split("/")[0] if "/" in page.slug else "root"
                categories.setdefault(category, []).append(page)
                
            print("\nPages by category:")
            for category, category_pages in sorted(categories.items()):
                print(f"\n{category.upper()} ({len(category_pages)} pages):")
                for page in category_pages[:5]:  # Show first 5 pages per category
                    print(f"  - {page.slug}: {page.title}")
                if len(category_pages) > 5:
                    print(f"  ... and {len(category_pages) - 5} more")
            
    except Exception as e:
        logger.error(f"Error listing pages: {str(e)}")
        raise

if __name__ == "__main__":
    try:
        list_pages()
    except Exception as e:
        logger.error(f"Failed to list pages: {str(e)}")
        sys.exit(1) 