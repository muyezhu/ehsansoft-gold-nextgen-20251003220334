"""
Auto Order Router

This module provides endpoints for managing automatic recurring orders.
"""

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from typing import Dict, List, Optional
from pydantic import BaseModel, condecimal, validator
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timedelta
from decimal import Decimal

from app.db.session import get_db
from app.services.auth import get_current_user
from app.models.user import User
from app.models.auto_order import AutoOrder, RecurrenceType, AutoOrderStatus
from app.services.auto_order import (
    schedule_auto_order, 
    cancel_auto_order, 
    get_user_auto_orders,
    is_scheduler_enabled,
    enable_scheduler,
    disable_scheduler
)

router = APIRouter(
    prefix="/auto-orders",
    tags=["auto-orders"],
    responses={404: {"description": "Not found"}}
)

# Request and response models
class AutoOrderRequest(BaseModel):
    """Request model for creating an auto order."""
    asset: str
    amount: condecimal(gt=0)
    recurrence_type: RecurrenceType
    currency: str = "IRT"
    start_date: Optional[datetime] = None
    
    @validator('amount')
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError('Amount must be greater than 0')
        return v

class AutoOrderResponse(BaseModel):
    """Response model for auto order data."""
    id: str
    asset: str
    amount: Decimal
    recurrence_type: str
    currency: str
    status: str
    created_at: datetime
    next_execution_date: datetime
    last_execution_date: Optional[datetime] = None

class AutoOrderStatusResponse(BaseModel):
    """Response for scheduler status."""
    scheduler_enabled: bool
    last_run: Optional[str] = None

@router.post("", response_model=AutoOrderResponse)
async def create_auto_order(
    order_request: AutoOrderRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new automatic recurring order.
    
    This endpoint allows users to set up recurring buy orders for assets.
    
    Args:
        order_request: Auto order details
        current_user: Authenticated user
        db: Database session
        
    Returns:
        Created auto order
    """
    if not await is_scheduler_enabled():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Auto order scheduler is currently disabled. Please try again later."
        )
    
    # Check if user has completed KYC
    if not current_user.has_completed_kyc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must complete identity verification before setting up automatic orders"
        )
    
    try:
        # Schedule the auto order
        auto_order = await schedule_auto_order(
            db=db,
            user_id=str(current_user.id),
            asset=order_request.asset,
            amount=order_request.amount,
            recurrence_type=order_request.recurrence_type,
            currency=order_request.currency,
            start_date=order_request.start_date
        )
        
        # Convert to response model
        return AutoOrderResponse(
            id=auto_order.id,
            asset=auto_order.asset,
            amount=Decimal(str(auto_order.amount)),
            recurrence_type=auto_order.recurrence_type.value,
            currency=auto_order.currency.value,
            status=auto_order.status.value,
            created_at=auto_order.created_at,
            next_execution_date=auto_order.next_execution_date,
            last_execution_date=auto_order.last_execution_date
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create auto order: {str(e)}"
        )

@router.get("", response_model=List[AutoOrderResponse])
async def list_auto_orders(
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    List all auto orders for the current user.
    
    Args:
        status: Optional filter by order status
        current_user: Authenticated user
        db: Database session
        
    Returns:
        List of auto orders
    """
    # Get auto orders for the user
    auto_orders = await get_user_auto_orders(db, str(current_user.id))
    
    # Filter by status if provided
    if status:
        try:
            status_enum = AutoOrderStatus(status)
            auto_orders = [o for o in auto_orders if o.status == status_enum]
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {status}"
            )
    
    # Convert to response models
    return [
        AutoOrderResponse(
            id=order.id,
            asset=order.asset,
            amount=Decimal(str(order.amount)),
            recurrence_type=order.recurrence_type.value,
            currency=order.currency.value,
            status=order.status.value,
            created_at=order.created_at,
            next_execution_date=order.next_execution_date,
            last_execution_date=order.last_execution_date
        )
        for order in auto_orders
    ]

@router.delete("/{auto_order_id}", response_model=Dict[str, bool])
async def delete_auto_order(
    auto_order_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Cancel an existing auto order.
    
    Args:
        auto_order_id: ID of the auto order to cancel
        current_user: Authenticated user
        db: Database session
        
    Returns:
        Success status
    """
    success = await cancel_auto_order(db, auto_order_id, str(current_user.id))
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auto order not found or you don't have permission to cancel it"
        )
    
    return {"success": True}

@router.get("/status", response_model=AutoOrderStatusResponse)
async def get_scheduler_status(
    current_user: User = Depends(get_current_user)
):
    """
    Get status of the auto order scheduler.
    
    Args:
        current_user: Authenticated user
        
    Returns:
        Scheduler status
    """
    # Check if user is a superuser for this endpoint
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can view scheduler status"
        )
    
    from app.core.redis import get_redis_client
    redis_client = await get_redis_client()
    
    # Get scheduler enabled status
    enabled = await is_scheduler_enabled()
    
    # Get last run time
    last_run = await redis_client.get("auto_orders:last_run")
    
    return AutoOrderStatusResponse(
        scheduler_enabled=enabled,
        last_run=last_run.decode("utf-8") if last_run else None
    )

@router.post("/enable", response_model=Dict[str, bool])
async def enable_auto_orders(
    current_user: User = Depends(get_current_user)
):
    """
    Enable the auto order scheduler.
    
    Args:
        current_user: Authenticated user
        
    Returns:
        Success status
    """
    # Check if user is a superuser for this endpoint
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can enable the scheduler"
        )
    
    await enable_scheduler()
    return {"success": True}

@router.post("/disable", response_model=Dict[str, bool])
async def disable_auto_orders(
    current_user: User = Depends(get_current_user)
):
    """
    Disable the auto order scheduler.
    
    Args:
        current_user: Authenticated user
        
    Returns:
        Success status
    """
    # Check if user is a superuser for this endpoint
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can disable the scheduler"
        )
    
    await disable_scheduler()
    return {"success": True} 