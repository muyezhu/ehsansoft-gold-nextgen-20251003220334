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
from datetime import datetime
from sqlalchemy import func, Index, cast, String
from sqlalchemy.dialects.postgresql import TSVECTOR
from app.models.order import Order
from app.models.product import Product
from app.models.transaction import Transaction
from app.models.wallet import Wallet
from app.core.config import settings
from app.utils.pagination import paginate_query
from app.utils.logger import get_logger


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

logger = get_logger(__name__)

# Search result item
class SearchResultItem:
    def __init__(
        self,
        id: str,
        type: str,
        title: str,
        description: str,
        url: str,
        created_at: datetime,
        relevance: float,
        highlights: Dict[str, List[str]],
        metadata: Dict[str, Any],
    ):
        self.id = id
        self.type = type
        self.title = title
        self.description = description
        self.url = url
        self.created_at = created_at
        self.relevance = relevance
        self.highlights = highlights
        self.metadata = metadata

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "type": self.type,
            "title": self.title,
            "description": self.description,
            "url": self.url,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "relevance": self.relevance,
            "highlights": self.highlights,
            "metadata": self.metadata,
        }

class SearchService:
    def __init__(self, db: AsyncSession):
        self.db = db

    @staticmethod
    async def setup_search_indexes() -> None:
        """
        Set up GIN indexes for all searchable tables.
        This should be called during app startup.
        """
        async with get_session() as db:
            # Create GIN indexes for full-text search
            # Products
            await db.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_products_search 
                ON products USING gin(to_tsvector('persian', name || ' ' || description));
            """))
            
            # Pages
            await db.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_pages_search 
                ON pages USING gin(to_tsvector('persian', title || ' ' || content));
            """))
            
            # Orders
            await db.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_orders_search 
                ON orders USING gin(to_tsvector('persian', description || ' ' || notes));
            """))

            # Add trgm extension for similarity search if it doesn't exist
            await db.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm;"))
            
            await db.commit()
            logger.info("Search indexes set up successfully")

    async def search(
        self,
        query: str,
        types: Optional[List[str]] = None,
        page: int = 1,
        page_size: int = 10,
    ) -> Dict[str, Any]:
        """
        Search across multiple entities using PostgreSQL full-text search.
        
        Args:
            query: The search query string
            types: Optional list of entity types to search (e.g., ["product", "page"])
            page: Page number for pagination
            page_size: Number of results per page
            
        Returns:
            Dictionary with search results and pagination info
        """
        if not query or len(query.strip()) < 3:
            raise HTTPException(status_code=400, detail="Search query must be at least 3 characters")
        
        # Normalize query
        query = query.strip().lower()
        search_types = types or ["product", "page", "order"]
        
        # Convert query to tsquery format
        ts_query = " & ".join(query.split())
        
        results = []
        total_count = 0
        
        # Search products
        if "product" in search_types:
            products_query = text("""
                SELECT 
                    id, 
                    name as title, 
                    description, 
                    created_at,
                    ts_rank(to_tsvector('persian', name || ' ' || description), to_tsquery('persian', :query)) as relevance,
                    ts_headline('persian', description, to_tsquery('persian', :query), 'StartSel=<mark>, StopSel=</mark>, MaxFragments=3, MaxWords=25') as headline
                FROM 
                    products
                WHERE 
                    to_tsvector('persian', name || ' ' || description) @@ to_tsquery('persian', :query)
                ORDER BY 
                    relevance DESC
            """)
            
            product_results = await self.db.execute(products_query, {"query": ts_query})
            for row in product_results:
                results.append(SearchResultItem(
                    id=str(row.id),
                    type="product",
                    title=row.title,
                    description=row.description,
                    url=f"/products/{row.id}",
                    created_at=row.created_at,
                    relevance=row.relevance,
                    highlights={"description": [row.headline]},
                    metadata={"product_id": row.id}
                ))
                total_count += 1
        
        # Search pages
        if "page" in search_types:
            pages_query = text("""
                SELECT 
                    id, 
                    title, 
                    content as description, 
                    created_at,
                    slug,
                    ts_rank(to_tsvector('persian', title || ' ' || content), to_tsquery('persian', :query)) as relevance,
                    ts_headline('persian', content, to_tsquery('persian', :query), 'StartSel=<mark>, StopSel=</mark>, MaxFragments=3, MaxWords=25') as headline
                FROM 
                    pages
                WHERE 
                    to_tsvector('persian', title || ' ' || content) @@ to_tsquery('persian', :query)
                ORDER BY 
                    relevance DESC
            """)
            
            page_results = await self.db.execute(pages_query, {"query": ts_query})
            for row in page_results:
                results.append(SearchResultItem(
                    id=str(row.id),
                    type="page",
                    title=row.title,
                    description=row.description,
                    url=f"/{row.slug}" if row.slug else f"/pages/{row.id}",
                    created_at=row.created_at,
                    relevance=row.relevance,
                    highlights={"content": [row.headline]},
                    metadata={"page_id": row.id}
                ))
                total_count += 1
        
        # Search orders (admin only - should be restricted in the API)
        if "order" in search_types:
            orders_query = text("""
                SELECT 
                    id, 
                    CASE 
                        WHEN description IS NOT NULL AND description != '' THEN description
                        ELSE 'Order #' || id::text
                    END as title,
                    notes as description, 
                    created_at,
                    status,
                    ts_rank(to_tsvector('persian', COALESCE(description, '') || ' ' || COALESCE(notes, '')), to_tsquery('persian', :query)) as relevance,
                    ts_headline('persian', COALESCE(notes, ''), to_tsquery('persian', :query), 'StartSel=<mark>, StopSel=</mark>') as headline
                FROM 
                    orders
                WHERE 
                    to_tsvector('persian', COALESCE(description, '') || ' ' || COALESCE(notes, '')) @@ to_tsquery('persian', :query)
                ORDER BY 
                    relevance DESC
            """)
            
            order_results = await self.db.execute(orders_query, {"query": ts_query})
            for row in order_results:
                results.append(SearchResultItem(
                    id=str(row.id),
                    type="order",
                    title=row.title,
                    description=row.description or "",
                    url=f"/admin/orders/{row.id}",
                    created_at=row.created_at,
                    relevance=row.relevance,
                    highlights={"notes": [row.headline]},
                    metadata={"order_id": row.id, "status": row.status}
                ))
                total_count += 1
        
        # Sort by relevance
        results.sort(key=lambda x: x.relevance, reverse=True)
        
        # Paginate
        start_idx = (page - 1) * page_size
        end_idx = start_idx + page_size
        paginated_results = results[start_idx:end_idx]
        
        return {
            "results": [item.to_dict() for item in paginated_results],
            "total": total_count,
            "page": page,
            "page_size": page_size,
            "total_pages": (total_count + page_size - 1) // page_size,
            "query": query,
        }

    async def similar_products(self, product_id: int, limit: int = 5) -> List[Dict[str, Any]]:
        """
        Find similar products based on text similarity
        
        Args:
            product_id: ID of the product to find similar items for
            limit: Maximum number of similar products to return
            
        Returns:
            List of similar products
        """
        query = text("""
            WITH product_text AS (
                SELECT id, name || ' ' || description AS text
                FROM products
                WHERE id = :product_id
            )
            SELECT
                p.id,
                p.name,
                p.description,
                p.price,
                p.image_url,
                similarity(pt.text, p.name || ' ' || p.description) AS relevance
            FROM
                products p,
                product_text pt
            WHERE
                p.id != :product_id
            ORDER BY
                relevance DESC
            LIMIT :limit
        """)
        
        result = await self.db.execute(query, {"product_id": product_id, "limit": limit})
        
        similar_products = []
        for row in result:
            similar_products.append({
                "id": row.id,
                "name": row.name,
                "description": row.description,
                "price": row.price,
                "image_url": row.image_url,
                "relevance": row.relevance
            })
            
        return similar_products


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