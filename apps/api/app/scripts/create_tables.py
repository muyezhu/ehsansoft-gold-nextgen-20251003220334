#!/usr/bin/env python3
"""
Script to create the database tables for the MelliGold application.
Use this to initialize the database schema before running ingest_pages.py.

Usage: python -m app.scripts.create_tables
"""
import sys
import asyncio
from pathlib import Path
from sqlmodel import SQLModel, create_engine

# Add the project directory to the sys.path
project_dir = Path(__file__).resolve().parents[3]
sys.path.append(str(project_dir))

# Import the models to register them with SQLModel
from app.models.page import Page, OriginalPage

def create_tables():
    """Create database tables for all SQLModel models."""
    print("Creating database tables...")
    
    # Define the database URL - make sure this matches the one in ingest_pages.py
    db_url = "postgresql://postgres:102030@localhost:5432/gold-nextgen"
    print(f"Using database: {db_url}")
    
    # Create the engine
    engine = create_engine(db_url, echo=True)
    
    # Create all tables
    SQLModel.metadata.create_all(engine)
    
    print("✅ Database tables created successfully!")

if __name__ == "__main__":
    create_tables() 