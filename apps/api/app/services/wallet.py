"""
Wallet service for handling financial operations and transactions
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Query, Path
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, validator, condecimal
from typing import List, Dict, Any, Optional, Literal
import uuid
import json
import asyncio
import logging
from datetime import datetime, timedelta
from decimal import Decimal
import redis.asyncio as redis
from sqlalchemy.orm import Session
from fastapi import status

from app.core.config import settings
from app.models import WalletTransaction, Notification, Wallet
from app.core.rate_limit import rate_limit
from app.services.notifications import get_redis_conn

# Setup logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(prefix="/wallet", tags=["wallet"])

# Wallet-related models
class WalletBalance(BaseModel):
    """User's wallet balance."""
    currency: str
    amount: Decimal
    converted_value: Optional[Decimal] = None
    updated_at: str

class WalletDetails(BaseModel):
    """Detailed wallet information including balances."""
    user_id: str
    balances: List[WalletBalance]
    total_balance_irt: Decimal
    last_updated: str

class TransactionRequest(BaseModel):
    """Base class for transaction requests."""
    amount: condecimal(ge=0.000001, decimal_places=6) = Field(..., description="Transaction amount")
    currency: Literal["XAU", "IRT"] = Field(..., description="Transaction currency")
    description: Optional[str] = None

class DepositRequest(TransactionRequest):
    """Request for depositing funds."""
    payment_method: Literal["bank_transfer", "credit_card", "crypto"] = Field(..., description="Payment method")
    reference_id: Optional[str] = None

class WithdrawRequest(TransactionRequest):
    """Request for withdrawing funds."""
    bank_card_id: str = Field(..., description="Bank card ID for withdrawal")

class TransactionResponse(BaseModel):
    """Response for transaction operations."""
    transaction_id: str
    user_id: str
    type: str
    amount: Decimal
    currency: str
    status: str
    created_at: str
    reference_id: Optional[str] = None
    description: Optional[str] = None

class TransactionsResponse(BaseModel):
    """Response containing multiple transactions."""
    transactions: List[TransactionResponse]
    total: int
    page: int
    page_size: int

async def get_user_id_from_token(token: str) -> str:
    """Extract user_id from JWT token."""
    try:
        import jwt
        payload = jwt.decode(
            token, 
            settings.JWT_SECRET_KEY, 
            algorithms=[settings.JWT_ALGORITHM]
        )
        return payload.get("sub")
    except Exception as e:
        logger.error(f"JWT validation error: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_gold_price() -> Decimal:
    """Get the current gold price in IRT per gram."""
    # In a real implementation, this would fetch from a price feed
    # For now, return a mock price
    return Decimal("27520000")

@router.get("", response_model=WalletDetails)
async def get_wallet(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """
    Get wallet details including balances for the authenticated user.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Get current gold price for conversion
    gold_price = await get_current_gold_price()
    
    # In a real implementation, fetch balances from database
    # For now, return mock data
    balances = [
        WalletBalance(
            currency="XAU",
            amount=Decimal("1.5"),
            converted_value=Decimal("1.5") * gold_price,
            updated_at=datetime.now().isoformat()
        ),
        WalletBalance(
            currency="IRT",
            amount=Decimal("5000000"),
            updated_at=datetime.now().isoformat()
        )
    ]
    
    # Calculate total balance in IRT
    total_irt = sum(
        balance.amount if balance.currency == "IRT" else (balance.amount * gold_price)
        for balance in balances
    )
    
    return WalletDetails(
        user_id=user_id,
        balances=balances,
        total_balance_irt=total_irt,
        last_updated=datetime.now().isoformat()
    )

@router.post("/deposit", response_model=TransactionResponse, status_code=201)
async def deposit_funds(
    request: DepositRequest,
    background_tasks: BackgroundTasks,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Deposit funds into the user's wallet.
    This creates a transaction record and initiates the payment process.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Create transaction record
    transaction_id = uuid.uuid4()
    
    # In a real implementation, would initiate payment process with PSP
    # For now, simulate a successful transaction
    transaction = await WalletTransaction.create(
        id=transaction_id,
        user_id=user_id,
        type="deposit",
        amount=request.amount,
        currency=request.currency,
        status="completed",  # In reality, this would initially be "pending"
        reference_id=request.reference_id or str(uuid.uuid4()),
        description=request.description or f"Deposit via {request.payment_method}"
    )
    
    # Send notification (in background)
    async def send_notification():
        notification = await Notification.create(
            id=uuid.uuid4(),
            user_id=user_id,
            title="واریز موفق",
            message=f"مبلغ {request.amount} {request.currency} با موفقیت به کیف پول شما واریز شد.",
            type="success",
            read=False,
            action_url="/wallet/transactions"
        )
        
        # Publish to Redis stream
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
    
    background_tasks.add_task(send_notification)
    
    return TransactionResponse(
        transaction_id=str(transaction_id),
        user_id=user_id,
        type="deposit",
        amount=request.amount,
        currency=request.currency,
        status="completed",
        created_at=transaction.created_at.isoformat(),
        reference_id=transaction.reference_id,
        description=transaction.description
    )

@router.post("/withdraw", response_model=TransactionResponse, status_code=201)
async def withdraw_funds(
    request: WithdrawRequest,
    background_tasks: BackgroundTasks,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Withdraw funds from the user's wallet to a bank account.
    This creates a transaction record and initiates the withdrawal process.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # In a real implementation, check if user has sufficient balance
    # For now, assume they do
    
    # Create transaction record
    transaction_id = uuid.uuid4()
    
    # In a real implementation, would initiate bank transfer
    # For now, simulate a pending transaction
    transaction = await WalletTransaction.create(
        id=transaction_id,
        user_id=user_id,
        type="withdraw",
        amount=request.amount,
        currency=request.currency,
        status="pending",
        reference_id=str(uuid.uuid4()),
        description=request.description or f"Withdrawal to bank card {request.bank_card_id[-4:]}"
    )
    
    # Send notification (in background)
    async def send_notification():
        notification = await Notification.create(
            id=uuid.uuid4(),
            user_id=user_id,
            title="درخواست برداشت وجه",
            message=f"درخواست برداشت مبلغ {request.amount} {request.currency} ثبت شد و در حال بررسی است.",
            type="info",
            read=False,
            action_url="/wallet/transactions"
        )
        
        # Publish to Redis stream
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
    
    background_tasks.add_task(send_notification)
    
    return TransactionResponse(
        transaction_id=str(transaction_id),
        user_id=user_id,
        type="withdraw",
        amount=request.amount,
        currency=request.currency,
        status="pending",
        created_at=transaction.created_at.isoformat(),
        reference_id=transaction.reference_id,
        description=transaction.description
    )

@router.get("/transactions", response_model=TransactionsResponse)
async def get_transactions(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    transaction_type: Optional[str] = Query(None, description="Filter by transaction type"),
    currency: Optional[str] = Query(None, description="Filter by currency"),
    status: Optional[str] = Query(None, description="Filter by status"),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """
    Get transaction history for the authenticated user.
    Can filter by transaction type, currency, and status.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Calculate offset for pagination
    offset = (page - 1) * page_size
    
    # Build filters
    filters = {"user_id": user_id}
    if transaction_type:
        filters["type"] = transaction_type
    if currency:
        filters["currency"] = currency
    if status:
        filters["status"] = status
    
    # Get total count
    total = await WalletTransaction.filter(**filters).count()
    
    # Get transactions
    transactions = await WalletTransaction.filter(**filters).order_by("-created_at").offset(offset).limit(page_size).all()
    
    result = [
        TransactionResponse(
            transaction_id=str(transaction.id),
            user_id=user_id,
            type=transaction.type,
            amount=transaction.amount,
            currency=transaction.currency,
            status=transaction.status,
            created_at=transaction.created_at.isoformat(),
            reference_id=transaction.reference_id,
            description=transaction.description
        )
        for transaction in transactions
    ]
    
    return TransactionsResponse(
        transactions=result,
        total=total,
        page=page,
        page_size=page_size
    )

@router.get("/transactions/{transaction_id}", response_model=TransactionResponse)
async def get_transaction(
    transaction_id: str = Path(..., description="Transaction ID"),
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """
    Get details of a specific transaction.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Find transaction
    transaction = await WalletTransaction.filter(id=transaction_id, user_id=user_id).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    return TransactionResponse(
        transaction_id=str(transaction.id),
        user_id=user_id,
        type=transaction.type,
        amount=transaction.amount,
        currency=transaction.currency,
        status=transaction.status,
        created_at=transaction.created_at.isoformat(),
        reference_id=transaction.reference_id,
        description=transaction.description
    )

async def update_wallet_balance(
    user_id: int,
    currency: str,
    amount: float,
    operation: str,  # "add" or "subtract"
    db: Session
) -> Dict:
    """
    Update a user's wallet balance for a specific currency.
    
    Args:
        user_id: ID of the user whose wallet to update
        currency: Currency code to update (e.g., "IRT", "XAU")
        amount: Amount to add or subtract
        operation: Either "add" or "subtract"
        db: Database session
        
    Returns:
        Dict: Updated wallet information
        
    Raises:
        HTTPException: If operation fails or insufficient funds
    """
    if amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Amount must be positive"
        )
    
    if operation not in ["add", "subtract"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Operation must be 'add' or 'subtract'"
        )
    
    # Find user's wallet for this currency
    wallet = db.query(Wallet).filter(
        Wallet.user_id == user_id,
        Wallet.currency == currency
    ).first()
    
    # If wallet doesn't exist, create it (for 'add' operations only)
    if not wallet and operation == "add":
        wallet = Wallet(
            user_id=user_id,
            currency=currency,
            balance=0.0
        )
        db.add(wallet)
    elif not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Wallet for currency {currency} not found"
        )
    
    # Update balance
    if operation == "add":
        wallet.balance += amount
    else:  # subtract
        if wallet.balance < amount:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient balance in {currency} wallet"
            )
        wallet.balance -= amount
    
    # Round balance to appropriate precision
    if currency == "XAU" or currency.startswith("XAU"):
        # For gold, use more decimal places
        wallet.balance = round(wallet.balance, 6)
    else:
        # For fiat currencies, 2 decimal places
        wallet.balance = round(wallet.balance, 2)
    
    # Save changes
    wallet.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(wallet)
    
    return wallet.as_dict 