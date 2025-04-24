#!/usr/bin/env python3
"""
Script to create only the Page and OriginalPage tables for the seeding process.
This doesn't require other tables to exist first.

Usage: python -m app.scripts.create_page_tables
"""
import sys
from pathlib import Path
from sqlalchemy import Column, String, Text, Boolean, DateTime, MetaData, Table, create_engine
from datetime import datetime

# Add the project directory to the sys.path
project_dir = Path(__file__).resolve().parents[3]
sys.path.append(str(project_dir))

def create_page_tables():
    """Create only the Page and OriginalPage tables."""
    print("Creating Page and OriginalPage tables...")
    
    # Define the database URL
    db_url = "postgresql://postgres:102030@localhost:5432/gold-nextgen"
    print(f"Using database: {db_url}")
    
    # Create the engine
    engine = create_engine(db_url, echo=True)
    
    # Create a metadata instance
    metadata = MetaData()
    
    # Define the tables directly (without using SQLModel)
    pages = Table(
        'pages',
        metadata,
        Column('id', String(36), primary_key=True),
        Column('slug', String(255), unique=True, index=True),
        Column('title', String(255)),
        Column('content', Text),
        Column('meta_description', String(255), nullable=True),
        Column('meta_keywords', String(255), nullable=True),
        Column('is_published', Boolean, default=True, index=True),
        Column('created_at', DateTime, default=datetime.utcnow),
        Column('updated_at', DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    )
    
    original_pages = Table(
        'original_pages',
        metadata,
        Column('id', String(36), primary_key=True),
        Column('slug', String(255), unique=True, index=True),
        Column('title', String(255)),
        Column('raw_html', Text),
        Column('created_at', DateTime, default=datetime.utcnow),
        Column('updated_at', DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    )
    
    # Create the tables
    metadata.create_all(engine)
    
    print("✅ Page and OriginalPage tables created successfully!")

if __name__ == "__main__":
    create_page_tables() 