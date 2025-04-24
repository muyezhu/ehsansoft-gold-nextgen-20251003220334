"""
Order processing utility functions.

This module provides functions for processing buy/sell orders,
handling wallet updates, and sending notifications.
"""

import logging
import uuid
import json
from decimal import Decimal
from datetime import datetime
from typing import Dict, Any, Tuple, Optional

from app.models import Order, WalletTransaction, Notification
from app.services.notifications import get_redis_conn

logger = logging.getLogger(__name__)

async def get_current_price(asset: str) -> Decimal:
    """
    Get the current market price for an asset.
    In a production environment, this would fetch from a real-time price feed.
    
    Args:
        asset: Asset symbol (XAU, XAG)
        
    Returns:
        Current price in IRT per gram
    """
    # Mock prices for demo purposes
    # In production, this would fetch from an external API or database
    prices = {
        "XAU": Decimal("27520000"),  # Gold price in IRT per gram
        "XAG": Decimal("395000"),    # Silver price in IRT per gram
    }
    
    return prices.get(asset, Decimal("0"))

async def check_wallet_balance(user_id: str, currency: str, amount: Decimal) -> bool:
    """
    Check if a user has sufficient balance for a transaction.
    
    Args:
        user_id: User ID
        currency: Currency code (IRT, XAU, XAG)
        amount: Amount to check
        
    Returns:
        True if balance is sufficient, False otherwise
    """
    from app.services.wallet import get_wallet_balance
    
    balance = await get_wallet_balance(user_id, currency)
    return balance >= amount

async def update_wallet_balance(
    user_id: str, 
    currency: str, 
    amount: Decimal, 
    transaction_type: str,
    reference_id: str,
    description: str
) -> WalletTransaction:
    """
    Update a user's wallet balance and create a transaction record.
    
    Args:
        user_id: User ID
        currency: Currency code (IRT, XAU, XAG)
        amount: Amount to update (positive for deposit, negative for withdrawal)
        transaction_type: Type of transaction (deposit, withdraw, buy, sell)
        reference_id: Reference ID (e.g., order ID)
        description: Transaction description
        
    Returns:
        Created wallet transaction
    """
    # Create wallet transaction
    transaction_id = uuid.uuid4()
    
    transaction = await WalletTransaction.create(
        id=transaction_id,
        user_id=user_id,
        type=transaction_type,
        amount=abs(amount),  # Store absolute amount
        currency=currency,
        status="completed",
        reference_id=reference_id,
        description=description
    )
    
    # In a real implementation, you would update the user's balance in a wallet table
    # This is a simplified version that just records the transaction
    
    return transaction

async def process_buy_order(
    user_id: str,
    asset: str,
    quantity: Decimal,
    price: Optional[Decimal] = None,
    payment_method_id: Optional[str] = None
) -> Tuple[Order, WalletTransaction]:
    """
    Process a buy order.
    
    Args:
        user_id: User ID
        asset: Asset to buy (XAU, XAG)
        quantity: Quantity to buy in grams
        price: Price per gram (optional, uses market price if not provided)
        payment_method_id: Payment method ID (optional)
        
    Returns:
        Tuple of (order, transaction)
        
    Raises:
        ValueError: If order validation fails
    """
    # Get current price if not provided
    if price is None:
        price = await get_current_price(asset)
    
    # Calculate total amount
    total_amount = quantity * price
    
    # Check if user has sufficient funds
    has_funds = await check_wallet_balance(user_id, "IRT", total_amount)
    if not has_funds:
        raise ValueError("Insufficient funds")
    
    # Create order
    order_id = uuid.uuid4()
    order = await Order.create(
        id=order_id,
        user_id=user_id,
        order_type="buy",
        asset=asset,
        quantity=quantity,
        price=price,
        total_amount=total_amount,
        status="completed",
        completed_at=datetime.now(),
        payment_method_id=payment_method_id
    )
    
    # Update wallet: deduct IRT
    irt_transaction = await update_wallet_balance(
        user_id=user_id,
        currency="IRT",
        amount=-total_amount,
        transaction_type="withdraw",
        reference_id=str(order_id),
        description=f"خرید {quantity} گرم {asset}"
    )
    
    # Update wallet: add asset
    asset_transaction = await update_wallet_balance(
        user_id=user_id,
        currency=asset,
        amount=quantity,
        transaction_type="deposit",
        reference_id=str(order_id),
        description=f"خرید {quantity} گرم {asset}"
    )
    
    # Send notification
    await send_order_notification(
        user_id=user_id,
        order_id=str(order_id),
        order_type="buy",
        asset=asset,
        quantity=quantity,
        price=price
    )
    
    return order, irt_transaction

async def process_sell_order(
    user_id: str,
    asset: str,
    quantity: Decimal,
    price: Optional[Decimal] = None,
    wallet_address: Optional[str] = None
) -> Tuple[Order, WalletTransaction]:
    """
    Process a sell order.
    
    Args:
        user_id: User ID
        asset: Asset to sell (XAU, XAG)
        quantity: Quantity to sell in grams
        price: Price per gram (optional, uses market price if not provided)
        wallet_address: Wallet address for proceeds (optional)
        
    Returns:
        Tuple of (order, transaction)
        
    Raises:
        ValueError: If order validation fails
    """
    # Get current price if not provided
    if price is None:
        price = await get_current_price(asset)
    
    # Calculate total amount
    total_amount = quantity * price
    
    # Check if user has sufficient asset balance
    has_asset = await check_wallet_balance(user_id, asset, quantity)
    if not has_asset:
        raise ValueError(f"Insufficient {asset} balance")
    
    # Create order
    order_id = uuid.uuid4()
    order = await Order.create(
        id=order_id,
        user_id=user_id,
        order_type="sell",
        asset=asset,
        quantity=quantity,
        price=price,
        total_amount=total_amount,
        status="completed",
        completed_at=datetime.now(),
        wallet_address=wallet_address
    )
    
    # Update wallet: deduct asset
    asset_transaction = await update_wallet_balance(
        user_id=user_id,
        currency=asset,
        amount=-quantity,
        transaction_type="withdraw",
        reference_id=str(order_id),
        description=f"فروش {quantity} گرم {asset}"
    )
    
    # Update wallet: add IRT
    irt_transaction = await update_wallet_balance(
        user_id=user_id,
        currency="IRT",
        amount=total_amount,
        transaction_type="deposit",
        reference_id=str(order_id),
        description=f"فروش {quantity} گرم {asset}"
    )
    
    # Send notification
    await send_order_notification(
        user_id=user_id,
        order_id=str(order_id),
        order_type="sell",
        asset=asset,
        quantity=quantity,
        price=price
    )
    
    return order, irt_transaction

async def send_order_notification(
    user_id: str,
    order_id: str,
    order_type: str,
    asset: str,
    quantity: Decimal,
    price: Decimal
) -> Notification:
    """
    Send a notification for an order.
    
    Args:
        user_id: User ID
        order_id: Order ID
        order_type: Type of order (buy, sell)
        asset: Asset (XAU, XAG)
        quantity: Quantity
        price: Price per gram
        
    Returns:
        Created notification
    """
    operation = "خرید" if order_type == "buy" else "فروش"
    asset_name = "طلا" if asset == "XAU" else "نقره"
    
    notification_id = uuid.uuid4()
    notification = await Notification.create(
        id=notification_id,
        user_id=user_id,
        title=f"{operation} موفق",
        message=f"{operation} {quantity} گرم {asset_name} با قیمت {price} ریال با موفقیت انجام شد.",
        type="success",
        read=False,
        action_url=f"/trading/{order_id}"
    )
    
    # Publish to Redis stream
    try:
        redis_conn = await get_redis_conn()
        stream_key = f"notifications:{user_id}"
        notification_data = {
            "id": str(notification.id),
            "title": notification.title,
            "message": notification.message,
            "type": notification.type,
            "created_at": datetime.now().isoformat(),
            "action_url": notification.action_url
        }
        
        await redis_conn.xadd(
            stream_key,
            {"data": json.dumps(notification_data)},
            maxlen=100
        )
    except Exception as e:
        logger.error(f"Error publishing notification to Redis: {e}")
    
    return notification

async def cancel_order(user_id: str, order_id: str) -> Order:
    """
    Cancel an order.
    
    Args:
        user_id: User ID
        order_id: Order ID
        
    Returns:
        Updated order
        
    Raises:
        ValueError: If order cannot be canceled
    """
    # Find order
    order = await Order.filter(id=order_id, user_id=user_id).first()
    if not order:
        raise ValueError("Order not found")
    
    # Check if order can be canceled
    if order.status != "pending":
        raise ValueError("Order cannot be canceled in its current state")
    
    # Update order status
    order.status = "canceled"
    await order.save()
    
    # Send notification
    notification_id = uuid.uuid4()
    notification = await Notification.create(
        id=notification_id,
        user_id=user_id,
        title="سفارش لغو شد",
        message=f"سفارش شماره {order_id} با موفقیت لغو شد.",
        type="info",
        read=False,
        action_url=f"/trading/{order_id}"
    )
    
    # Publish to Redis stream
    try:
        redis_conn = await get_redis_conn()
        stream_key = f"notifications:{user_id}"
        notification_data = {
            "id": str(notification.id),
            "title": notification.title,
            "message": notification.message,
            "type": notification.type,
            "created_at": datetime.now().isoformat(),
            "action_url": notification.action_url
        }
        
        await redis_conn.xadd(
            stream_key,
            {"data": json.dumps(notification_data)},
            maxlen=100
        )
    except Exception as e:
        logger.error(f"Error publishing notification to Redis: {e}")
    
    return order 