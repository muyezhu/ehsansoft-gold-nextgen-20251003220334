"""
Search service using pg_trgm for text similarity search
"""
from fastapi import APIRouter, HTTPException, Request, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional
import time

from app.models import Page, OriginalPage
from app.core.rate_limit import rate_limit
from app.core.config import settings

router = APIRouter(prefix="/search", tags=["search"])

class SearchResult(BaseModel):
    id: str
    slug: str
    title: str
    excerpt: Optional[str] = None
    score: Optional[float] = None

class SearchResponse(BaseModel):
    results: List[SearchResult]
    total: int
    query: str
    time_ms: float


@router.get("", response_model=SearchResponse)
async def search(
    q: str,
    limit: int = 10,
    offset: int = 0,
    request: Request = None,
    _: None = Depends(rate_limit(max_requests=10, period=60))  # Rate limit: 10 requests per minute
):
    """
    Search endpoint using pg_trgm for fuzzy text search.
    Uses a GIN index for efficient text similarity queries.
    """
    if not q or len(q.strip()) < 2:
        raise HTTPException(status_code=400, detail="Search query must be at least 2 characters")
    
    start_time = time.time()
    
    try:
        # Use Tortoise ORM with raw SQL for pg_trgm similarity search
        conn = Page._meta.db
        
        # Construct the raw SQL query using pg_trgm
        query = f"""
        SELECT 
            id::text, 
            slug, 
            title, 
            LEFT(content, 150) as excerpt,
            (
                similarity(title, '{q}') * 3 + 
                similarity(slug, '{q}') * 2 + 
                similarity(content, '{q}')
            ) as score
        FROM 
            pages
        WHERE 
            is_published = true AND
            (
                title % '{q}' OR
                slug % '{q}' OR
                content % '{q}'
            )
        ORDER BY 
            score DESC
        LIMIT {limit}
        OFFSET {offset}
        """
        
        # Execute the query
        results, _ = await conn.execute_query(query)
        
        # Count total results
        count_query = f"""
        SELECT COUNT(*) as total
        FROM pages
        WHERE 
            is_published = true AND
            (
                title % '{q}' OR
                slug % '{q}' OR
                content % '{q}'
            )
        """
        total_result, _ = await conn.execute_query(count_query)
        total = total_result[0]["total"] if total_result else 0
        
        # Format results
        search_results = [
            SearchResult(
                id=str(row["id"]),
                slug=row["slug"],
                title=row["title"],
                excerpt=row["excerpt"] + "..." if row["excerpt"] else None,
                score=float(row["score"])
            )
            for row in results
        ]
        
        # Calculate elapsed time
        elapsed_ms = (time.time() - start_time) * 1000
        
        return SearchResponse(
            results=search_results,
            total=total,
            query=q,
            time_ms=elapsed_ms
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search error: {str(e)}") 