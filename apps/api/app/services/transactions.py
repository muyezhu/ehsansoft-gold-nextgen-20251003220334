"""
Transaction service for MelliGold application.

This module handles financial transactions including:
- Deposits
- Withdrawals
- Transfers
- Order settlements
- Transaction history and reporting
"""
import hmac
import hashlib
import secrets
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Dict, List, Optional, Union
from fastapi import APIRouter, Depends, HTTPException, Query, status, BackgroundTasks, Request
from pydantic import BaseModel, Field, validator
from sqlalchemy.orm import Session
from sqlalchemy import desc, and_, or_, select, func

from app.core.security import get_current_user, get_hmac_signature
from app.db.session import get_db
from app.services.notifications import create_notification
from app.models.user import User
from app.models.transaction import Transaction, TransactionType, TransactionStatus
from app.models.orders import Order
from app.models.payment import PaymentMethod
from app.services.wallet import update_wallet_balance
from app.services.metrics_service import record_transaction_metrics
from app.core.pagination import (
    get_pagination_params, 
    get_cursor_pagination_params,
    OffsetPaginationParams,
    CursorPaginationParams,
    paginate_with_offset,
    paginate_with_cursor,
    create_paginated_response_model
)


# Create router for transactions
router = APIRouter(prefix="/transactions", tags=["transactions"])


# Pydantic models for request and response
class TransactionBase(BaseModel):
    """Base model for all transactions"""
    amount: Decimal = Field(..., gt=0, description="Transaction amount (must be positive)")
    currency: str = Field(..., description="Currency code (e.g., IRT, XAU)")
    description: Optional[str] = Field(None, description="Transaction description")


class DepositCreate(TransactionBase):
    """Request model for creating a deposit"""
    payment_method_id: int = Field(..., description="ID of the payment method to use")


class WithdrawalCreate(TransactionBase):
    """Request model for creating a withdrawal"""
    payment_method_id: int = Field(..., description="ID of the payment method to use")
    
    @validator('amount')
    def check_withdrawal_amount(cls, v):
        """Ensure withdrawal amount is at least the minimum"""
        if v < 10:  # Minimum withdrawal amount
            raise ValueError("Withdrawal amount must be at least 10")
        return v


class TransferCreate(TransactionBase):
    """Request model for internal transfers"""
    recipient_id: Optional[int] = Field(None, description="User ID of the recipient")
    recipient_email: Optional[str] = Field(None, description="Email of the recipient")

    @validator('recipient_id', 'recipient_email')
    def check_recipient(cls, v, values, **kwargs):
        """Ensure we have at least one recipient identifier"""
        field = kwargs.get('field')
        if field.name == 'recipient_email' and not v:
            if not values.get('recipient_id'):
                raise ValueError("Either recipient_id or recipient_email must be provided")
        return v


class TransactionResponse(BaseModel):
    """Response model for a transaction"""
    id: str
    user_id: int
    transaction_type: str
    amount: Decimal
    currency: str
    status: str
    description: Optional[str]
    reference_id: Optional[str]
    payment_method_id: Optional[str]
    recipient_id: Optional[int]
    order_id: Optional[str]
    created_at: datetime
    updated_at: datetime
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }
        from_attributes = True


class TransactionsResponse(BaseModel):
    """Response model for a list of transactions"""
    items: List[TransactionResponse]
    total: int
    page: int
    size: int
    pages: int


# Create a paginated response model for transactions
PaginatedTransactions = create_paginated_response_model(TransactionResponse)


# Transaction processing functions
async def process_deposit(
    deposit_data: DepositCreate,
    user: User,
    db: Session,
    background_tasks: BackgroundTasks
) -> Dict:
    """Process a deposit transaction"""
    # Verify payment method belongs to user
    payment_method = db.query(PaymentMethod).filter(
        PaymentMethod.id == deposit_data.payment_method_id,
        PaymentMethod.user_id == user.id
    ).first()
    
    if not payment_method:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment method not found"
        )
    
    # Create a transaction reference
    reference = f"DEP-{int(datetime.utcnow().timestamp())}-{secrets.token_hex(4)}"
    
    # Generate HMAC signature for security
    signature = get_hmac_signature({
        "user_id": user.id,
        "amount": deposit_data.amount,
        "currency": deposit_data.currency,
        "reference": reference,
        "timestamp": datetime.utcnow().isoformat()
    })
    
    # In a real implementation, we would:
    # 1. Connect to a payment processor API
    # 2. Create a payment session/intent
    # 3. Get a redirect URL or payment token
    # 4. Return that to the client
    
    # For this implementation, we'll simulate a successful deposit
    # In production, this would happen in a callback from the payment processor
    
    # Update wallet balance
    await update_wallet_balance(
        user_id=user.id,
        currency=deposit_data.currency,
        amount=deposit_data.amount,
        operation="add",
        db=db
    )
    
    # Create a transaction record
    transaction = {
        "id": 12345,  # This would be auto-generated in real DB
        "user_id": user.id,
        "transaction_type": "deposit",
        "amount": deposit_data.amount,
        "currency": deposit_data.currency,
        "status": "completed",
        "description": deposit_data.description or f"Deposit of {deposit_data.amount} {deposit_data.currency}",
        "reference_id": reference,
        "payment_method_id": deposit_data.payment_method_id,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    # Record metrics for this transaction
    try:
        await record_transaction_metrics(
            transaction_type="deposit",
            currency=deposit_data.currency,
            status="completed",
            amount=float(deposit_data.amount),
            user_id=user.id
        )
    except Exception as e:
        # Don't let metrics recording failure affect transaction processing
        logger.error(f"Error recording deposit metrics: {e}")
    
    # Send notification
    background_tasks.add_task(
        create_notification,
        user_id=user.id,
        title="Deposit Successful",
        content=f"Your deposit of {deposit_data.amount} {deposit_data.currency} has been processed successfully.",
        notification_type="transaction",
        reference_id=reference
    )
    
    return transaction


async def process_withdrawal(
    withdrawal_data: WithdrawalCreate,
    user: User,
    db: Session,
    background_tasks: BackgroundTasks
) -> Dict:
    """Process a withdrawal transaction"""
    # Check user's withdrawal limit
    if withdrawal_data.amount > user.withdrawal_limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Withdrawal amount exceeds your daily limit of {user.withdrawal_limit}"
        )
    
    # Verify payment method belongs to user
    payment_method = db.query(PaymentMethod).filter(
        PaymentMethod.id == withdrawal_data.payment_method_id,
        PaymentMethod.user_id == user.id
    ).first()
    
    if not payment_method:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment method not found"
        )
    
    # Check if user has sufficient balance
    # In a real implementation, we would query the wallet service
    current_balance = 1000  # Placeholder - would get this from wallet service
    
    if withdrawal_data.amount > current_balance:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient balance for this withdrawal"
        )
    
    # Create a transaction reference
    reference = f"WD-{int(datetime.utcnow().timestamp())}-{secrets.token_hex(4)}"
    
    # Generate HMAC signature for security
    signature = get_hmac_signature({
        "user_id": user.id,
        "amount": withdrawal_data.amount,
        "currency": withdrawal_data.currency,
        "reference": reference,
        "timestamp": datetime.utcnow().isoformat()
    })
    
    # Update wallet balance
    await update_wallet_balance(
        user_id=user.id,
        currency=withdrawal_data.currency,
        amount=withdrawal_data.amount,
        operation="subtract",
        db=db
    )
    
    # Create a transaction record
    transaction = {
        "id": 12346,  # This would be auto-generated in real DB
        "user_id": user.id,
        "transaction_type": "withdrawal",
        "amount": withdrawal_data.amount,
        "currency": withdrawal_data.currency,
        "status": "processing",  # Withdrawals typically require verification
        "description": withdrawal_data.description or f"Withdrawal of {withdrawal_data.amount} {withdrawal_data.currency}",
        "reference_id": reference,
        "payment_method_id": withdrawal_data.payment_method_id,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    # Record metrics for this transaction
    try:
        await record_transaction_metrics(
            transaction_type="withdrawal",
            currency=withdrawal_data.currency,
            status="processing",
            amount=float(withdrawal_data.amount),
            user_id=user.id
        )
    except Exception as e:
        # Don't let metrics recording failure affect transaction processing
        logger.error(f"Error recording withdrawal metrics: {e}")
    
    # Send notification
    background_tasks.add_task(
        create_notification,
        user_id=user.id,
        title="Withdrawal Request Received",
        content=f"Your withdrawal request for {withdrawal_data.amount} {withdrawal_data.currency} is being processed.",
        notification_type="transaction",
        reference_id=reference
    )
    
    return transaction


async def process_order_settlement(
    order: Order,
    db: Session,
    background_tasks: BackgroundTasks
) -> Dict:
    """Process settlement for a completed order"""
    # Create a transaction reference
    reference = f"ORD-{order.id}-{int(datetime.utcnow().timestamp())}"
    
    # For buy orders: subtract currency, add gold
    # For sell orders: add currency, subtract gold
    if order.order_type == "buy":
        # Deduct currency
        await update_wallet_balance(
            user_id=order.user_id,
            currency="IRT",  # Assuming IRT is the base currency
            amount=order.total_amount,
            operation="subtract",
            db=db
        )
        
        # Add gold
        await update_wallet_balance(
            user_id=order.user_id,
            currency=order.asset,
            amount=order.quantity,
            operation="add",
            db=db
        )
        
        transaction_description = f"Purchase of {order.quantity} {order.asset} at {order.price} IRT"
    else:  # Sell order
        # Add currency
        await update_wallet_balance(
            user_id=order.user_id,
            currency="IRT",  # Assuming IRT is the base currency
            amount=order.total_amount,
            operation="add",
            db=db
        )
        
        # Subtract gold
        await update_wallet_balance(
            user_id=order.user_id,
            currency=order.asset,
            amount=order.quantity,
            operation="subtract",
            db=db
        )
        
        transaction_description = f"Sale of {order.quantity} {order.asset} at {order.price} IRT"
    
    # Create a transaction record
    transaction = {
        "id": 12347,  # This would be auto-generated in real DB
        "user_id": order.user_id,
        "transaction_type": "order_settlement",
        "amount": order.total_amount,
        "currency": "IRT",  # Base currency
        "status": "completed",
        "description": transaction_description,
        "reference_id": reference,
        "order_id": order.id,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    # Record metrics for this transaction
    try:
        await record_transaction_metrics(
            transaction_type="order_settlement",
            currency="IRT",  # Base currency
            status="completed",
            amount=float(order.total_amount),
            user_id=order.user_id
        )
        
        # Also record asset-specific metrics (e.g., gold volume)
        await record_transaction_metrics(
            transaction_type=f"order_{order.order_type}",  # "order_buy" or "order_sell"
            currency=order.asset,
            status="completed",
            amount=float(order.quantity),
            user_id=order.user_id
        )
    except Exception as e:
        # Don't let metrics recording failure affect transaction processing
        logger.error(f"Error recording order settlement metrics: {e}")
    
    # Send notification
    background_tasks.add_task(
        create_notification,
        user_id=order.user_id,
        title=f"Order {order.order_type.capitalize()} Completed",
        content=transaction_description,
        notification_type="order",
        reference_id=reference
    )
    
    return transaction


# API Endpoints
@router.post("/deposit", response_model=TransactionResponse)
async def create_deposit(
    deposit_data: DepositCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new deposit transaction.
    
    This initiates a deposit process for adding funds to the user's wallet.
    In a production environment, this would typically redirect to a payment provider.
    """
    transaction = await process_deposit(deposit_data, current_user, db, background_tasks)
    return transaction


@router.post("/withdraw", response_model=TransactionResponse)
async def create_withdrawal(
    withdrawal_data: WithdrawalCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new withdrawal transaction.
    
    This initiates a withdrawal process to transfer funds from the user's wallet
    to their specified payment method.
    """
    transaction = await process_withdrawal(withdrawal_data, current_user, db, background_tasks)
    return transaction


@router.get("/history", response_model=PaginatedTransactions)
async def get_transaction_history(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    pagination: OffsetPaginationParams = Depends(get_pagination_params),
    transaction_type: Optional[str] = Query(None, description="Filter by transaction type"),
    currency: Optional[str] = Query(None, description="Filter by currency"),
    start_date: Optional[datetime] = Query(None, description="Filter by start date"),
    end_date: Optional[datetime] = Query(None, description="Filter by end date"),
    status: Optional[str] = Query(None, description="Filter by status"),
    sort_by: str = Query("created_at", description="Field to sort by"),
    sort_order: str = Query("desc", description="Sort order (asc/desc)"),
    use_cursor: bool = Query(False, description="Use cursor-based pagination instead of offset")
):
    """
    Get the user's transaction history with pagination and optional filtering.
    
    Supports both offset-based and cursor-based pagination.
    """
    # Build query
    query = select(Transaction).where(Transaction.user_id == current_user.id)
    
    # Apply filters
    filters = []
    
    if transaction_type:
        filters.append(Transaction.transaction_type == transaction_type)
        
    if currency:
        filters.append(Transaction.currency == currency)
        
    if status:
        filters.append(Transaction.status == status)
        
    if start_date:
        filters.append(Transaction.created_at >= start_date)
        
    if end_date:
        filters.append(Transaction.created_at <= end_date)
    
    if filters:
        query = query.where(and_(*filters))
    
    # Apply sorting
    sort_field = getattr(Transaction, sort_by)
    if sort_order.lower() == "desc":
        query = query.order_by(desc(sort_field))
    else:
        query = query.order_by(sort_field)
    
    # Check if we should use cursor-based pagination
    if use_cursor:
        # Get cursor pagination parameters
        cursor_params = request.query_params
        cursor = cursor_params.get("cursor")
        direction = cursor_params.get("direction", "next")
        
        cursor_pagination = CursorPaginationParams(
            limit=pagination.limit,
            cursor=cursor,
            direction=direction
        )
        
        # Use cursor-based pagination
        result = await paginate_with_cursor(
            db=db,
            query=query,
            params=cursor_pagination,
            model=Transaction,
            cursor_field=sort_by
        )
    else:
        # Use offset-based pagination
        result = await paginate_with_offset(
            db=db,
            query=query,
            params=pagination
        )
        
    return result


@router.get("/cursor", response_model=PaginatedTransactions)
async def get_transaction_history_cursor(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    pagination: CursorPaginationParams = Depends(get_cursor_pagination_params),
    transaction_type: Optional[str] = Query(None, description="Filter by transaction type"),
    currency: Optional[str] = Query(None, description="Filter by currency"),
    start_date: Optional[datetime] = Query(None, description="Filter by start date"),
    end_date: Optional[datetime] = Query(None, description="Filter by end date"),
    status: Optional[str] = Query(None, description="Filter by status"),
    sort_by: str = Query("created_at", description="Field to sort by")
):
    """
    Get the user's transaction history with cursor-based pagination.
    
    Provides better performance for large datasets and prevents the "skipped items" problem
    that can occur with offset pagination when items are added/removed while paginating.
    """
    # Build query
    query = select(Transaction).where(Transaction.user_id == current_user.id)
    
    # Apply filters
    filters = []
    
    if transaction_type:
        filters.append(Transaction.transaction_type == transaction_type)
        
    if currency:
        filters.append(Transaction.currency == currency)
        
    if status:
        filters.append(Transaction.status == status)
        
    if start_date:
        filters.append(Transaction.created_at >= start_date)
        
    if end_date:
        filters.append(Transaction.created_at <= end_date)
    
    if filters:
        query = query.where(and_(*filters))
    
    # Use cursor-based pagination
    result = await paginate_with_cursor(
        db=db,
        query=query,
        params=pagination,
        model=Transaction,
        cursor_field=sort_by
    )
        
    return result


@router.get("/{transaction_id}", response_model=TransactionResponse)
async def get_transaction(
    transaction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get a specific transaction by ID.
    """
    # In a real implementation, we would query the database
    # For this placeholder, we'll return mock data
    
    # Mock transaction data
    transaction = {
        "id": transaction_id,
        "user_id": current_user.id,
        "transaction_type": "deposit",
        "amount": 1000,
        "currency": "IRT",
        "status": "completed",
        "description": "Deposit via bank transfer",
        "reference_id": f"REF-{transaction_id}",
        "payment_method_id": 1,
        "recipient_id": None,
        "order_id": None,
        "created_at": datetime.utcnow() - timedelta(days=1),
        "updated_at": datetime.utcnow() - timedelta(days=1)
    }
    
    return transaction 