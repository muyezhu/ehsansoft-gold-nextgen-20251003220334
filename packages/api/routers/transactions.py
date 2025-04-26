"""
Transaction History API Router

This module provides API endpoints for querying transaction history
across database shards.
"""
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Path, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, validator
from sqlalchemy.orm import Session

from database.db import get_db
from database.transaction_router import get_transaction_router, TransactionRouter
from auth.auth_utils import get_current_user
from models.user import User


router = APIRouter(
    prefix="/api/v1/transactions",
    tags=["transactions"],
)


class TransactionCreate(BaseModel):
    """Request model for creating a transaction."""
    user_id: int
    amount: float = Field(..., gt=0)
    transaction_type: str
    transaction_date: datetime
    description: Optional[str] = None
    reference_id: Optional[str] = None
    status: str
    metadata: Optional[Dict[str, Any]] = None


class TransactionResponse(BaseModel):
    """Response model for a transaction."""
    id: int
    user_id: int
    amount: float
    transaction_type: str
    transaction_date: datetime
    description: Optional[str] = None
    reference_id: Optional[str] = None
    status: str
    metadata: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


class TransactionListResponse(BaseModel):
    """Response model for a list of transactions."""
    items: List[TransactionResponse]
    total: int
    page: int
    page_size: int
    

@router.get("", response_model=TransactionListResponse)
async def list_transactions(
    user: User = Depends(get_current_user),
    transaction_router: TransactionRouter = Depends(get_transaction_router),
    db: Session = Depends(get_db),
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    transaction_type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100)
):
    """
    List transactions with filtering options.
    
    Queries across sharded transaction tables based on date range.
    """
    # Calculate offset from page and page_size
    offset = (page - 1) * page_size
    
    # Only allow users to see their own transactions (admins can override)
    user_id = user.id
    
    # Get transactions from the router
    transactions = await transaction_router.get_transactions(
        session=db,
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        transaction_type=transaction_type,
        status=status,
        limit=page_size,
        offset=offset
    )
    
    # Get total count for pagination
    total = await transaction_router.get_transaction_count(
        session=db,
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        transaction_type=transaction_type,
        status=status
    )
    
    return {
        "items": transactions,
        "total": total,
        "page": page,
        "page_size": page_size
    }


@router.get("/{transaction_id}", response_model=TransactionResponse)
async def get_transaction(
    transaction_id: int = Path(..., ge=1),
    user: User = Depends(get_current_user),
    transaction_router: TransactionRouter = Depends(get_transaction_router),
    db: Session = Depends(get_db)
):
    """
    Get a single transaction by ID.
    
    Searches across all shards to find the transaction.
    """
    # Get transaction from router
    transaction = await transaction_router.get_transaction_by_id(
        session=db,
        transaction_id=transaction_id
    )
    
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Check if user has permission to view this transaction
    if transaction.get("user_id") != user.id and not user.is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to view this transaction")
    
    return transaction


@router.post("", response_model=TransactionResponse)
async def create_transaction(
    transaction_data: TransactionCreate,
    user: User = Depends(get_current_user),
    transaction_router: TransactionRouter = Depends(get_transaction_router),
    db: Session = Depends(get_db)
):
    """
    Create a new transaction.
    
    The transaction will be routed to the appropriate shard based on date.
    """
    # Only allow users to create transactions for themselves (admins can override)
    if transaction_data.user_id != user.id and not user.is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to create transactions for other users")
    
    try:
        # Convert Pydantic model to dict
        transaction_dict = transaction_data.dict()
        
        # Create transaction using router
        created_transaction = await transaction_router.create_transaction(
            session=db,
            transaction_data=transaction_dict
        )
        
        return created_transaction
    
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create transaction: {str(e)}")


@router.get("/types", response_model=List[str])
async def get_transaction_types(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all available transaction types."""
    # Query distinct transaction types from the main table
    from sqlalchemy import text
    result = db.execute(text("SELECT DISTINCT transaction_type FROM transactions"))
    
    # Extract transaction types
    types = [row[0] for row in result]
    
    return types


@router.get("/stats/monthly", response_model=List[Dict[str, Any]])
async def get_monthly_stats(
    user: User = Depends(get_current_user),
    transaction_router: TransactionRouter = Depends(get_transaction_router),
    db: Session = Depends(get_db),
    months: int = Query(12, ge=1, le=36),
    transaction_type: Optional[str] = None
):
    """
    Get monthly transaction statistics.
    
    Returns monthly totals for the specified number of months.
    """
    # Only admins can see stats for all users
    user_id = None if user.is_admin else user.id
    
    # Calculate date range
    end_date = datetime.utcnow().replace(day=1)
    start_date = end_date - timedelta(days=30 * months)
    
    # Query stats from database
    from sqlalchemy import text
    
    # Determine which shards to query
    shards = transaction_router.shard_manager.get_shards_for_date_range(start_date, end_date)
    
    if not shards:
        return []
    
    # Build query conditions
    conditions = []
    params: Dict[str, Any] = {}
    
    if user_id is not None:
        conditions.append("user_id = :user_id")
        params["user_id"] = user_id
    
    if transaction_type is not None:
        conditions.append("transaction_type = :transaction_type")
        params["transaction_type"] = transaction_type
    
    where_clause = " AND ".join(conditions) if conditions else "1=1"
    
    # Query monthly stats across shards
    monthly_stats = []
    
    with db.connection() as connection:
        for shard in shards:
            # Query monthly totals for this shard
            query = text(f"""
                SELECT
                    date_trunc('month', transaction_date) as month,
                    transaction_type,
                    COUNT(*) as count,
                    SUM(amount) as total_amount
                FROM {shard.name}
                WHERE {where_clause}
                    AND transaction_date >= :start_date
                    AND transaction_date < :end_date
                GROUP BY date_trunc('month', transaction_date), transaction_type
                ORDER BY month DESC
            """)
            
            query_params = {
                **params,
                "start_date": start_date,
                "end_date": end_date
            }
            
            result = connection.execute(query, query_params)
            
            for row in result:
                monthly_stats.append({
                    "month": row.month.isoformat(),
                    "transaction_type": row.transaction_type,
                    "count": row.count,
                    "total_amount": float(row.total_amount)
                })
    
    # Combine results by month and transaction_type
    combined_stats = {}
    
    for stat in monthly_stats:
        key = f"{stat['month']}_{stat['transaction_type']}"
        
        if key in combined_stats:
            combined_stats[key]["count"] += stat["count"]
            combined_stats[key]["total_amount"] += stat["total_amount"]
        else:
            combined_stats[key] = stat
    
    # Convert back to list and sort by month (newest first)
    result = list(combined_stats.values())
    result.sort(key=lambda x: x["month"], reverse=True)
    
    return result


@router.get("/admin/shards/info", response_model=List[Dict[str, Any]])
async def get_shard_info(
    user: User = Depends(get_current_user),
    transaction_router: TransactionRouter = Depends(get_transaction_router)
):
    """
    Get information about transaction shards.
    
    Admin only endpoint.
    """
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Get shard statistics from manager
    stats = transaction_router.shard_manager.get_shard_statistics()
    
    return stats 