"""
Withdrawal endpoint for transferring funds from user wallets to bank accounts.

This module provides a FastAPI router for handling withdrawal requests,
including creating transactions and enqueueing them in Redis.
"""

import json
import logging
import uuid
from datetime import datetime
from typing import Optional
from decimal import Decimal
import decimal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Header, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, validator, condecimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models import WalletTransaction, Notification
from app.core.rate_limit import rate_limit
from app.services.notifications import get_redis_conn, get_user_id_from_token
from app.core.redis import get_redis_client, RedisChannel
from app.db.session import get_db
from app.models.wallet import Wallet, CurrencyType, WalletTransaction, TransactionDirection
from app.models.user import User
from app.services.auth import get_current_user
from app.models.audit import AuditLog, AuditActionType
from app.services.ledger import post_entry, AccountType
from app.dependencies.authenticated_user import require_verified_email_and_mfa, CurrentUser, SecureUser
from app.validation.validators import (
    validate_amount, 
    validate_withdrawal_destination,
    validate_bank_account,
    validate_bank_card,
    validate_sheba,
    sanitize_input
)
from app.validation.base import APIError, ErrorCode

# Configure logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(
    prefix="/withdraw",
    tags=["withdrawals"],
    responses={404: {"description": "Not found"}},
    dependencies=[Depends(get_current_active_user)],
)

# Constants for withdrawal fees
WITHDRAWAL_FEE_PERCENT = 0.1  # 0.1% fee
MIN_WITHDRAWAL_FEE = 10000  # 10,000 IRT minimum fee
MAX_WITHDRAWAL_FEE = 50000  # 50,000 IRT maximum fee

# Redis queue name
WITHDRAWAL_QUEUE = "withdrawals:pending"

# Pydantic models with enhanced validation
class WithdrawRequest(BaseModel):
    """Request for withdrawing funds."""
    currency: CurrencyType
    amount: condecimal(ge=10000, decimal_places=0) = Field(..., description="Amount to withdraw (min 10,000)")
    destination_address: str = Field(..., min_length=8, max_length=50, description="Bank account or crypto address for withdrawal")
    destination_type: str = Field("bank_account", description="Type of destination (bank_account, card, sheba)")
    note: Optional[str] = Field(None, max_length=500, description="Additional notes for the withdrawal")
    
    @validator('amount')
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError('Amount must be greater than 0')
        return v
    
    @validator('destination_address')
    def validate_destination(cls, v, values):
        # This is a basic check - the full validation happens in the endpoint
        # to provide better error messages
        if not v or len(v.strip()) < 8:
            raise ValueError('Destination address is too short')
        return v
    
    @validator('note')
    def sanitize_note(cls, v):
        if v:
            return sanitize_input(v, max_length=500)
        return v

class WithdrawResponse(BaseModel):
    """Response for a withdrawal request."""
    transaction_id: str
    currency: CurrencyType
    amount: Decimal
    fee: Decimal
    net_amount: Decimal
    status: str
    estimated_completion_time: str
    destination_address: str
    destination_type: str

def calculate_withdrawal_fee(amount: Decimal) -> Decimal:
    """
    Calculate withdrawal fee based on amount.
    
    Args:
        amount: Withdrawal amount
        
    Returns:
        Fee amount
    """
    fee = amount * Decimal(str(WITHDRAWAL_FEE_PERCENT / 100))
    
    # Apply minimum and maximum fee limits
    if fee < Decimal(MIN_WITHDRAWAL_FEE):
        fee = Decimal(MIN_WITHDRAWAL_FEE)
    elif fee > Decimal(MAX_WITHDRAWAL_FEE):
        fee = Decimal(MAX_WITHDRAWAL_FEE)
        
    return fee

async def enqueue_in_redis(transaction: dict):
    """
    Enqueue a transaction in Redis queue for withdrawal processing.
    
    Args:
        transaction: The transaction details to enqueue
        
    Returns:
        Success status
    """
    try:
        redis_client = await get_redis_client()
        
        # Convert transaction to JSON string
        transaction_json = json.dumps(transaction)
        
        # Push to Redis list
        await redis_client.lpush(WITHDRAWAL_QUEUE, transaction_json)
        
        # Publish an event that a new withdrawal has been queued
        await redis_client.publish(
            RedisChannel.SYSTEM_EVENTS, 
            json.dumps({
                "event": "withdrawal_queued",
                "transaction_id": transaction["id"],
                "timestamp": datetime.utcnow().isoformat()
            })
        )
        
        logger.info(f"Enqueued withdrawal transaction {transaction['id']} in Redis queue {WITHDRAWAL_QUEUE}")
        return True
    except Exception as e:
        logger.error(f"Error enqueueing in Redis: {str(e)}")
        return False

async def log_audit(db: AsyncSession, user_id: int, action: AuditActionType, 
                   resource_type: str, resource_id: str, description: str):
    """Create an audit log entry."""
    audit_log = AuditLog(
        id=str(uuid.uuid4()),
        user_id=str(user_id),
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        description=description,
        hash=f"mock-hash-{uuid.uuid4()}"  # In real implementation, compute a proper hash
    )
    db.add(audit_log)
    await db.commit()

@router.post(
    "",
    response_model=WithdrawResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new withdrawal request",
    dependencies=[Depends(require_verified_email_and_mfa)]
)
async def create_withdrawal(
    withdraw_request: WithdrawRequest,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db),
    background_tasks: BackgroundTasks = None
):
    """
    Create a withdrawal request from a user's wallet.
    
    The funds will be immediately deducted from the user's wallet,
    and the withdrawal will be processed asynchronously.
    
    - **currency**: Currency code (e.g., IRT)
    - **amount**: Amount to withdraw (minimum 10,000)
    - **destination_address**: Bank account, card number, or SHEBA
    - **destination_type**: Type of destination (bank_account, card, sheba)
    - **note**: Optional notes for the withdrawal
    """
    # Log the withdrawal attempt for security monitoring
    logger.info(
        f"Withdrawal attempt: {withdraw_request.amount} {withdraw_request.currency}", 
        extra={
            "user_id": current_user.id,
            "ip": current_user.last_login_ip,
            "amount": str(withdraw_request.amount),
            "currency": withdraw_request.currency,
            "destination_type": withdraw_request.destination_type,
        }
    )
    
    # Check if the user has completed KYC for withdrawals
    if not current_user.has_completed_kyc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=APIError(
                code=ErrorCode.FORBIDDEN,
                message="You must complete identity verification before withdrawing"
            ).dict()
        )
    
    # Check if within withdrawal limits
    if float(withdraw_request.amount) > current_user.withdrawal_limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.LIMIT_EXCEEDED,
                message=f"Withdrawal exceeds your daily limit of {current_user.withdrawal_limit}"
            ).dict()
        )
    
    # Validate destination address based on type
    try:
        validated_destination = validate_withdrawal_destination(
            withdraw_request.currency,
            withdraw_request.destination_address,
            withdraw_request.destination_type
        )
    except HTTPException as e:
        # Re-raise the exception from the validator
        raise e
    
    # Find the wallet for this currency
    wallet_query = select(Wallet).where(
        Wallet.user_id == current_user.id,
        Wallet.currency == withdraw_request.currency
    )
    result = await db.execute(wallet_query)
    wallet = result.scalar_one_or_none()
    
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=APIError(
                code=ErrorCode.NOT_FOUND,
                message=f"No wallet found for currency {withdraw_request.currency}"
            ).dict()
        )
    
    # Validate amount
    try:
        validated_amount = validate_amount(
            withdraw_request.amount,
            min_value=Decimal("10000"), 
            max_value=min(Decimal(str(wallet.balance)), Decimal("1000000000"))
        )
    except HTTPException as e:
        # Re-raise the exception from the validator
        raise e
    
    # Calculate withdrawal fee
    fee = calculate_withdrawal_fee(validated_amount)
    net_amount = validated_amount - fee
    
    # Check if sufficient balance
    if wallet.balance < float(validated_amount):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INSUFFICIENT_FUNDS,
                message=f"Insufficient balance. Available: {wallet.balance}, Required: {validated_amount}"
            ).dict()
        )
    
    # Generate a unique transaction ID
    transaction_id = str(uuid.uuid4())
    
    # Create a transaction record
    transaction = WalletTransaction(
        id=transaction_id,
        wallet_id=wallet.id,
        user_id=current_user.id,
        amount=float(validated_amount),
        fee=float(fee),
        direction=TransactionDirection.OUTGOING,
        status="PENDING",
        destination_address=validated_destination,
        destination_type=withdraw_request.destination_type,
        note=withdraw_request.note,
        created_at=datetime.utcnow(),
    )
    
    # Deduct funds from wallet
    wallet.balance -= float(validated_amount)
    
    # Post ledger entries
    await post_entry(
        db=db,
        from_account=AccountType.USER_WALLET,
        to_account=AccountType.WITHDRAWAL_PENDING,
        amount=float(validated_amount),
        currency=withdraw_request.currency,
        reference_id=transaction_id,
        description=f"Withdrawal request from user {current_user.id}"
    )
    
    # Create a fee entry if fee is non-zero
    if fee > 0:
        await post_entry(
            db=db,
            from_account=AccountType.WITHDRAWAL_PENDING,
            to_account=AccountType.PLATFORM_FEES,
            amount=float(fee),
            currency=withdraw_request.currency,
            reference_id=transaction_id,
            description=f"Withdrawal fee for transaction {transaction_id}"
        )
    
    # Save transaction and wallet update
    db.add(transaction)
    db.add(wallet)
    await db.commit()
    await db.refresh(transaction)
    
    # Create a notification
    notification = Notification(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        title="Withdrawal Request Received",
        content=f"Your withdrawal request for {validated_amount} {withdraw_request.currency} has been received and is being processed.",
        type="TRANSACTION",
        read=False,
        created_at=datetime.utcnow(),
        metadata=json.dumps({
            "transaction_id": transaction_id,
            "amount": str(validated_amount),
            "currency": withdraw_request.currency,
            "fee": str(fee),
        })
    )
    db.add(notification)
    await db.commit()
    
    # Enqueue for processing
    transaction_data = {
        "id": transaction_id,
        "user_id": current_user.id,
        "amount": str(validated_amount),
        "fee": str(fee),
        "net_amount": str(net_amount),
        "currency": withdraw_request.currency,
        "destination_address": validated_destination,
        "destination_type": withdraw_request.destination_type,
        "created_at": transaction.created_at.isoformat(),
    }
    
    # Use background task to avoid blocking the response
    if background_tasks:
        background_tasks.add_task(enqueue_in_redis, transaction_data)
    else:
        await enqueue_in_redis(transaction_data)
    
    # Log the audit entry
    await log_audit(
        db=db,
        user_id=current_user.id,
        action=AuditActionType.CREATE,
        resource_type="withdrawal",
        resource_id=transaction_id,
        description=f"Created withdrawal request for {validated_amount} {withdraw_request.currency}"
    )
    
    # Return the response
    return WithdrawResponse(
        transaction_id=transaction_id,
        currency=withdraw_request.currency,
        amount=validated_amount,
        fee=fee,
        net_amount=net_amount,
        status="PENDING",
        estimated_completion_time="Within 24 hours",
        destination_address=validated_destination,
        destination_type=withdraw_request.destination_type
    ) 