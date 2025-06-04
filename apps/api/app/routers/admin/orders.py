from typing import List, Optional, Union, Dict, Any
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status, Path
from sqlalchemy import and_, or_, desc, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload
from pydantic import BaseModel, Field, validator, ValidationError
from uuid import uuid4

from app.db.session import get_db
from app.models.orders import Order, OrderStatus, OrderType
from app.models.user import User
from app.auth.admin import require_admin, get_current_admin_user, admin_permission
from app.utils.admin_audit import AdminAuditLogger
from app.models.audit import AuditLog, AuditActionType

router = APIRouter(
    prefix="/admin/orders",
    tags=["admin", "orders"],
    dependencies=[
        Depends(admin_permission("admin:orders"))
    ],  # All routes require admin orders permission
    responses={
        401: {"description": "Unauthorized"},
        403: {"description": "Permission denied"},
        422: {"description": "Validation Error"},
    },
)


# Enum validators
class OrderStatusValidator(str, Enum):
    """Valid order status values for API validation"""

    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class OrderTypeValidator(str, Enum):
    """Valid order type values for API validation"""

    BUY = "buy"
    SELL = "sell"


class AssetValidator(str, Enum):
    """Valid asset values for API validation"""

    GOLD = "gold"
    SILVER = "silver"
    PLATINUM = "platinum"
    IRT = "irt"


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
    user_name: Optional[str] = None

    class Config:
        orm_mode = True


class OrderDetailResponse(OrderResponse):
    """Detailed order data including user and transaction details."""

    transactions: Optional[List[Dict[str, Any]]] = None
    user_kyc_status: Optional[str] = None
    user_registration_date: Optional[datetime] = None
    payment_method: Optional[str] = None
    notes: Optional[str] = None


class PaginatedOrders(BaseModel):
    """Paginated list of orders."""

    items: List[OrderResponse]
    total: int
    page: int
    per_page: int
    total_pages: int
    has_next: bool
    has_prev: bool


class OrderStatusUpdate(BaseModel):
    """Request model for updating order status."""

    status: OrderStatusValidator
    notes: Optional[str] = Field(None, max_length=500)

    @validator("status")
    def status_must_be_valid(cls, v):
        """Ensure status is a valid OrderStatus value"""
        if v not in [item.value for item in OrderStatus]:
            raise ValueError(f"Invalid status: {v}")
        return v


class OrderFilterOptions(BaseModel):
    """Request model for order filtering options."""

    user_id: Optional[int] = None
    status: Optional[OrderStatusValidator] = None
    asset: Optional[AssetValidator] = None
    order_type: Optional[OrderTypeValidator] = None
    min_amount: Optional[float] = Field(None, ge=0)
    max_amount: Optional[float] = Field(None, ge=0)
    date_range: Optional[int] = Field(
        None, ge=1, le=90, description="Number of days to look back"
    )

    @validator("max_amount")
    def validate_max_amount(cls, v, values):
        if (
            v is not None
            and "min_amount" in values
            and values["min_amount"] is not None
        ):
            if v < values["min_amount"]:
                raise ValueError(
                    "max_amount must be greater than or equal to min_amount"
                )
        return v


async def log_audit(
    db: AsyncSession,
    user_id: int,
    action: AuditActionType,
    resource_type: str,
    resource_id: str,
    description: str,
):
    """Create an audit log entry."""
    audit_log = AuditLog(
        id=str(uuid4()),
        user_id=str(user_id),
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        description=description,
    )
    import hashlib

    data_to_hash = (
        f"{audit_log.id}{audit_log.user_id}{audit_log.action}"
        f"{audit_log.resource_type}{audit_log.resource_id}{audit_log.description}"
        f"{audit_log.created_at.isoformat()}"
    )
    audit_log.hash = hashlib.sha256(data_to_hash.encode()).hexdigest()
    db.add(audit_log)
    await db.commit()


@router.get("", response_model=PaginatedOrders)
async def list_orders(
    status: Optional[OrderStatusValidator] = Query(
        None, description="Filter by order status"
    ),
    user_id: Optional[int] = Query(None, description="Filter by user ID"),
    asset: Optional[AssetValidator] = Query(None, description="Filter by asset type"),
    order_type: Optional[OrderTypeValidator] = Query(
        None, description="Filter by order type (buy/sell)"
    ),
    min_amount: Optional[float] = Query(None, ge=0, description="Minimum total amount"),
    max_amount: Optional[float] = Query(None, ge=0, description="Maximum total amount"),
    from_date: Optional[datetime] = Query(None, description="Filter by start date"),
    to_date: Optional[datetime] = Query(None, description="Filter by end date"),
    date_range: Optional[int] = Query(
        None, ge=1, le=90, description="Number of days to look back"
    ),
    search: Optional[str] = Query(
        None, min_length=3, description="Search in order ID or user email"
    ),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    sort_by: str = Query("created_at", description="Field to sort by"),
    sort_dir: str = Query("desc", description="Sort direction (asc/desc)"),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="orders")),
):
    """
    List orders with comprehensive filtering and sorting options.

    Only accessible to admin users with the admin:orders permission. Returns a paginated list of orders
    that can be filtered by various criteria.
    """
    try:
        # Validate sort_by field
        valid_sort_fields = [
            "id",
            "created_at",
            "updated_at",
            "completed_at",
            "status",
            "order_type",
            "asset",
            "quantity",
            "price",
            "total_amount",
        ]
        if sort_by not in valid_sort_fields:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid sort_by field. Must be one of: {', '.join(valid_sort_fields)}",
            )

        # Validate sort_dir
        if sort_dir not in ["asc", "desc"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid sort_dir. Must be 'asc' or 'desc'",
            )

        # Create base query with joins for user information
        query = select(Order).options(joinedload(Order.user))

        # Apply filters
        filters = []

        if status:
            filters.append(Order.status == status)

        if user_id:
            filters.append(Order.user_id == user_id)

        if asset:
            filters.append(Order.asset == asset)

        if order_type:
            filters.append(Order.order_type == order_type)

        if min_amount is not None:
            filters.append(Order.total_amount >= min_amount)

        if max_amount is not None:
            if min_amount is not None and max_amount < min_amount:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="max_amount must be greater than or equal to min_amount",
                )
            filters.append(Order.total_amount <= max_amount)

        # Date filtering logic
        if date_range is not None:
            # date_range takes precedence over from_date/to_date
            from_date = datetime.utcnow() - timedelta(days=date_range)
            filters.append(Order.created_at >= from_date)
        else:
            if from_date:
                filters.append(Order.created_at >= from_date)

            if to_date:
                filters.append(Order.created_at <= to_date)

        # Search logic
        if search:
            # Assuming there's a relationship to User model with email
            search_filters = []

            # Try to convert search to an integer for ID search
            try:
                order_id = int(search)
                search_filters.append(Order.id == order_id)
            except ValueError:
                pass  # Not an integer, skip ID search

            # Search in user email
            if hasattr(Order, "user") and hasattr(Order.user, "email"):
                search_filters.append(Order.user.email.ilike(f"%{search}%"))

            if search_filters:
                filters.append(or_(*search_filters))

        # Apply all filters
        if filters:
            query = query.where(and_(*filters))

        # Calculate pagination values
        offset = (page - 1) * per_page

        # Get count for pagination
        count_query = select(func.count()).select_from(query.subquery())
        total_result = await db.execute(count_query)
        total_count = total_result.scalar_one()

        # Apply sorting
        sort_column = getattr(Order, sort_by)
        if sort_dir == "desc":
            sort_column = desc(sort_column)

        # Apply pagination and sorting, then execute query
        query = query.order_by(sort_column).offset(offset).limit(per_page)
        result = await db.execute(query)
        orders = result.scalars().all()

        # Format response with user information
        order_responses = []
        for order in orders:
            order_dict = {
                "id": order.id,
                "user_id": order.user_id,
                "order_type": order.order_type,
                "asset": order.asset,
                "quantity": order.quantity,
                "price": order.price,
                "total_amount": order.total_amount,
                "status": order.status,
                "created_at": order.created_at,
                "updated_at": order.updated_at,
                "completed_at": order.completed_at,
                "user_email": getattr(order.user, "email", None),
                "user_name": getattr(order.user, "name", None)
                or getattr(order.user, "full_name", None),
            }
            order_responses.append(order_dict)

        # Log audit using our new audit logger
        filter_details = {
            "status": status.value if status else None,
            "user_id": user_id,
            "asset": asset.value if asset else None,
            "order_type": order_type.value if order_type else None,
            "min_amount": min_amount,
            "max_amount": max_amount,
            "from_date": from_date.isoformat() if from_date else None,
            "to_date": to_date.isoformat() if to_date else None,
            "date_range": date_range,
            "search": search,
            "page": page,
            "per_page": per_page,
            "sort_by": sort_by,
            "sort_dir": sort_dir,
            "results_count": len(order_responses),
        }
        await audit["log_audit"](details=filter_details)

        # Calculate pagination metadata
        total_pages = (total_count + per_page - 1) // per_page if total_count > 0 else 0
        has_next = page < total_pages
        has_prev = page > 1

        # Return paginated response
        return PaginatedOrders(
            items=order_responses,
            total=total_count,
            page=page,
            per_page=per_page,
            total_pages=total_pages,
            has_next=has_next,
            has_prev=has_prev,
        )

    except ValidationError as e:
        await audit["log_audit"](success=False, details={"validation_error": str(e)})
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Validation error: {str(e)}",
        )
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        await audit["log_audit"](success=False, details={"error": str(e)})
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving orders: {str(e)}",
        )


@router.get("/{order_id}", response_model=OrderDetailResponse)
async def get_order(
    order_id: int = Path(..., gt=0, description="Order ID to retrieve"),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    audit: dict = Depends(AdminAuditLogger(action="VIEW", resource_type="order")),
):
    """
    Get detailed information about a specific order.

    Only accessible to admin users with the admin:orders permission.
    """
    try:
        # Query with joins to related data
        query = (
            select(Order)
            .options(joinedload(Order.user), joinedload(Order.transactions))
            .where(Order.id == order_id)
        )

        result = await db.execute(query)
        order = result.scalar_one_or_none()

        if not order:
            await audit["log_audit"](
                resource_id=str(order_id),
                success=False,
                details={"error": "Order not found"},
            )
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
            )

        # Build detailed response
        order_dict = {
            "id": order.id,
            "user_id": order.user_id,
            "order_type": order.order_type,
            "asset": order.asset,
            "quantity": order.quantity,
            "price": order.price,
            "total_amount": order.total_amount,
            "status": order.status,
            "created_at": order.created_at,
            "updated_at": order.updated_at,
            "completed_at": order.completed_at,
            "user_email": getattr(order.user, "email", None),
            "user_name": getattr(order.user, "name", None)
            or getattr(order.user, "full_name", None),
            "user_kyc_status": getattr(order.user, "kyc_status", None),
            "user_registration_date": getattr(order.user, "created_at", None),
            "payment_method": getattr(order, "payment_method", None),
            "notes": getattr(order, "notes", None),
            "transactions": (
                [
                    {
                        "id": tx.id,
                        "amount": tx.amount,
                        "status": tx.status,
                        "created_at": tx.created_at,
                    }
                    for tx in getattr(order, "transactions", [])
                ]
                if hasattr(order, "transactions")
                else None
            ),
        }

        # Log audit
        await audit["log_audit"](
            resource_id=str(order.id), details={"user_id": str(order.user_id)}
        )

        return order_dict

    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        await audit["log_audit"](
            resource_id=str(order_id), success=False, details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving order details: {str(e)}",
        )


@router.put("/{order_id}/status", response_model=OrderResponse)
async def update_order_status(
    order_id: int = Path(..., gt=0, description="Order ID to update"),
    status_update: OrderStatusUpdate = None,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    audit: dict = Depends(
        AdminAuditLogger(action="UPDATE_STATUS", resource_type="order")
    ),
):
    """
    Update the status of an order.

    Only accessible to admin users with the admin:orders permission.
    """
    try:
        # Validate status update payload
        if not status_update:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Status update data is required",
            )

        # Get the order with current state
        query = select(Order).where(Order.id == order_id)
        result = await db.execute(query)
        order = result.scalar_one_or_none()

        if not order:
            await audit["log_audit"](
                resource_id=str(order_id),
                success=False,
                details={"error": "Order not found"},
            )
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
            )

        # Validate status transitions
        # Only allow certain status transitions based on current status
        valid_transitions = {
            OrderStatus.PENDING.value: [
                OrderStatus.PROCESSING.value,
                OrderStatus.CANCELLED.value,
            ],
            OrderStatus.PROCESSING.value: [
                OrderStatus.COMPLETED.value,
                OrderStatus.FAILED.value,
            ],
            OrderStatus.COMPLETED.value: [],  # Terminal state, no valid transitions
            OrderStatus.FAILED.value: [OrderStatus.PROCESSING.value],  # Allow retrying
            OrderStatus.CANCELLED.value: [],  # Terminal state, no valid transitions
        }

        current_status = order.status
        new_status = status_update.status

        if new_status not in valid_transitions.get(current_status, []):
            await audit["log_audit"](
                resource_id=str(order_id),
                success=False,
                details={
                    "error": f"Invalid status transition from {current_status} to {new_status}",
                    "valid_transitions": valid_transitions.get(current_status, []),
                },
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot change status from {current_status} to {new_status}. Valid transitions: {valid_transitions.get(current_status, [])}",
            )

        # Update status
        old_status = order.status
        order.status = new_status

        # Add notes if provided
        if status_update.notes:
            order.notes = status_update.notes

        # If completing the order, set completed_at timestamp
        if new_status == OrderStatus.COMPLETED.value and order.completed_at is None:
            order.completed_at = datetime.utcnow()

        # Commit changes
        await db.commit()
        await db.refresh(order)

        # Log audit
        await audit["log_audit"](
            resource_id=str(order.id),
            details={
                "old_status": old_status,
                "new_status": new_status,
                "user_id": str(order.user_id),
                "notes": status_update.notes,
            },
        )

        return order

    except ValidationError as e:
        await audit["log_audit"](
            resource_id=str(order_id),
            success=False,
            details={"validation_error": str(e)},
        )
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Validation error: {str(e)}",
        )
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        await audit["log_audit"](
            resource_id=str(order_id), success=False, details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error updating order status: {str(e)}",
        )


@router.post("/export", response_model=dict)
async def export_orders(
    filter_options: OrderFilterOptions,
    export_format: str = Query("csv", description="Export format (csv or excel)"),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
    audit: dict = Depends(AdminAuditLogger(action="EXPORT", resource_type="orders")),
):
    """
    Export filtered orders to CSV or Excel.

    Only accessible to admin users with the admin:orders permission.
    """
    try:
        # Validate export format
        if export_format not in ["csv", "excel"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Export format must be 'csv' or 'excel'",
            )

        # Build query with filters
        query = select(Order).options(joinedload(Order.user))

        # Apply filters
        filters = []

        if filter_options.status:
            filters.append(Order.status == filter_options.status)

        if filter_options.user_id:
            filters.append(Order.user_id == filter_options.user_id)

        if filter_options.asset:
            filters.append(Order.asset == filter_options.asset)

        if filter_options.order_type:
            filters.append(Order.order_type == filter_options.order_type)

        if filter_options.min_amount is not None:
            filters.append(Order.total_amount >= filter_options.min_amount)

        if filter_options.max_amount is not None:
            filters.append(Order.total_amount <= filter_options.max_amount)

        if filter_options.date_range is not None:
            from_date = datetime.utcnow() - timedelta(days=filter_options.date_range)
            filters.append(Order.created_at >= from_date)

        # Apply all filters
        if filters:
            query = query.where(and_(*filters))

        # Execute query - limit to reasonable export size
        query = query.order_by(desc(Order.created_at)).limit(10000)
        result = await db.execute(query)
        orders = result.scalars().all()

        export_id = str(uuid4())
        export_dir = settings.PATHS.BASE_DIR / "exports"
        export_dir.mkdir(parents=True, exist_ok=True)
        file_path = export_dir / f"orders_{export_id}.csv"

        import csv

        fieldnames = [
            "id",
            "user_id",
            "order_type",
            "asset",
            "quantity",
            "price",
            "total_amount",
            "status",
            "created_at",
        ]

        with open(file_path, "w", newline="", encoding="utf-8") as csvfile:
            writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
            writer.writeheader()
            for order in orders:
                writer.writerow(
                    {
                        "id": order.id,
                        "user_id": order.user_id,
                        "order_type": order.order_type,
                        "asset": order.asset,
                        "quantity": order.quantity,
                        "price": order.price,
                        "total_amount": order.total_amount,
                        "status": order.status,
                        "created_at": order.created_at.isoformat(),
                    }
                )

        await audit["log_audit"](
            details={
                "filter_options": filter_options.dict(),
                "export_format": export_format,
                "record_count": len(orders),
                "export_id": export_id,
                "file_path": str(file_path),
            }
        )

        return {
            "success": True,
            "export_id": export_id,
            "record_count": len(orders),
            "format": export_format,
            "download_url": f"/api/admin/orders/download/{export_id}",
            "expires_at": (datetime.utcnow() + timedelta(days=1)).isoformat(),
        }

    except ValidationError as e:
        await audit["log_audit"](success=False, details={"validation_error": str(e)})
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Validation error: {str(e)}",
        )
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        await audit["log_audit"](success=False, details={"error": str(e)})
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error exporting orders: {str(e)}",
        )
