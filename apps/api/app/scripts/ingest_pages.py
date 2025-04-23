#!/usr/bin/env python3
"""
Script to ingest pages data from a JSON file into the database
"""
import json
import logging
import sys
import os
import glob
from pathlib import Path
from sqlmodel import Session, create_engine

# Add parent directory to path to import app modules
sys.path.append(str(Path(__file__).parent.parent.parent))

from app.models import Page

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Database connection URL
DATABASE_URL = "postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen"

def ingest_pages(json_file_path: str):
    """
    Ingest pages data from JSON file into database
    
    Args:
        json_file_path: Path to JSON file containing pages data
    """
    try:
        # Load pages data from JSON file
        with open(json_file_path, "r", encoding="utf-8") as f:
            content = f.read()
            if not content.strip():
                logger.warning(f"File {json_file_path} is empty or contains only whitespace")
                return
            
            try:
                json_data = json.loads(content)
            except json.JSONDecodeError as e:
                logger.error(f"Failed to parse JSON from {json_file_path}: {str(e)}")
                return
                
        # Extract page data from the JSON
        pages_data = []
        filename = os.path.basename(json_file_path)
        
        # Handle different JSON structures
        if isinstance(json_data, list):
            # If it's a list, assume it's already in the correct format
            pages_data = json_data
        elif isinstance(json_data, dict):
            # Extract key information from the JSON file and create a page
            # For files like melligold.com_*.json that contain website pages
            if "url" in json_data or "content" in json_data:
                # If it has a URL, it's likely a scraped webpage
                title = json_data.get("title", filename)
                url = json_data.get("url", "")
                content = json_data.get("content", "")
                raw_html = json_data.get("raw_html", json_data.get("html", ""))
                
                # Extract slug from URL or filename
                if url:
                    slug = url.split("://")[-1].split("/", 1)[-1] if "/" in url.split("://")[-1] else ""
                else:
                    # Use filename without extension as slug
                    slug = os.path.splitext(filename)[0].replace("melligold.com_", "").replace("_", "/")
                
                pages_data.append({
                    "slug": slug,
                    "title": title,
                    "raw_html": raw_html if raw_html else json.dumps(json_data)
                })
            else:
                # It might be a structured data file, use the filename as the slug
                slug = os.path.splitext(filename)[0].replace("melligold.com_", "").replace("_", "/")
                pages_data.append({
                    "slug": slug,
                    "title": slug.split("/")[-1].replace("-", " ").title(),
                    "raw_html": json.dumps(json_data)
                })
                
        if not pages_data:
            logger.warning(f"No valid page data found in {json_file_path}")
            return
            
        logger.info(f"Extracted {len(pages_data)} pages from {json_file_path}")
        
        # Create database engine
        engine = create_engine(DATABASE_URL)
        
        # Insert pages into database
        with Session(engine) as session:
            # Create page objects and add to session
            for page_data in pages_data:
                # Ensure we have the required fields
                if not all(k in page_data for k in ["slug", "title", "raw_html"]):
                    logger.warning(f"Skipping a page from {json_file_path} - missing required fields")
                    continue
                    
                # Avoid duplicate slugs by checking if the page already exists
                existing_page = session.query(Page).filter(Page.slug == page_data["slug"]).first()
                if existing_page:
                    logger.info(f"Page with slug '{page_data['slug']}' already exists, skipping")
                    continue
                    
                page = Page(**page_data)
                session.add(page)
            
            # Commit changes
            session.commit()
            
        logger.info(f"Successfully ingested pages from {json_file_path}")
        
    except Exception as e:
        logger.error(f"Error ingesting pages from {json_file_path}: {str(e)}")
        raise

def process_directory(directory_path: str):
    """
    Process all JSON files in a directory
    
    Args:
        directory_path: Directory containing JSON files
    """
    json_files = glob.glob(os.path.join(directory_path, "*.json"))
    logger.info(f"Found {len(json_files)} JSON files in {directory_path}")
    
    for json_file in json_files:
        logger.info(f"Processing {json_file}")
        try:
            ingest_pages(json_file)
        except Exception as e:
            logger.error(f"Failed to process {json_file}: {str(e)}")
            continue

if __name__ == "__main__":
    if len(sys.argv) < 2:
        # Default to the specified output directory if no argument is provided
        output_dir = "D:\\Projects\\rep\\output"
        logger.info(f"No path provided, using default directory: {output_dir}")
        process_directory(output_dir)
    else:
        path = sys.argv[1]
        if os.path.isdir(path):
            process_directory(path)
        else:
            try:
                ingest_pages(path)
            except Exception as e:
                logger.error(f"Pages ingestion failed: {str(e)}")
                sys.exit(1) 