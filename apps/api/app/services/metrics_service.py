"""
Metrics Service

This service manages the collection and update of business KPI metrics.
It provides methods to record transaction metrics, user activity metrics,
and system health metrics.
"""

import logging
import time
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List

from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.custom_metrics import (
    record_transaction,
    record_auth_attempt,
    update_active_users,
    record_new_user,
    update_service_health
)
from app.db.session import get_async_session_context
from app.models.user import User
from app.models.transaction import Transaction

# Configure logger
logger = logging.getLogger(__name__)


async def record_transaction_metrics(
    transaction_type: str,
    currency: str,
    status: str,
    amount: float,
    user_id: Optional[int] = None
) -> None:
    """
    Record metrics for a transaction.
    
    Args:
        transaction_type: Type of transaction (e.g., "buy", "sell", "deposit", "withdraw")
        currency: Currency code
        status: Transaction status
        amount: Transaction amount
        user_id: Optional user ID for user-specific metrics
    """
    # Record the transaction in Prometheus metrics
    record_transaction(
        txn_type=transaction_type,
        currency=currency,
        status=status,
        amount=amount
    )
    
    logger.debug(
        f"Recorded transaction metrics: type={transaction_type}, "
        f"currency={currency}, status={status}, amount={amount}"
    )


async def record_login_metrics(success: bool, method: str = "password") -> None:
    """
    Record metrics for a login attempt.
    
    Args:
        success: Whether the login was successful
        method: Authentication method used
    """
    record_auth_attempt(success=success, method=method)
    
    logger.debug(f"Recorded login metrics: success={success}, method={method}")


async def update_user_activity_metrics() -> None:
    """
    Update user activity metrics by querying the database.
    This should be called periodically from a scheduled task.
    """
    try:
        async with get_async_session_context() as session:
            # Calculate active users for different time periods
            now = datetime.utcnow()
            
            # Daily active users (last 24 hours)
            daily_active = await _count_active_users(session, now - timedelta(days=1))
            update_active_users("daily", daily_active)
            
            # Weekly active users (last 7 days)
            weekly_active = await _count_active_users(session, now - timedelta(days=7))
            update_active_users("weekly", weekly_active)
            
            # Monthly active users (last 30 days)
            monthly_active = await _count_active_users(session, now - timedelta(days=30))
            update_active_users("monthly", monthly_active)
            
            logger.info(
                f"Updated user activity metrics: daily={daily_active}, "
                f"weekly={weekly_active}, monthly={monthly_active}"
            )
    except Exception as e:
        logger.error(f"Error updating user activity metrics: {e}")


async def _count_active_users(session: AsyncSession, since: datetime) -> int:
    """
    Count active users who have made transactions since a given date.
    
    Args:
        session: Database session
        since: Date to count from
        
    Returns:
        Count of active users
    """
    result = await session.execute(
        select(func.count(func.distinct(Transaction.user_id)))
        .where(Transaction.created_at >= since)
    )
    return result.scalar() or 0


async def check_service_health() -> Dict[str, bool]:
    """
    Check the health of critical services and update metrics.
    This should be called periodically from a scheduled task.
    
    Returns:
        Dictionary of service health status
    """
    health_status = {}
    
    try:
        # Check database health
        db_healthy = await _check_database_health()
        health_status["database"] = db_healthy
        update_service_health("database", db_healthy)
        
        # Check Redis health (assuming Redis connection is available)
        redis_healthy = await _check_redis_health()
        health_status["redis"] = redis_healthy
        update_service_health("redis", redis_healthy)
        
        # Add more service health checks as needed
        
        logger.info(f"Updated service health metrics: {health_status}")
        return health_status
    
    except Exception as e:
        logger.error(f"Error checking service health: {e}")
        return {"error": False}


async def _check_database_health() -> bool:
    """
    Check if the database is responsive.
    
    Returns:
        True if database is healthy, False otherwise
    """
    try:
        async with get_async_session_context() as session:
            # Execute a simple query to check database connectivity
            result = await session.execute(text("SELECT 1"))
            return result.scalar() == 1
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        return False


async def _check_redis_health() -> bool:
    """
    Check if Redis is responsive.
    
    Returns:
        True if Redis is healthy, False otherwise
    """
    try:
        # Import Redis client here to avoid circular imports
        from app.core.redis import get_redis_client
        
        redis = await get_redis_client()
        result = await redis.ping()
        return result
    except Exception as e:
        logger.error(f"Redis health check failed: {e}")
        return False 