from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from pydantic import BaseModel
from uuid import uuid4

from app.db.session import get_db
from app.models.orders import Order, OrderStatus
from app.models.user import User
from app.auth.admin import require_admin, get_current_admin_user
from app.utils.admin_audit import AdminAuditLogger
from app.models.audit import AuditLog, AuditActionType

router = APIRouter(
    prefix="/admin/orders",
    tags=["admin", "orders"],
    dependencies=[Depends(require_admin)],  # All routes require admin access
    responses={403: {"description": "Permission denied"}},
)


class OrderResponse(BaseModel):
    """Order data returned in admin API responses."""
    id: int
    user_id: int
    order_type: str
    asset: str
    quantity: float
    price: float
    total_amount: float
    status: str
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None
    user_email: Optional[str] = None
    
    class Config:
        orm_mode = True


class PaginatedOrders(BaseModel):
    """Paginated list of orders."""
    items: List[OrderResponse]
    total: int
    page: int
    per_page: int
    total_pages: int
    has_next: bool
    has_prev: bool


async def log_audit(db: AsyncSession, user_id: int, action: AuditActionType, 
                   resource_type: str, resource_id: str, description: str):
    """Create an audit log entry."""
    audit_log = AuditLog(
        id=str(uuid4()),
        user_id=str(user_id),
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        description=description,
        hash=f"mock-hash-{uuid4()}"  # In real implementation, compute a proper hash
    )
    db.add(audit_log)
    await db.commit()


@router.get("", response_model=PaginatedOrders)
async def list_orders(
    status: Optional[str] = Query(None, description="Filter by order status"),
    user_id: Optional[int] = Query(None, description="Filter by user ID"),
    asset: Optional[str] = Query(None, description="Filter by asset type"),
    order_type: Optional[str] = Query(None, description="Filter by order type (buy/sell)"),
    from_date: Optional[datetime] = Query(None, description="Filter by start date"),
    to_date: Optional[datetime] = Query(None, description="Filter by end date"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="orders"))
):
    """
    List orders with optional filtering.
    
    Only accessible to admin users. Returns a paginated list of orders
    that can be filtered by various criteria.
    """
    # Create base query
    query = select(Order)
    
    # Apply filters
    if status:
        query = query.where(Order.status == status)
    if user_id:
        query = query.where(Order.user_id == user_id)
    if asset:
        query = query.where(Order.asset == asset)
    if order_type:
        query = query.where(Order.order_type == order_type)
    if from_date:
        query = query.where(Order.created_at >= from_date)
    if to_date:
        query = query.where(Order.created_at <= to_date)
    
    # Calculate pagination values
    offset = (page - 1) * per_page
    
    # Get count for pagination
    count_query = select([db.func.count()]).select_from(query.subquery())
    total = await db.execute(count_query)
    total_count = total.scalar_one()
    
    # Apply pagination and execute query
    query = query.order_by(Order.created_at.desc()).offset(offset).limit(per_page)
    result = await db.execute(query)
    orders = result.scalars().all()
    
    # Log audit using our new audit logger
    filter_details = {
        "status": status,
        "user_id": user_id,
        "asset": asset,
        "order_type": order_type,
        "from_date": from_date.isoformat() if from_date else None,
        "to_date": to_date.isoformat() if to_date else None,
        "page": page,
        "per_page": per_page
    }
    await audit["log_audit"](
        details=filter_details
    )
    
    # Calculate pagination metadata
    total_pages = (total_count + per_page - 1) // per_page
    has_next = page < total_pages
    has_prev = page > 1
    
    # Return paginated response
    return PaginatedOrders(
        items=orders,
        total=total_count,
        page=page,
        per_page=per_page,
        total_pages=total_pages,
        has_next=has_next,
        has_prev=has_prev
    )


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    audit: dict = Depends(AdminAuditLogger(action="VIEW", resource_type="order"))
):
    """
    Get details of a specific order.
    
    Only accessible to admin users.
    """
    query = select(Order).where(Order.id == order_id)
    result = await db.execute(query)
    order = result.scalar_one_or_none()
    
    if not order:
        await audit["log_audit"](
            resource_id=str(order_id),
            success=False,
            details={"error": "Order not found"}
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    # Log audit
    await audit["log_audit"](
        resource_id=str(order.id),
        details={"user_id": str(order.user_id)}
    )
    
    return order


@router.put("/{order_id}/status", response_model=OrderResponse)
async def update_order_status(
    order_id: int,
    status: OrderStatus,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    audit: dict = Depends(AdminAuditLogger(action="UPDATE_STATUS", resource_type="order"))
):
    """
    Update the status of an order.
    
    Only accessible to admin users.
    """
    query = select(Order).where(Order.id == order_id)
    result = await db.execute(query)
    order = result.scalar_one_or_none()
    
    if not order:
        await audit["log_audit"](
            resource_id=str(order_id),
            success=False,
            details={"error": "Order not found"}
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    # Update status
    old_status = order.status
    order.status = status.value
    
    # If completing the order, set completed_at timestamp
    if status == OrderStatus.COMPLETED and order.completed_at is None:
        order.completed_at = datetime.utcnow()
    
    await db.commit()
    await db.refresh(order)
    
    # Log audit
    await audit["log_audit"](
        resource_id=str(order.id),
        details={
            "old_status": old_status,
            "new_status": status.value,
            "user_id": str(order.user_id)
        }
    )
    
    return order 