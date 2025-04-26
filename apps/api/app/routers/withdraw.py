"""
Withdrawal endpoint for transferring funds from user wallets to bank accounts.

This module provides a FastAPI router for handling withdrawal requests,
including creating transactions and enqueueing them in Kafka.
"""

import json
import logging
import uuid
from datetime import datetime
from typing import Optional
from decimal import Decimal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Header, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, validator

from app.models import WalletTransaction, Notification
from app.core.rate_limit import rate_limit
from app.services.notifications import get_redis_conn, get_user_id_from_token
from app.core.redis import get_redis_client
from app.db.session import get_db
from app.models.wallet import Wallet, CurrencyType, WalletTransaction, TransactionDirection
from app.models.user import User
from app.services.auth import get_current_user
from app.models.audit import AuditLog, AuditActionType

# Configure logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(
    prefix="/withdraw",
    tags=["withdrawals"],
    responses={404: {"description": "Not found"}},
)

# Pydantic models
class WithdrawRequest(BaseModel):
    """Request for withdrawing funds."""
    currency: CurrencyType
    amount: Decimal = Field(..., gt=0, description="Amount to withdraw")
    destination_address: str = Field(..., description="Bank account or crypto address for withdrawal")
    note: Optional[str] = Field(None, description="Additional notes for the withdrawal")
    
    @validator('amount')
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError('Amount must be greater than 0')
        return v

class WithdrawResponse(BaseModel):
    """Response for a withdrawal request."""
    transaction_id: str
    currency: CurrencyType
    amount: Decimal
    status: str
    estimated_completion_time: str

# Kafka helper functions - to be moved to a separate module in production
async def enqueue_in_kafka(transaction: dict):
    """
    Enqueue a transaction in Kafka topic 'withdraw.request'.
    
    Note: This is a placeholder implementation. In a production environment,
    this would use a proper Kafka client library.
    """
    try:
        logger.info(f"Enqueuing transaction {transaction['id']} in Kafka topic withdraw.request")
        # In a real implementation, we would use a Kafka producer to send the message
        # For now, we'll just log it
        logger.info(f"Transaction data: {json.dumps(transaction)}")
        
        # In production, this would be something like:
        # from app.core.kafka import get_kafka_producer
        # producer = await get_kafka_producer()
        # await producer.send_and_wait(
        #     topic="withdraw.request",
        #     value=json.dumps(transaction).encode("utf-8"),
        #     key=str(transaction["user_id"]).encode("utf-8")
        # )
        
        return True
    except Exception as e:
        logger.error(f"Error enqueuing in Kafka: {str(e)}")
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

@router.post("", response_model=WithdrawResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_withdrawal(
    withdraw_request: WithdrawRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a withdrawal request from a user's wallet.
    
    The funds will be immediately deducted from the user's wallet,
    and the withdrawal will be processed asynchronously.
    """
    # Check if the user has completed KYC for withdrawals
    if not current_user.has_completed_kyc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must complete identity verification before withdrawing"
        )
    
    # Check if within withdrawal limits
    if float(withdraw_request.amount) > current_user.withdrawal_limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Withdrawal exceeds your daily limit of {current_user.withdrawal_limit}"
        )
    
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
            detail=f"No wallet found for currency {withdraw_request.currency}"
        )
    
    # Check if sufficient balance
    if wallet.balance < float(withdraw_request.amount):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient balance. You have {wallet.balance} {withdraw_request.currency}"
        )
    
    # Generate transaction ID
    transaction_id = str(uuid.uuid4())
    
    # Deduct from wallet
    wallet.balance -= float(withdraw_request.amount)
    
    # Create wallet transaction
    transaction = WalletTransaction(
        id=transaction_id,
        wallet_id=wallet.id,
        user_id=str(current_user.id),
        amount=float(withdraw_request.amount),
        currency=withdraw_request.currency,
        direction=TransactionDirection.OUT,
        reference_id=transaction_id,
        reference_type="withdrawal",
        description=f"Withdrawal to {withdraw_request.destination_address}" + 
                    (f": {withdraw_request.note}" if withdraw_request.note else ""),
        balance_after=wallet.balance
    )
    db.add(transaction)
    
    # Log audit
    await log_audit(
        db=db,
        user_id=current_user.id,
        action=AuditActionType.WITHDRAWAL,
        resource_type="withdrawal",
        resource_id=transaction_id,
        description=f"Withdrawal of {withdraw_request.amount} {withdraw_request.currency} " + 
                   f"to {withdraw_request.destination_address}"
    )
    
    await db.commit()
    
    # Return response
    return WithdrawResponse(
        transaction_id=transaction_id,
        currency=withdraw_request.currency,
        amount=withdraw_request.amount,
        status="pending",
        estimated_completion_time="1-2 business days" if withdraw_request.currency == CurrencyType.IRT 
                               else "10-30 minutes"
    ) 