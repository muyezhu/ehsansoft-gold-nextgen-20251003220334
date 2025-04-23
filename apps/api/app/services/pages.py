"""
API endpoints for working with Page content.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select, or_, col
from typing import List, Optional
from app.models import Page
from app.db.session import get_session

router = APIRouter(prefix="/pages", tags=["pages"])

@router.get("/", response_model=List[Page])
async def list_pages(
    limit: int = Query(10, ge=1, le=100),
    offset: int = Query(0, ge=0),
    session: Session = Depends(get_session),
):
    """
    List pages with pagination.
    """
    query = select(Page).offset(offset).limit(limit)
    pages = session.exec(query).all()
    return pages

@router.get("/{slug}", response_model=Page)
async def get_page(
    slug: str,
    session: Session = Depends(get_session),
):
    """
    Get a single page by its slug.
    """
    page = session.exec(select(Page).where(Page.slug == slug)).first()
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    return page

@router.get("/search/", response_model=List[Page])
async def search_pages(
    q: str,
    limit: int = Query(10, ge=1, le=100),
    session: Session = Depends(get_session),
):
    """
    Search pages using pg_trgm fuzzy matching on title and slug.
    """
    # This uses PostgreSQL's ILIKE with trigram similarity indexes
    query = select(Page).where(
        or_(
            col(Page.title).ilike(f"%{q}%"),
            col(Page.slug).ilike(f"%{q}%")
        )
    ).limit(limit)
    
    results = session.exec(query).all()
    return results 