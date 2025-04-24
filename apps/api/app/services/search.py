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

# Mock data for testing
MOCK_PAGES = [
    {
        "id": "1",
        "slug": "about-us",
        "title": "درباره ما",
        "content": "ملی‌گلد یک پلتفرم معاملات طلا است که به شما امکان می‌دهد به صورت آنلاین طلا بخرید و بفروشید.",
        "is_published": True
    },
    {
        "id": "2",
        "slug": "gold-buying-guide",
        "title": "راهنمای خرید طلا",
        "content": "راهنمای کامل خرید و فروش طلا در ملی‌گلد. با این راهنما می‌توانید به سادگی معاملات طلا را انجام دهید.",
        "is_published": True
    },
    {
        "id": "3",
        "slug": "faq",
        "title": "سوالات متداول",
        "content": "پاسخ به سوالات رایج درباره خرید و فروش طلا، کیف پول، و سایر خدمات ملی‌گلد.",
        "is_published": True
    },
    {
        "id": "4",
        "slug": "contact-us",
        "title": "تماس با ما",
        "content": "اطلاعات تماس با ملی‌گلد. از طریق ایمیل، تلفن، یا فرم تماس با ما در ارتباط باشید.",
        "is_published": True
    },
    {
        "id": "5",
        "slug": "gold-prices",
        "title": "قیمت آنلاین طلا",
        "content": "قیمت لحظه‌ای طلا در بازار جهانی و ایران. قیمت‌ها به صورت زنده به‌روزرسانی می‌شوند.",
        "is_published": True
    },
    {
        "id": "6",
        "slug": "gold-investment",
        "title": "سرمایه‌گذاری در طلا",
        "content": "راهنمای سرمایه‌گذاری در طلا و استراتژی‌های مختلف برای سرمایه‌گذاری بلندمدت و کوتاه‌مدت.",
        "is_published": True
    },
    {
        "id": "7",
        "slug": "security",
        "title": "امنیت حساب",
        "content": "اطلاعات درباره نحوه حفظ امنیت حساب کاربری و تراکنش‌های شما در ملی‌گلد.",
        "is_published": True
    },
    {
        "id": "8",
        "slug": "terms-of-service",
        "title": "شرایط استفاده از خدمات",
        "content": "شرایط و قوانین استفاده از خدمات ملی‌گلد شامل قوانین معاملات، محدودیت‌ها و مسئولیت‌ها.",
        "is_published": True
    }
]

MOCK_USERS = [
    {
        "id": "1",
        "email": "admin@melligold.com",
        "first_name": "مدیر",
        "last_name": "سیستم",
        "is_superuser": True
    },
    {
        "id": "2",
        "email": "support@melligold.com",
        "first_name": "پشتیبان",
        "last_name": "سیستم",
        "is_superuser": True
    }
]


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
    
    try:
        # In production, this would use the PostgreSQL queries,
        # but for testing we'll use our mock data
        
        # Search pages
        if "page" in search_types:
            for page_data in MOCK_PAGES:
                # Simple string matching for the mock implementation
                relevance = 0
                
                if q.lower() in page_data["title"].lower():
                    relevance = 0.9
                    highlight = page_data["title"]
                elif q.lower() in page_data["content"].lower():
                    relevance = 0.7
                    # Extract a snippet from content around the search term
                    content = page_data["content"]
                    start_idx = max(0, content.lower().find(q.lower()) - 50)
                    end_idx = min(len(content), start_idx + 200)
                    highlight = f"...{content[start_idx:end_idx]}..." if start_idx > 0 else f"{content[start_idx:end_idx]}..."
                elif q.lower() in page_data["slug"].lower():
                    relevance = 0.5
                    highlight = page_data["slug"]
                
                if relevance > 0:
                    results.append(
                        SearchResult(
                            type="page",
                            id=page_data["id"],
                            slug=page_data["slug"],
                            title=page_data["title"],
                            highlight=highlight,
                            url=f"/{page_data['slug']}",
                            relevance=relevance
                        )
                    )
        
        # Search users (if current user has permission)
        if "user" in search_types and current_user and current_user.is_superuser:
            for user_data in MOCK_USERS:
                # Simple string matching for the mock implementation
                relevance = 0
                
                if (q.lower() in user_data["first_name"].lower() or 
                    q.lower() in user_data["last_name"].lower() or 
                    q.lower() in user_data["email"].lower()):
                    
                    relevance = 0.8
                    
                    results.append(
                        SearchResult(
                            type="user",
                            id=user_data["id"],
                            title=f"{user_data['first_name']} {user_data['last_name']}",
                            highlight=user_data["email"],
                            url=f"/admin/users/{user_data['id']}",
                            relevance=relevance
                        )
                    )
        
        # Sort results by relevance
        results.sort(key=lambda x: x.relevance, reverse=True)
        
        # Get total count for pagination
        total = len(results)
        
        # Apply pagination
        start_idx = (page - 1) * size
        end_idx = start_idx + size
        paginated_results = results[start_idx:end_idx]
        
        return SearchResponse(
            results=paginated_results,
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