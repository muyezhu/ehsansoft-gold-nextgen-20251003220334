#!/usr/bin/env python3
"""
Initialize database with trgrm extension and indexes.
"""
import sqlmodel
from sqlmodel import Session, create_engine, SQLModel
from typing import List, Type
import logging
import os
import sys
from pathlib import Path

# Add parent directory to path to import app modules
sys.path.append(str(Path(__file__).parent.parent.parent))

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Database connection
DATABASE_URL = "postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen"
engine = create_engine(DATABASE_URL, echo=True)

# Import models for table creation
from app.models import Page
# Comment out non-existent models
# from app.models.user import User
# from app.models.profile import Profile
# from app.models.order import Order
# from app.models.transaction import Transaction
# from app.models.product import Product
# from app.models.subscription import Subscription

def enable_pg_trgm():
    """Enable pg_trgm extension for fuzzy text search."""
    with engine.connect() as conn:
        logger.info("Enabling pg_trgm extension")
        conn.execute(sqlmodel.text("CREATE EXTENSION IF NOT EXISTS pg_trgm;"))
        conn.commit()

def create_indexes():
    """Create GIN indexes on slug and title for fuzzy search."""
    with engine.connect() as conn:
        logger.info("Creating GIN index on page.slug")
        conn.execute(sqlmodel.text("CREATE INDEX IF NOT EXISTS idx_page_slug_gin ON page USING gin (slug gin_trgm_ops);"))
        
        logger.info("Creating GIN index on page.title")
        conn.execute(sqlmodel.text("CREATE INDEX IF NOT EXISTS idx_page_title_gin ON page USING gin (title gin_trgm_ops);"))
        
        conn.commit()

def create_tables():
    """Create database tables based on SQLModel definitions."""
    logger.info("Creating tables")
    SQLModel.metadata.create_all(engine)

def setup_db():
    """
    Create all tables in the database based on SQLModel models
    """
    try:
        # Import all models to ensure they're registered with SQLModel
        from app.models import Page  # noqa

        # Create engine and tables
        engine = create_engine(DATABASE_URL)
        
        logger.info("Creating database tables...")
        SQLModel.metadata.create_all(engine)
        logger.info("Database tables created successfully")
        
    except Exception as e:
        logger.error(f"Error setting up database: {str(e)}")
        raise

def main():
    """
    Initialize database with extensions, tables, and indexes.
    Run with: poetry run python app/scripts/setup_db.py
    """
    enable_pg_trgm()
    create_tables()
    create_indexes()
    logger.info("Database setup complete")

if __name__ == "__main__":
    try:
        main()  # Changed from setup_db() to main() to run the complete process
        logger.info("Database setup completed successfully")
    except Exception as e:
        logger.error(f"Database setup failed: {str(e)}")
        sys.exit(1) 