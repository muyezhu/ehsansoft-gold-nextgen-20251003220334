from typing import Dict, List, Optional, Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from app.db.session import get_db
from app.services.search import SearchService
from app.auth.deps import get_current_user, get_current_optional_user, get_current_admin_user

router = APIRouter(prefix="/search", tags=["search"])

class SearchResponse(BaseModel):
    results: List[Dict[str, Any]]
    total: int
    page: int
    page_size: int
    total_pages: int
    query: str

class SimilarProductsResponse(BaseModel):
    products: List[Dict[str, Any]]
    total: int

@router.get("", response_model=SearchResponse)
async def search(
    q: str = Query(..., min_length=3, description="Search query"),
    types: Optional[List[str]] = Query(None, description="Entity types to search"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=50, description="Results per page"),
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_optional_user),
):
    """
    Search across multiple entity types using full-text search.
    
    Searches products, pages, and orders by default.
    Orders are only included for authenticated users.
    """
    search_service = SearchService(db)
    
    # Filter types based on permissions
    filtered_types = types or ["product", "page", "order"]
    
    # Remove orders from search for unauthenticated users
    if current_user is None and "order" in filtered_types:
        filtered_types.remove("order")
    
    results = await search_service.search(
        query=q,
        types=filtered_types,
        page=page,
        page_size=page_size,
    )
    
    return results

@router.get("/similar-products/{product_id}", response_model=SimilarProductsResponse)
async def get_similar_products(
    product_id: int,
    limit: int = Query(5, ge=1, le=20, description="Maximum number of similar products"),
    db: AsyncSession = Depends(get_db),
):
    """
    Find products similar to the specified product.
    
    Uses text similarity to find related products.
    """
    search_service = SearchService(db)
    
    similar_products = await search_service.similar_products(
        product_id=product_id,
        limit=limit,
    )
    
    return {
        "products": similar_products,
        "total": len(similar_products),
    }

# Admin-only endpoint for advanced search capabilities
@router.get("/admin", response_model=SearchResponse)
async def admin_search(
    q: str = Query(..., min_length=3, description="Search query"),
    types: Optional[List[str]] = Query(None, description="Entity types to search"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Results per page"),
    include_deleted: bool = Query(False, description="Include deleted items in search"),
    db: AsyncSession = Depends(get_db),
    current_admin = Depends(get_current_admin_user),
):
    """
    Admin-only search endpoint with advanced capabilities.
    
    Includes all entity types and can optionally include deleted items.
    """
    search_service = SearchService(db)
    
    # Admin can search everything
    filtered_types = types or ["product", "page", "order", "user", "transaction"]
    
    # TODO: Implement admin-specific search capabilities
    
    results = await search_service.search(
        query=q,
        types=filtered_types,
        page=page,
        page_size=page_size,
    )
    
    return results 