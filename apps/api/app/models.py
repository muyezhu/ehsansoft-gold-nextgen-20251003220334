"""
SQLModel-based models for the API.
"""
from typing import Optional
from sqlmodel import Field, SQLModel


class Page(SQLModel, table=True):
    """
    Represents a scraped content page from the original site.
    Uses pg_trgm for fuzzy search on title and slug.
    """
    id: Optional[int] = Field(default=None, primary_key=True)
    slug: str = Field(index=True, unique=True)
    title: str
    raw_html: str
    
    class Config:
        schema_extra = {
            "example": {
                "id": 1,
                "slug": "wallet/gold",
                "title": "Gold Wallet",
                "raw_html": "<html>...</html>"
            }
        } 