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
from sqlalchemy.exc import SQLAlchemyError
from fastapi import status

from app.core.config import settings
from app.models import WalletTransaction, Notification, Wallet
from app.core.rate_limit import rate_limit
from app.services.notifications import get_redis_conn
from app.auth.auth0 import get_token_data, get_user_id_from_token
from app.services.ledger import post_entry, AccountType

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
    Uses a raw asyncpg query to efficiently aggregate fiat and gold balances.
    """
    token_data = await get_token_data(credentials)
    user_id = get_user_id_from_token(token_data)
    
    # Get current gold price for conversion
    gold_price = await get_current_gold_price()
    
    try:
        # Get asyncpg connection from pool
        from app.core.database import get_db_connection
        conn = await get_db_connection()
        
        # Execute raw SQL query to aggregate wallet balances
        # This is more efficient than ORM for this specific use case
        query = """
        SELECT 
            currency,
            SUM(amount) as balance,
            MAX(updated_at) as last_updated
        FROM wallets
        WHERE user_id = $1
        GROUP BY currency
        """
        
        rows = await conn.fetch(query, user_id)
        
        # Convert to WalletBalance objects
        balances = []
        total_irt = Decimal('0')
        
        for row in rows:
            currency = row['currency']
            amount = Decimal(str(row['balance']))
            updated_at = row['last_updated'].isoformat()
            
            if currency == 'XAU':
                # Convert gold value to IRT
                converted_value = amount * gold_price
                total_irt += converted_value
                
                balances.append(WalletBalance(
                    currency=currency,
                    amount=amount,
                    converted_value=converted_value,
                    updated_at=updated_at
                ))
            elif currency == 'IRT':
                total_irt += amount
                
                balances.append(WalletBalance(
                    currency=currency,
                    amount=amount,
                    updated_at=updated_at
                ))
        
        # If no balances found, return empty balances
        if not balances:
            # Initialize empty wallets for new users
            balances = [
                WalletBalance(
                    currency="XAU",
                    amount=Decimal("0"),
                    converted_value=Decimal("0"),
                    updated_at=datetime.now().isoformat()
                ),
                WalletBalance(
                    currency="IRT",
                    amount=Decimal("0"),
                    updated_at=datetime.now().isoformat()
                )
            ]
        
        return WalletDetails(
            user_id=user_id,
            balances=balances,
            total_balance_irt=total_irt,
            last_updated=datetime.now().isoformat()
        )
        
    except Exception as e:
        logger.error(f"Error fetching wallet balances: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="An error occurred while fetching wallet balances"
        )

@router.post("/deposit", response_model=TransactionResponse, status_code=201)
async def deposit_funds(
    request: DepositRequest,
    background_tasks: BackgroundTasks,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Deposit funds into the user's wallet.
    This creates a transaction record and initiates the payment process.
    All database operations are wrapped in a single transaction for atomicity.
    """
    token_data = await get_token_data(credentials)
    user_id = get_user_id_from_token(token_data)
    
    # Create a unique transaction ID
    transaction_id = str(uuid.uuid4())
    
    try:
        # Begin a transaction to ensure atomicity of all operations
        db.begin()
        
        # Create transaction record
        transaction = WalletTransaction(
            id=transaction_id,
            user_id=user_id,
            type="deposit",
            amount=float(request.amount),
            currency=request.currency,
            status="completed",  # In reality, this would initially be "pending"
            reference_id=request.reference_id or str(uuid.uuid4()),
            description=request.description or f"Deposit via {request.payment_method}"
        )
        db.add(transaction)
        
        # Update wallet balance - the transaction is already started,
        # so update_wallet_balance will use the existing transaction
        wallet = await update_wallet_balance(
            user_id=user_id,
            currency=request.currency,
            amount=float(request.amount),
            operation="add",
            db=db
        )
        
        # Create ledger entries (double-entry accounting)
        # The ledger entry creation is also part of the same transaction
        await post_entry(
            db=db,
            debit_account=f"{AccountType.USER_WALLET}:{user_id}:{request.currency}",
            credit_account=AccountType.PLATFORM_WALLET,
            amount=request.amount,
            transaction_id=transaction_id,
            user_id=user_id,
            description=f"Deposit of {request.amount} {request.currency}"
        )
        
        # Commit the transaction - this will commit all changes at once
        # If any part fails, the entire transaction will be rolled back
        db.commit()
        logger.info(f"Successfully processed deposit for user {user_id}: {request.amount} {request.currency}")
        
        # Send notification (in background) - this happens after the transaction is committed
        # so it won't affect the atomicity of the financial operations
        async def send_notification():
            # Use a new session for the background task
            from app.database import get_session
            async with get_session() as notify_db:
                notification = Notification(
                    id=str(uuid.uuid4()),
                    user_id=user_id,
                    title="واریز موفق",
                    message=f"مبلغ {request.amount} {request.currency} با موفقیت به کیف پول شما واریز شد.",
                    type="success",
                    read=False,
                    action_url="/wallet/transactions"
                )
                notify_db.add(notification)
                await notify_db.commit()
                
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
            transaction_id=transaction_id,
            user_id=user_id,
            type="deposit",
            amount=request.amount,
            currency=request.currency,
            status="completed",
            created_at=transaction.created_at.isoformat(),
            reference_id=transaction.reference_id,
            description=transaction.description
        )
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error processing deposit: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="An error occurred while processing the deposit"
        )

@router.post("/withdraw", response_model=TransactionResponse, status_code=201)
async def withdraw_funds(
    request: WithdrawRequest,
    background_tasks: BackgroundTasks,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Withdraw funds from the user's wallet to a bank account.
    This creates a transaction record and initiates the withdrawal process.
    All database operations are wrapped in a single transaction for atomicity.
    """
    token_data = await get_token_data(credentials)
    user_id = get_user_id_from_token(token_data)
    
    # Create a unique transaction ID
    transaction_id = str(uuid.uuid4())
    
    try:
        # Begin a transaction to ensure atomicity of all operations
        db.begin()
        
        # Acquire advisory lock for the user to prevent race conditions
        lock_query = """
        SELECT pg_advisory_xact_lock(hashtext($1)::bigint);
        """
        await db.execute(lock_query, (user_id,))
        logger.debug(f"Acquired advisory lock for user {user_id} during withdrawal")
        
        # Check if user has sufficient balance - using update_wallet_balance will handle this
        # But we'll first check to give a better error message
        wallet_query = db.query(Wallet).filter(
            Wallet.user_id == user_id,
            Wallet.currency == request.currency
        ).with_for_update().first()
        
        if not wallet_query or wallet_query.balance < float(request.amount):
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient {request.currency} balance"
            )
        
        # Create transaction record
        transaction = WalletTransaction(
            id=transaction_id,
            user_id=user_id,
            type="withdraw",
            amount=float(request.amount),
            currency=request.currency,
            status="pending",
            reference_id=str(uuid.uuid4()),
            description=request.description or f"Withdrawal to bank card {request.bank_card_id[-4:]}"
        )
        db.add(transaction)
        
        # Update wallet balance - the transaction is already started,
        # so update_wallet_balance will use the existing transaction
        wallet = await update_wallet_balance(
            user_id=user_id,
            currency=request.currency,
            amount=float(request.amount),
            operation="subtract",
            db=db
        )
        
        # Create ledger entries (double-entry accounting)
        # The ledger entry creation is also part of the same transaction
        await post_entry(
            db=db,
            debit_account=AccountType.PENDING_WITHDRAWAL,
            credit_account=f"{AccountType.USER_WALLET}:{user_id}:{request.currency}",
            amount=request.amount,
            transaction_id=transaction_id,
            user_id=user_id,
            description=f"Withdrawal of {request.amount} {request.currency}"
        )
        
        # Store the transaction creation time for response
        transaction_time = transaction.created_at
        
        # Commit the transaction - this will commit all changes at once
        # If any part fails, the entire transaction will be rolled back
        db.commit()
        logger.info(f"Successfully processed withdrawal for user {user_id}: {request.amount} {request.currency}")
        
        # Create notification in a separate operation after the financial transaction is committed
        # This ensures the core financial operations are atomic
        async def create_notification():
            # Use a new session for the notification to separate it from the financial transaction
            from app.database import get_session
            async with get_session() as notify_db:
                notification = Notification(
                    id=str(uuid.uuid4()),
                    user_id=user_id,
                    title="درخواست برداشت",
                    message=f"درخواست برداشت {request.amount} {request.currency} با موفقیت ثبت شد.",
                    type="info",
                    read=False,
                    action_url=f"/wallet/transactions/{transaction_id}"
                )
                notify_db.add(notification)
                await notify_db.commit()
                
                # Publish notification to Redis stream
                await publish_notification(user_id=user_id, notification_id=str(notification.id))
        
        # Enqueue background tasks
        background_tasks.add_task(create_notification)
        background_tasks.add_task(
            enqueue_withdrawal_task,
            transaction_id=transaction_id,
            user_id=user_id,
            amount=request.amount,
            currency=request.currency,
            bank_card_id=request.bank_card_id
        )
        
        return TransactionResponse(
            transaction_id=transaction_id,
            user_id=user_id,
            type="withdraw",
            amount=request.amount,
            currency=request.currency,
            status="pending",
            created_at=transaction_time.isoformat(),
            reference_id=str(transaction.reference_id),
            description=transaction.description
        )
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error processing withdrawal: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="An error occurred while processing the withdrawal"
        )

async def enqueue_withdrawal_task(
    transaction_id: str,
    user_id: str,
    amount: Decimal,
    currency: str,
    bank_card_id: str
):
    """
    Enqueue a withdrawal task for processing by a background worker.
    
    In a real implementation, this would publish to Kafka, RabbitMQ, etc.
    For now, just log it.
    """
    logger.info(f"Enqueueing withdrawal task: Transaction {transaction_id}, {amount} {currency}")
    
    # Replace this with actual queue integration in real implementation
    # For example:
    #
    # from app.core.kafka import produce
    # await produce(
    #     topic="withdrawals",
    #     key=transaction_id,
    #     value={
    #         "transaction_id": transaction_id,
    #         "user_id": user_id,
    #         "amount": str(amount),
    #         "currency": currency,
    #         "bank_card_id": bank_card_id,
    #         "timestamp": datetime.now().isoformat()
    #     }
    # )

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
    token_data = await get_token_data(credentials)
    user_id = get_user_id_from_token(token_data)
    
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
    token_data = await get_token_data(credentials)
    user_id = get_user_id_from_token(token_data)
    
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
    user_id: str,
    currency: str,
    amount: Decimal,
    operation: str,  # "add" or "subtract"
    db: Session
) -> Dict:
    """
    Update a user's wallet balance for a specific currency.
    Uses an atomic database transaction to ensure consistency.
    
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
    
    # Track if we need to commit the transaction
    should_commit = False
    if not db.in_transaction():
        # Start a transaction if one is not already in progress
        db.begin()
        should_commit = True
        logger.debug(f"Started new transaction for wallet update: {user_id}, {currency}, {amount}, {operation}")
    
    try:
        # Acquire a row-level lock on the wallet record
        # FOR UPDATE ensures the record is locked until transaction completes
        wallet = db.query(Wallet).filter(
            Wallet.user_id == user_id,
            Wallet.currency == currency
        ).with_for_update().first()
        
        # If wallet doesn't exist, create it (for 'add' operations only)
        if not wallet and operation == "add":
            wallet = Wallet(
                user_id=user_id,
                currency=currency,
                balance=Decimal("0.0")
            )
            db.add(wallet)
        elif not wallet:
            if should_commit:
                db.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Wallet for currency {currency} not found"
            )
        
        # Update balance
        if operation == "add":
            wallet.balance += amount
        else:  # subtract
            if wallet.balance < amount:
                if should_commit:
                    db.rollback()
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
        
        # Commit only if we started the transaction
        if should_commit:
            db.commit()
            logger.debug(f"Committed wallet update transaction: {user_id}, {currency}, {amount}, {operation}")
        
        # Return the updated wallet
        return wallet.as_dict
        
    except HTTPException:
        # Let HTTPExceptions pass through, but rollback if we started the transaction
        if should_commit:
            db.rollback()
        raise
    except SQLAlchemyError as e:
        # Always rollback on database errors if we started the transaction
        if should_commit:
            db.rollback()
        logger.error(f"Database error updating wallet balance: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error updating wallet balance"
        )
    except Exception as e:
        # Always rollback on unexpected errors if we started the transaction
        if should_commit:
            db.rollback()
        logger.error(f"Error updating wallet balance: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while updating wallet balance"
        )

async def debit_wallet_with_advisory_lock(
    db: Session,
    user_id: str,
    currency: str,
    amount: Decimal,
    reference_id: str,
    description: str
) -> Dict:
    """
    Debit a user's wallet with an advisory lock to prevent race conditions.
    Uses pg_advisory_xact_lock to lock the user's wallet until the transaction completes.
    This method ensures the debit operation and transaction record creation are atomic.
    
    Args:
        db: Database session
        user_id: User ID
        currency: Currency code (IRT, XAU, XAG)
        amount: Amount to debit (must be positive)
        reference_id: Reference ID (e.g., order ID)
        description: Transaction description
        
    Returns:
        Dict: Updated wallet information and transaction details
        
    Raises:
        HTTPException: If operation fails or insufficient funds
    """
    if amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Amount must be positive"
        )
    
    # Track if we need to commit the transaction
    should_commit = False
    if not db.in_transaction():
        # Start a transaction if one is not already in progress
        db.begin()
        should_commit = True
        logger.debug(f"Started new transaction for wallet debit: {user_id}, {currency}, {amount}")
    
    try:
        # Convert user_id to a stable integer for advisory lock
        # We use hashtext function in PostgreSQL to convert the string ID to a bigint
        lock_query = """
        SELECT pg_advisory_xact_lock(hashtext($1)::bigint);
        """
        await db.execute(lock_query, (user_id,))
        logger.debug(f"Acquired advisory lock for user: {user_id}")
        
        # Now that we have the lock, get the wallet record
        wallet = db.query(Wallet).filter(
            Wallet.user_id == user_id,
            Wallet.currency == currency
        ).with_for_update().first()
        
        if not wallet:
            if should_commit:
                db.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Wallet for currency {currency} not found"
            )
        
        # Check if sufficient balance
        if wallet.balance < amount:
            if should_commit:
                db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient balance in {currency} wallet"
            )
        
        # Create transaction record first before updating balance
        # This ensures we have a record of the attempted operation
        transaction_id = str(uuid.uuid4())
        transaction = WalletTransaction(
            id=transaction_id,
            user_id=user_id,
            type="withdraw",
            amount=amount,
            currency=currency,
            status="completed",
            reference_id=reference_id,
            description=description
        )
        db.add(transaction)
        
        # Update wallet balance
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
        
        # Commit only if we started the transaction
        if should_commit:
            db.commit()
            logger.debug(f"Committed wallet debit transaction: {user_id}, {currency}, {amount}, txid: {transaction_id}")
        
        # Return the updated wallet and transaction
        return {
            "wallet": wallet.as_dict,
            "transaction": {
                "id": transaction_id,
                "user_id": user_id,
                "type": "withdraw",
                "amount": amount,
                "currency": currency,
                "status": "completed",
                "reference_id": reference_id,
                "description": description,
                "created_at": transaction.created_at.isoformat()
            }
        }
    except HTTPException:
        # Let HTTPExceptions pass through, but rollback if we started the transaction
        if should_commit:
            db.rollback()
        raise
    except SQLAlchemyError as e:
        # Always rollback on database errors if we started the transaction
        if should_commit:
            db.rollback()
        logger.error(f"Database error during wallet debit: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error during wallet debit"
        )
    except Exception as e:
        # Always rollback on unexpected errors if we started the transaction
        if should_commit:
            db.rollback()
        logger.error(f"Error during wallet debit: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred during wallet debit"
        )

async def publish_notification(user_id: str, notification_id: str):
    """Publish a notification to Redis stream."""
    try:
        # Get notification from database
        notification = await Notification.filter(id=notification_id).first()
        if not notification:
            logger.error(f"Notification {notification_id} not found")
            return
        
        # Publish to Redis stream
        redis_conn = await get_redis_conn()
        stream_key = f"notifications:{user_id}"
        notification_data = {
            "id": notification_id,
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
        logger.error(f"Error publishing notification: {str(e)}") 