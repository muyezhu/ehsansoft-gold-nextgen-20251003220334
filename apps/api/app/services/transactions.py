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
from fastapi import APIRouter, Depends, HTTPException, Query, status, BackgroundTasks
from pydantic import BaseModel, Field, validator
from sqlalchemy.orm import Session
from sqlalchemy import desc, and_, or_

from app.core.security import get_current_user, get_hmac_signature
from app.db.session import get_db
from app.services.notifications import create_notification
from app.models.user import User
from app.models.orders import Order
from app.models.payment import PaymentMethod
from app.services.wallet import update_wallet_balance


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
    id: int
    user_id: int
    transaction_type: str
    amount: Decimal
    currency: str
    status: str
    description: Optional[str]
    reference_id: Optional[str]
    payment_method_id: Optional[int]
    recipient_id: Optional[int]
    order_id: Optional[int]
    created_at: datetime
    updated_at: datetime
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }


class TransactionsResponse(BaseModel):
    """Response model for a list of transactions"""
    items: List[TransactionResponse]
    total: int
    page: int
    size: int
    pages: int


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


@router.get("/history", response_model=TransactionsResponse)
async def get_transaction_history(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Page size"),
    transaction_type: Optional[str] = Query(None, description="Filter by transaction type"),
    currency: Optional[str] = Query(None, description="Filter by currency"),
    start_date: Optional[datetime] = Query(None, description="Filter by start date"),
    end_date: Optional[datetime] = Query(None, description="Filter by end date"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get the user's transaction history with optional filtering.
    """
    # In a real implementation, we would query the database
    # For this placeholder, we'll return mock data
    
    # Calculate total based on filters
    total = 25  # Placeholder
    
    # Calculate total pages
    pages = (total + size - 1) // size
    
    # Generate mock transactions
    transactions = []
    for i in range(10):
        transaction_type_options = ["deposit", "withdrawal", "order_settlement"]
        currency_options = ["IRT", "XAU"]
        
        mock_transaction = {
            "id": 12345 + i,
            "user_id": current_user.id,
            "transaction_type": transaction_type_options[i % 3],
            "amount": 100 * (i + 1),
            "currency": currency_options[i % 2],
            "status": "completed",
            "description": f"Mock transaction {i+1}",
            "reference_id": f"REF-{i+1}",
            "payment_method_id": 1 if i % 2 == 0 else None,
            "recipient_id": None,
            "order_id": 1000 + i if i % 3 == 2 else None,
            "created_at": datetime.utcnow() - timedelta(days=i),
            "updated_at": datetime.utcnow() - timedelta(days=i)
        }
        transactions.append(mock_transaction)
    
    return {
        "items": transactions,
        "total": total,
        "page": page,
        "size": size,
        "pages": pages
    }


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