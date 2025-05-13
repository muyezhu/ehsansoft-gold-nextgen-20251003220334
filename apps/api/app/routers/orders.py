from typing import List, Optional
from uuid import uuid4
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import text
from pydantic import BaseModel, Field, validator
from decimal import Decimal

from app.db.session import get_db
from app.models.orders import Order, OrderType, OrderStatus
from app.models.wallet import Wallet, CurrencyType, WalletTransaction, TransactionDirection
from app.models.user import User
from app.services.auth import get_current_user
from app.models.audit import AuditLog, AuditActionType
from app.services.ledger import post_entry, AccountType

router = APIRouter(
    prefix="/orders",
    tags=["orders"],
    responses={404: {"description": "Not found"}},
)


class CreateOrderRequest(BaseModel):
    order_type: OrderType
    asset: str = Field(..., description="Asset to trade (e.g., 'GOLD')")
    quantity: Decimal = Field(..., gt=0, description="Quantity to buy/sell")
    price: Optional[Decimal] = Field(None, gt=0, description="Price per unit (optional, uses market price if not provided)")
    payment_method_id: Optional[int] = Field(None, description="Payment method ID for buy orders")
    wallet_address: Optional[str] = Field(None, description="Wallet address for withdrawals")
    
    @validator('quantity')
    def quantity_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError('Quantity must be greater than 0')
        return v
    
    @validator('price')
    def price_must_be_positive(cls, v):
        if v is not None and v <= 0:
            raise ValueError('Price must be greater than 0')
        return v


class OrderResponse(BaseModel):
    id: int
    order_type: OrderType
    asset: str
    quantity: Decimal
    price: Decimal
    total_amount: Decimal
    status: OrderStatus
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None
    
    class Config:
        orm_mode = True


async def get_current_price(asset: str) -> Decimal:
    """Get current market price for the given asset."""
    # In a real implementation, this would call a price service
    # For now, return mock prices
    if asset == "GOLD":
        return Decimal("65.50")
    elif asset == "SILVER":
        return Decimal("0.75")
    else:
        return Decimal("1.00")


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


async def acquire_user_lock(db: AsyncSession, user_id: int) -> bool:
    """
    Acquire a Postgresql advisory lock for a specific user.
    This prevents concurrent modification of the user's resources (wallets, orders, etc.)
    
    Args:
        db: Database session
        user_id: ID of the user to lock
        
    Returns:
        bool: True if lock was acquired
        
    Raises:
        HTTPException: If lock could not be acquired
    """
    try:
        # Create a hash of the user_id to use as the lock key
        # This ensures different users can still place orders concurrently
        # We use a deterministic hash function so the same user always gets the same lock
        
        # Execute the pg_advisory_xact_lock function
        # This lock will be held until the transaction completes
        result = await db.execute(
            text("SELECT pg_advisory_xact_lock(:user_id)"),
            {"user_id": user_id}
        )
        
        return True
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to acquire lock: {str(e)}"
        )


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def create_order(
    order_request: CreateOrderRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new buy or sell order.
    
    For buy orders, funds will be deducted from the user's wallet.
    For sell orders, the asset will be deducted from the user's wallet.
    """
    # Start transaction and acquire advisory lock to serialize operations for this user
    # This prevents race conditions if the user submits multiple orders concurrently
    async with db.begin():
        # Acquire lock for this user
        await acquire_user_lock(db, current_user.id)
        
        # Get the current price if not provided
        price = order_request.price
        if price is None:
            price = await get_current_price(order_request.asset)
        
        # Calculate total amount
        total_amount = order_request.quantity * price
        
        # Check if user has sufficient funds/assets
        if order_request.order_type == OrderType.BUY:
            # For buy orders, check if user has enough IRT
            wallet_query = select(Wallet).where(
                Wallet.user_id == current_user.id,
                Wallet.currency == CurrencyType.IRT
            )
            result = await db.execute(wallet_query)
            wallet = result.scalar_one_or_none()
            
            if not wallet or wallet.balance < float(total_amount):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Insufficient funds"
                )
            
            # Create the order
            order = Order(
                user_id=current_user.id,
                order_type=OrderType.BUY.value,
                asset=order_request.asset,
                quantity=float(order_request.quantity),
                price=float(price),
                total_amount=float(total_amount),
                status=OrderStatus.PENDING.value,
                payment_method_id=order_request.payment_method_id
            )
            db.add(order)
            await db.flush()
            
            # Deduct from IRT wallet
            wallet.balance -= float(total_amount)
            
            # Create wallet transaction
            transaction = WalletTransaction(
                id=str(uuid4()),
                wallet_id=wallet.id,
                user_id=str(current_user.id),
                amount=float(total_amount),
                currency=CurrencyType.IRT,
                direction=TransactionDirection.OUT,
                reference_id=str(order.id),
                reference_type="order",
                description=f"Buy order: {order_request.quantity} {order_request.asset}",
                balance_after=wallet.balance
            )
            db.add(transaction)
            
            # Create ledger entries for double-entry bookkeeping
            await post_entry(
                db=db,
                debit_account=f"orders:{order.id}",
                credit_account=f"{AccountType.USER_WALLET}:{current_user.id}:IRT",
                amount=Decimal(str(total_amount)),
                transaction_id=str(transaction.id),
                user_id=str(current_user.id),
                description=f"Buy order for {order_request.quantity} {order_request.asset}"
            )
            
        else:  # SELL order
            # Get the appropriate wallet based on asset
            asset_currency = CurrencyType.XAU if order_request.asset == "GOLD" else CurrencyType.USD
            
            wallet_query = select(Wallet).where(
                Wallet.user_id == current_user.id,
                Wallet.currency == asset_currency
            )
            result = await db.execute(wallet_query)
            wallet = result.scalar_one_or_none()
            
            if not wallet or wallet.balance < float(order_request.quantity):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient {order_request.asset}"
                )
            
            # Create the order
            order = Order(
                user_id=current_user.id,
                order_type=OrderType.SELL.value,
                asset=order_request.asset,
                quantity=float(order_request.quantity),
                price=float(price),
                total_amount=float(total_amount),
                status=OrderStatus.PENDING.value,
                wallet_address=order_request.wallet_address
            )
            db.add(order)
            await db.flush()
            
            # Deduct from asset wallet
            wallet.balance -= float(order_request.quantity)
            
            # Create wallet transaction
            transaction = WalletTransaction(
                id=str(uuid4()),
                wallet_id=wallet.id,
                user_id=str(current_user.id),
                amount=float(order_request.quantity),
                currency=asset_currency,
                direction=TransactionDirection.OUT,
                reference_id=str(order.id),
                reference_type="order",
                description=f"Sell order: {order_request.quantity} {order_request.asset}",
                balance_after=wallet.balance
            )
            db.add(transaction)
            
            # Create ledger entries for double-entry bookkeeping
            await post_entry(
                db=db,
                debit_account=f"orders:{order.id}",
                credit_account=f"{AccountType.USER_WALLET}:{current_user.id}:{asset_currency}",
                amount=Decimal(str(order_request.quantity)),
                transaction_id=str(transaction.id),
                user_id=str(current_user.id),
                description=f"Sell order for {order_request.quantity} {order_request.asset}"
            )
        
        # Create audit log
        await log_audit(
            db=db,
            user_id=current_user.id,
            action=AuditActionType.ORDER,
            resource_type="order",
            resource_id=str(order.id),
            description=f"Created {order_request.order_type} order for {order_request.quantity} {order_request.asset}"
        )
    
    # Transaction is committed here (after the async with block)
    # The lock is automatically released when the transaction ends
    
    # Refresh the order to ensure we have the latest data
    await db.refresh(order)
    
    return order


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get details of a specific order.
    
    Users can only see their own orders unless they are staff.
    """
    query = select(Order).where(Order.id == order_id)
    
    # If not superuser, restrict to own orders
    if not current_user.is_superuser:
        query = query.where(Order.user_id == current_user.id)
    
    result = await db.execute(query)
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    # Log audit for sensitive data access
    if current_user.is_superuser and order.user_id != current_user.id:
        await log_audit(
            db=db,
            user_id=current_user.id,
            action=AuditActionType.VIEW,
            resource_type="order",
            resource_id=str(order.id),
            description=f"Admin viewed order {order.id} belonging to user {order.user_id}"
        )
    
    return order 