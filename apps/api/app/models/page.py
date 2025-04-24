from datetime import datetime
from typing import Optional
from sqlmodel import Field, SQLModel, Column, String, Text, Boolean, DateTime


class Page(SQLModel, table=True):
    """
    Model representing a CMS page in the application.
    These are static content pages imported from the output/*.json files.
    """
    __tablename__ = "pages"

    id: str = Field(primary_key=True)
    slug: str = Field(
        sa_column=Column(String(255), unique=True, index=True),
        description="URL-friendly identifier for the page"
    )
    title: str = Field(
        sa_column=Column(String(255)),
        description="Page title"
    )
    content: str = Field(
        sa_column=Column(Text),
        description="Main content of the page in HTML or Markdown format"
    )
    meta_description: Optional[str] = Field(
        default=None, 
        sa_column=Column(String(255)),
        description="SEO meta description"
    )
    meta_keywords: Optional[str] = Field(
        default=None, 
        sa_column=Column(String(255)),
        description="SEO meta keywords"
    )
    is_published: bool = Field(
        default=True,
        sa_column=Column(Boolean, index=True),
        description="Whether the page is published and visible to users"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False),
        description="When the page was first created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the page was last updated"
    )


class OriginalPage(SQLModel, table=True):
    """
    Model storing the original HTML content of scraped pages.
    Used for reference and regeneration if needed.
    """
    __tablename__ = "original_pages"

    id: str = Field(primary_key=True)
    slug: str = Field(
        sa_column=Column(String(255), unique=True, index=True),
        description="URL-friendly identifier for the page"
    )
    title: str = Field(
        sa_column=Column(String(255)),
        description="Original page title"
    )
    raw_html: str = Field(
        sa_column=Column(Text),
        description="Original HTML content of the page"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False),
        description="When the original content was first stored"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the original content was last updated"
    ) 