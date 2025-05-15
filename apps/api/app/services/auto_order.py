"""
Automatic Order Service

This module provides functionality for scheduling recurring buy orders
and processing them at the scheduled time.
"""

import asyncio
import logging
import json
from datetime import datetime, time, timedelta
from decimal import Decimal
from typing import Dict, List, Optional, Tuple
from enum import Enum
import uuid

from fastapi import Depends, HTTPException, status
from pydantic import BaseModel, Field, validator
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, and_

from app.db.session import get_db
from app.core.config import settings
from app.core.redis import get_redis_client, RedisChannel
from app.models.wallet import Wallet, WalletTransaction, TransactionDirection, TransactionStatus, CurrencyType
from app.models.orders import Order, OrderStatus, OrderType
from app.models.user import User
from app.services.wallet import debit_wallet_with_advisory_lock
from app.services.pricing import get_current_price
from app.services.ledger import post_entry, AccountType
from app.services.notification import send_notification
from app.models.auto_order import AutoOrder, RecurrenceType, AutoOrderStatus

# Configure logging
logger = logging.getLogger(__name__)

# Redis keys
AUTO_ORDER_QUEUE = "auto_orders:pending"
AUTO_ORDER_LAST_RUN = "auto_orders:last_run"
AUTO_ORDER_ENABLED = "auto_orders:enabled"

# Constants
DEFAULT_PRICE_BUFFER_PERCENT = 2.5  # Add 2.5% to current price as a buffer


class AutoOrderExecution(BaseModel):
    """Model for auto order execution data."""
    auto_order_id: str
    user_id: str
    asset: str
    amount: Decimal
    recurrence_type: RecurrenceType
    next_execution_date: datetime
    currency: CurrencyType = CurrencyType.IRT
    reference_id: Optional[str] = None
    
    @validator('amount')
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError('Amount must be greater than 0')
        return v


async def is_scheduler_enabled() -> bool:
    """Check if the auto order scheduler is enabled."""
    redis_client = await get_redis_client()
    enabled = await redis_client.get(AUTO_ORDER_ENABLED)
    return enabled == "1"


async def enable_scheduler() -> None:
    """Enable the auto order scheduler."""
    redis_client = await get_redis_client()
    await redis_client.set(AUTO_ORDER_ENABLED, "1")
    
    # Publish event to system events channel
    await redis_client.publish(
        RedisChannel.SYSTEM_EVENTS, 
        json.dumps({
            "event": "auto_order_scheduler_enabled",
            "timestamp": datetime.utcnow().isoformat()
        })
    )
    
    logger.info("Auto order scheduler enabled")


async def disable_scheduler() -> None:
    """Disable the auto order scheduler."""
    redis_client = await get_redis_client()
    await redis_client.set(AUTO_ORDER_ENABLED, "0")
    
    # Publish event to system events channel
    await redis_client.publish(
        RedisChannel.SYSTEM_EVENTS, 
        json.dumps({
            "event": "auto_order_scheduler_disabled",
            "timestamp": datetime.utcnow().isoformat()
        })
    )
    
    logger.info("Auto order scheduler disabled")


async def get_due_auto_orders(db: AsyncSession) -> List[AutoOrder]:
    """
    Get all auto orders that are due for execution.
    
    Args:
        db: Database session
        
    Returns:
        List of auto orders due for execution
    """
    # Only process orders if scheduler is enabled
    if not await is_scheduler_enabled():
        logger.info("Auto order scheduler is disabled, skipping execution")
        return []
    
    now = datetime.utcnow()
    
    # Query for active auto orders that are due
    stmt = select(AutoOrder).where(
        and_(
            AutoOrder.status == AutoOrderStatus.ACTIVE,
            AutoOrder.next_execution_date <= now
        )
    )
    
    result = await db.execute(stmt)
    auto_orders = result.scalars().all()
    
    logger.info(f"Found {len(auto_orders)} auto orders due for execution")
    return auto_orders


async def update_next_execution_date(auto_order: AutoOrder) -> datetime:
    """
    Calculate and update the next execution date for an auto order.
    
    Args:
        auto_order: The auto order to update
        
    Returns:
        The new next execution date
    """
    now = datetime.utcnow()
    
    if auto_order.recurrence_type == RecurrenceType.DAILY:
        next_date = now + timedelta(days=1)
    elif auto_order.recurrence_type == RecurrenceType.WEEKLY:
        next_date = now + timedelta(weeks=1)
    elif auto_order.recurrence_type == RecurrenceType.MONTHLY:
        # Add one month (approximately)
        if now.month == 12:
            next_date = now.replace(year=now.year + 1, month=1)
        else:
            next_date = now.replace(month=now.month + 1)
    else:
        # Default to weekly if unknown
        next_date = now + timedelta(weeks=1)
    
    # Update the auto order
    auto_order.next_execution_date = next_date
    auto_order.last_execution_date = now
    
    logger.info(f"Updated auto order {auto_order.id} next execution date to {next_date}")
    return next_date


async def execute_auto_order(db: AsyncSession, auto_order: AutoOrder) -> Tuple[bool, Optional[str], Optional[str]]:
    """
    Execute an auto order by creating a real order.
    
    Args:
        db: Database session
        auto_order: The auto order to execute
        
    Returns:
        Tuple of (success, order_id, error_message)
    """
    try:
        # Get the user
        stmt = select(User).where(User.id == int(auto_order.user_id))
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()
        
        if not user:
            logger.error(f"User {auto_order.user_id} not found for auto order {auto_order.id}")
            return False, None, f"User {auto_order.user_id} not found"
        
        # Get the user's wallet
        stmt = select(Wallet).where(
            and_(
                Wallet.user_id == int(auto_order.user_id),
                Wallet.currency == auto_order.currency
            )
        )
        result = await db.execute(stmt)
        wallet = result.scalar_one_or_none()
        
        if not wallet:
            logger.error(f"Wallet not found for user {auto_order.user_id} and currency {auto_order.currency}")
            return False, None, f"Wallet not found for currency {auto_order.currency}"
        
        # Get current asset price
        current_price = await get_current_price(auto_order.asset)
        if not current_price:
            logger.error(f"Failed to get current price for {auto_order.asset}")
            return False, None, f"Failed to get current price for {auto_order.asset}"
        
        # Add a small buffer to ensure the order executes even if price moves slightly
        price_with_buffer = current_price * (1 + DEFAULT_PRICE_BUFFER_PERCENT / 100)
        
        # Calculate the total amount needed
        total_amount = auto_order.amount * Decimal(str(price_with_buffer))
        
        # Check if user has sufficient balance
        if wallet.balance < float(total_amount):
            logger.error(f"Insufficient balance for auto order {auto_order.id}. Required: {total_amount}, Available: {wallet.balance}")
            
            # Send notification to user
            await send_notification(
                user_id=str(user.id),
                title="Auto Order Failed - Insufficient Funds",
                message=f"Your scheduled purchase of {auto_order.amount} {auto_order.asset} could not be completed due to insufficient funds. Please add funds to your wallet.",
                data={
                    "auto_order_id": auto_order.id,
                    "type": "auto_order",
                    "status": "failed",
                    "reason": "insufficient_funds"
                }
            )
            
            return False, None, f"Insufficient balance. Required: {total_amount}, Available: {wallet.balance}"
        
        # Generate order ID
        order_id = str(uuid.uuid4())
        
        # Debit the wallet with advisory lock to prevent race conditions
        debit_result = await debit_wallet_with_advisory_lock(
            db=db,
            wallet_id=wallet.id,
            amount=float(total_amount),
            description=f"Auto order: {auto_order.amount} {auto_order.asset}",
            reference_id=order_id,
            reference_type="auto_order",
            user_id=auto_order.user_id
        )
        
        if not debit_result:
            logger.error(f"Failed to debit wallet for auto order {auto_order.id}")
            return False, None, "Failed to debit wallet"
        
        # Create the order
        order = Order(
            id=order_id,
            user_id=auto_order.user_id,
            asset=auto_order.asset,
            type=OrderType.BUY,
            amount=float(auto_order.amount),
            price=float(price_with_buffer),
            total=float(total_amount),
            status=OrderStatus.COMPLETED,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
            completed_at=datetime.utcnow(),
            currency=auto_order.currency,
            reference_id=auto_order.id,
            reference_type="auto_order"
        )
        
        db.add(order)
        
        # Add ledger entries
        await post_entry(
            db=db,
            transaction_id=order_id,
            from_account=AccountType.USER_WALLET,
            to_account=AccountType.VAULT,
            amount=float(total_amount),
            currency=auto_order.currency,
            description=f"Auto order purchase: {auto_order.amount} {auto_order.asset}"
        )
        
        # Update next execution date
        await update_next_execution_date(auto_order)
        
        # Send notification to user
        await send_notification(
            user_id=str(user.id),
            title="Auto Order Completed",
            message=f"Your scheduled purchase of {auto_order.amount} {auto_order.asset} has been completed successfully.",
            data={
                "auto_order_id": auto_order.id,
                "order_id": order_id,
                "type": "auto_order",
                "status": "completed"
            }
        )
        
        # Commit changes
        await db.commit()
        
        logger.info(f"Successfully executed auto order {auto_order.id}, created order {order_id}")
        return True, order_id, None
        
    except Exception as e:
        logger.error(f"Error executing auto order {auto_order.id}: {str(e)}")
        await db.rollback()
        return False, None, str(e)


async def process_due_auto_orders(db: AsyncSession) -> Dict:
    """
    Process all auto orders that are due for execution.
    
    Args:
        db: Database session
        
    Returns:
        Dictionary with execution statistics
    """
    start_time = datetime.utcnow()
    
    # Get due auto orders
    auto_orders = await get_due_auto_orders(db)
    
    if not auto_orders:
        return {
            "processed": 0,
            "succeeded": 0,
            "failed": 0,
            "execution_time_ms": (datetime.utcnow() - start_time).total_seconds() * 1000
        }
    
    succeeded = 0
    failed = 0
    
    # Process each auto order
    for auto_order in auto_orders:
        success, order_id, error = await execute_auto_order(db, auto_order)
        
        if success:
            succeeded += 1
        else:
            failed += 1
    
    # Update last run time
    redis_client = await get_redis_client()
    await redis_client.set(AUTO_ORDER_LAST_RUN, start_time.isoformat())
    
    # Publish event to system events channel
    await redis_client.publish(
        RedisChannel.SYSTEM_EVENTS, 
        json.dumps({
            "event": "auto_orders_processed",
            "processed": len(auto_orders),
            "succeeded": succeeded,
            "failed": failed,
            "timestamp": datetime.utcnow().isoformat()
        })
    )
    
    logger.info(f"Processed {len(auto_orders)} auto orders: {succeeded} succeeded, {failed} failed")
    
    return {
        "processed": len(auto_orders),
        "succeeded": succeeded,
        "failed": failed,
        "execution_time_ms": (datetime.utcnow() - start_time).total_seconds() * 1000
    }


async def schedule_auto_order(
    db: AsyncSession,
    user_id: str,
    asset: str,
    amount: Decimal,
    recurrence_type: RecurrenceType,
    currency: CurrencyType = CurrencyType.IRT,
    start_date: Optional[datetime] = None
) -> AutoOrder:
    """
    Schedule a new auto order.
    
    Args:
        db: Database session
        user_id: User ID
        asset: Asset to buy (e.g., 'GOLD')
        amount: Amount to buy
        recurrence_type: Type of recurrence (DAILY, WEEKLY, MONTHLY)
        currency: Currency to use for payment
        start_date: Optional start date, defaults to now
        
    Returns:
        Created auto order
    """
    # Default start date to now
    if not start_date:
        start_date = datetime.utcnow()
    
    # Create the auto order
    auto_order = AutoOrder(
        id=str(uuid.uuid4()),
        user_id=user_id,
        asset=asset,
        amount=float(amount),
        currency=currency,
        recurrence_type=recurrence_type,
        status=AutoOrderStatus.ACTIVE,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
        next_execution_date=start_date
    )
    
    db.add(auto_order)
    await db.commit()
    
    logger.info(f"Created auto order {auto_order.id} for user {user_id} to buy {amount} {asset} {recurrence_type.value}")
    
    return auto_order


async def cancel_auto_order(db: AsyncSession, auto_order_id: str, user_id: str) -> bool:
    """
    Cancel an auto order.
    
    Args:
        db: Database session
        auto_order_id: Auto order ID
        user_id: User ID (for authorization)
        
    Returns:
        True if successful, False otherwise
    """
    # Get the auto order
    stmt = select(AutoOrder).where(
        and_(
            AutoOrder.id == auto_order_id,
            AutoOrder.user_id == user_id
        )
    )
    
    result = await db.execute(stmt)
    auto_order = result.scalar_one_or_none()
    
    if not auto_order:
        logger.error(f"Auto order {auto_order_id} not found for user {user_id}")
        return False
    
    # Cancel the auto order
    auto_order.status = AutoOrderStatus.CANCELLED
    auto_order.updated_at = datetime.utcnow()
    
    await db.commit()
    
    logger.info(f"Cancelled auto order {auto_order_id} for user {user_id}")
    
    return True


async def get_user_auto_orders(db: AsyncSession, user_id: str) -> List[AutoOrder]:
    """
    Get all auto orders for a user.
    
    Args:
        db: Database session
        user_id: User ID
        
    Returns:
        List of auto orders
    """
    stmt = select(AutoOrder).where(AutoOrder.user_id == user_id)
    result = await db.execute(stmt)
    return result.scalars().all()


async def scheduler_worker(interval_seconds: int = 60):
    """
    Background worker to check and execute auto orders at regular intervals.
    
    Args:
        interval_seconds: Interval between checks in seconds
    """
    logger.info(f"Starting auto order scheduler worker with interval {interval_seconds} seconds")
    
    while True:
        try:
            # Check if scheduler is enabled
            if not await is_scheduler_enabled():
                logger.info("Auto order scheduler is disabled, skipping execution")
                await asyncio.sleep(interval_seconds)
                continue
            
            # Get database session
            from app.db.session import async_session
            async with async_session() as db:
                # Process due auto orders
                stats = await process_due_auto_orders(db)
                logger.info(f"Auto order processing stats: {stats}")
        
        except Exception as e:
            logger.error(f"Error in auto order scheduler worker: {str(e)}")
        
        # Sleep until next interval
        await asyncio.sleep(interval_seconds) 