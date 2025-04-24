"""
Search service powered by PostgreSQL's pg_trgm extension.
Provides fast text search with fuzzy matching capabilities.
"""
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, text
from app.db.session import get_session
from app.models import Page, User
from app.auth.deps import get_current_user
from pydantic import BaseModel


class SearchResult(BaseModel):
    """Represents a single search result item"""
    type: str
    id: str
    slug: Optional[str] = None
    title: str
    highlight: Optional[str] = None
    url: Optional[str] = None
    relevance: float


class SearchResponse(BaseModel):
    """Response model for search results"""
    results: List[SearchResult]
    total: int
    page: int
    size: int
    query: str


router = APIRouter(
    prefix="/search",
    tags=["search"]
)


@router.get("", response_model=SearchResponse)
async def search(
    q: str = Query(..., description="Search query string, minimum 2 characters"),
    types: List[str] = Query(None, description="Filter by result types (page, user, etc.)"),
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=50, description="Page size"),
    session: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_current_user)
):
    """
    Search the application for content matching the query.
    Uses PostgreSQL's pg_trgm extension for fuzzy matching.
    """
    if len(q) < 2:
        raise HTTPException(status_code=400, detail="Search query must be at least 2 characters")
    
    # Default to all types if not specified
    search_types = types or ["page", "user"]
    
    results = []
    total = 0
    
    try:
        # Search pages using pg_trgm
        if "page" in search_types:
            # Using pg_trgm similarity operator %> for ranking
            query = select(
                Page,
                text("similarity(title, :query) as title_sim"),
                text("similarity(content, :query) as content_sim"),
                text("similarity(slug, :query) as slug_sim")
            ).where(
                or_(
                    text("title % :query"),
                    text("content % :query"),
                    text("slug % :query")
                )
            ).params(query=q)
            
            # Add permissions filter - only show published pages
            query = query.where(Page.is_published == True)
            
            # Order by relevance (max similarity score)
            query = query.order_by(text("GREATEST(title_sim, content_sim, slug_sim) DESC"))
            
            # Add pagination
            query = query.limit(size).offset((page - 1) * size)
            
            # Execute the query
            page_results = await session.execute(query)
            
            # Process page results
            for page_obj, title_sim, content_sim, slug_sim in page_results:
                # Find the best matching field for highlight
                if title_sim >= content_sim and title_sim >= slug_sim:
                    highlight = page_obj.title
                    relevance = title_sim
                elif slug_sim >= content_sim:
                    highlight = page_obj.slug
                    relevance = slug_sim
                else:
                    # Extract a snippet from content
                    highlight = page_obj.content[:200] + "..." if len(page_obj.content) > 200 else page_obj.content
                    relevance = content_sim
                
                results.append(
                    SearchResult(
                        type="page",
                        id=page_obj.id,
                        slug=page_obj.slug,
                        title=page_obj.title,
                        highlight=highlight,
                        url=f"/{page_obj.slug}",
                        relevance=max(title_sim, content_sim, slug_sim)
                    )
                )
        
        # Search users (if current user is admin)
        if "user" in search_types and current_user and current_user.is_superuser:
            # Simple name/email search for users
            user_query = select(User).where(
                or_(
                    text("first_name % :query"),
                    text("last_name % :query"),
                    text("email % :query")
                )
            ).params(query=q).limit(size)
            
            user_results = await session.execute(user_query)
            
            for row in user_results.scalars():
                user = row
                results.append(
                    SearchResult(
                        type="user",
                        id=user.id,
                        title=f"{user.first_name} {user.last_name}",
                        highlight=user.email,
                        url=f"/admin/users/{user.id}",
                        relevance=0.5  # Fixed relevance for users
                    )
                )
        
        # Count total results for pagination info
        count_query = select(text("COUNT(*)")).where(
            or_(
                text("title % :query"),
                text("content % :query"),
                text("slug % :query")
            )
        ).select_from(Page).params(query=q)
        
        # Add permissions filter to count query
        count_query = count_query.where(Page.is_published == True)
        
        count_result = await session.execute(count_query)
        total = count_result.scalar() or 0
        
        # Sort all results by relevance
        results.sort(key=lambda x: x.relevance, reverse=True)
        
        return SearchResponse(
            results=results,
            total=total,
            page=page,
            size=size,
            query=q
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Search error: {str(e)}"
        ) 