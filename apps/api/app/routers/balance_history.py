"""
Router for balance history endpoints.
Provides APIs to fetch historical balance data and analytics using TimescaleDB.
"""
import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session

from app.database import get_session
from app.services.balance_snapshots import BalanceSnapshotService
from app.services.auth import get_current_user
from app.models.user import User

# Configure logger
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(
    prefix="/balance-history",
    tags=["balance-history"],
    responses={404: {"description": "Not found"}},
)


@router.get("/")
async def get_balance_history(
    start_date: datetime = Query(default_factory=lambda: datetime.utcnow() - timedelta(days=30)),
    end_date: Optional[datetime] = Query(default=None),
    wallet_id: Optional[str] = Query(None),
    interval: str = Query("1 day", description="Time bucket interval (e.g., '1 hour', '1 day', '1 week')"),
    current_user: User = Depends(get_current_user),
    snapshot_service: BalanceSnapshotService = Depends()
) -> List[Dict[str, Any]]:
    """
    Get historical balance data for the authenticated user.
    
    Args:
        start_date: Start date for history (default: 30 days ago)
        end_date: End date for history (default: now)
        wallet_id: Optional wallet ID to filter by
        interval: Time bucket interval (e.g., '1 hour', '1 day', '1 week')
        current_user: Authenticated user from token
        snapshot_service: Balance snapshot service
        
    Returns:
        List of balance history points
    """
    try:
        return await snapshot_service.get_user_balance_history(
            user_id=current_user.id,
            start_date=start_date,
            end_date=end_date,
            wallet_id=wallet_id,
            interval=interval
        )
    except Exception as e:
        logger.error(f"Error in get_balance_history: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/daily-summary")
async def get_daily_balance_summary(
    days: int = Query(30, description="Number of days to look back"),
    wallet_id: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    snapshot_service: BalanceSnapshotService = Depends()
) -> List[Dict[str, Any]]:
    """
    Get daily balance summary for the authenticated user.
    Uses the continuous aggregate view for efficient queries.
    
    Args:
        days: Number of days to look back
        wallet_id: Optional wallet ID to filter by
        current_user: Authenticated user from token
        snapshot_service: Balance snapshot service
        
    Returns:
        List of daily balance summaries
    """
    try:
        summaries = await snapshot_service.get_daily_balance_summary(
            user_id=current_user.id,
            days=days,
            wallet_id=wallet_id
        )
        
        # Convert SQLModel objects to dictionaries
        return [
            {
                "day": summary.day,
                "user_id": summary.user_id,
                "wallet_id": summary.wallet_id,
                "avg_balance": float(summary.avg_balance),
                "min_balance": float(summary.min_balance),
                "max_balance": float(summary.max_balance),
                "end_balance": float(summary.end_balance)
            }
            for summary in summaries
        ]
    except Exception as e:
        logger.error(f"Error in get_daily_balance_summary: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# Admin endpoints
@router.get("/admin/snapshots/{user_id}")
async def admin_get_user_balance_history(
    user_id: str,
    start_date: datetime = Query(default_factory=lambda: datetime.utcnow() - timedelta(days=30)),
    end_date: Optional[datetime] = Query(default=None),
    wallet_id: Optional[str] = Query(None),
    interval: str = Query("1 day"),
    current_user: User = Depends(get_current_user),
    snapshot_service: BalanceSnapshotService = Depends()
) -> List[Dict[str, Any]]:
    """
    Admin endpoint to get balance history for any user.
    Requires admin role.
    
    Args:
        user_id: ID of the user to fetch history for
        start_date: Start date for history
        end_date: End date for history
        wallet_id: Optional wallet ID to filter by
        interval: Time bucket interval
        current_user: Authenticated admin user
        snapshot_service: Balance snapshot service
        
    Returns:
        List of balance history points
    """
    # Check if current user is admin
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to access this resource")
    
    try:
        return await snapshot_service.get_user_balance_history(
            user_id=user_id,
            start_date=start_date,
            end_date=end_date,
            wallet_id=wallet_id,
            interval=interval
        )
    except Exception as e:
        logger.error(f"Error in admin_get_user_balance_history: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e)) 