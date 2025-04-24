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

# Configure logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(prefix="/withdraw", tags=["withdraw"])

# Pydantic models
class WithdrawRequest(BaseModel):
    """Request for withdrawing funds."""
    amount: Decimal = Field(..., gt=0, description="Amount to withdraw")
    currency: str = Field(..., description="Currency code (IRT, XAU)")
    bank_card_id: str = Field(..., description="Bank card ID for withdrawal")
    description: Optional[str] = Field(None, description="Transaction description")
    
    @validator('amount')
    def check_withdrawal_amount(cls, v):
        """Ensure withdrawal amount is reasonable."""
        if v < 10:  # Minimum withdrawal amount
            raise ValueError("Withdrawal amount must be at least 10")
        return v

    @validator('currency')
    def check_currency(cls, v):
        """Check if currency is valid."""
        valid_currencies = ['IRT', 'XAU']
        if v not in valid_currencies:
            raise ValueError(f"Currency must be one of {valid_currencies}")
        return v

class WithdrawResponse(BaseModel):
    """Response for a withdrawal request."""
    transaction_id: str
    user_id: str
    amount: Decimal
    currency: str
    status: str
    created_at: str
    reference_id: Optional[str] = None
    description: Optional[str] = None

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

@router.post("", response_model=WithdrawResponse, status_code=201)
async def create_withdrawal(
    request: WithdrawRequest,
    background_tasks: BackgroundTasks,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Create a withdrawal request.
    
    This endpoint creates a transaction record for a withdrawal and enqueues it
    in a Kafka topic for processing by the withdrawal service.
    """
    try:
        # Get user ID from token
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # In a real implementation, check if user has sufficient balance
        # For now, assume they do (placeholder)
        
        # Create transaction record
        transaction_id = uuid.uuid4()
        reference_id = f"WD-{transaction_id.hex[:8]}"
        
        # Create a transaction record in the database
        transaction = await WalletTransaction.create(
            id=transaction_id,
            user_id=user_id,
            type="withdraw",
            amount=request.amount,
            currency=request.currency,
            status="pending",
            reference_id=reference_id,
            description=request.description or f"Withdrawal to bank card {request.bank_card_id[-4:]}"
        )
        
        # Prepare transaction data for Kafka
        transaction_data = {
            "id": str(transaction_id),
            "user_id": user_id,
            "type": "withdraw",
            "amount": float(request.amount),
            "currency": request.currency,
            "status": "pending",
            "bank_card_id": request.bank_card_id,
            "reference_id": reference_id,
            "description": transaction.description,
            "created_at": transaction.created_at.isoformat()
        }
        
        # Enqueue in Kafka for processing (async)
        background_tasks.add_task(enqueue_in_kafka, transaction_data)
        
        # Also enqueue in Redis for local processing/backup
        async def enqueue_in_redis():
            try:
                redis_client = await get_redis_client()
                
                # Add to withdraw queue
                queue_key = "queue:withdrawals"
                await redis_client.lpush(queue_key, json.dumps(transaction_data))
                
                # Publish event for real-time updates
                event_channel = "events:withdrawals"
                event_data = {
                    "type": "withdrawal_created",
                    "withdrawal": transaction_data
                }
                await redis_client.publish(event_channel, json.dumps(event_data))
                
                logger.info(f"Withdrawal {transaction_id} published to Redis queue")
            except Exception as e:
                logger.error(f"Error publishing to Redis: {str(e)}")
        
        background_tasks.add_task(enqueue_in_redis)
        
        # Create notification for user
        async def send_notification():
            try:
                notification = await Notification.create(
                    id=uuid.uuid4(),
                    user_id=user_id,
                    title="درخواست برداشت",
                    message=f"درخواست برداشت {request.amount} {request.currency} با موفقیت ثبت شد و در حال بررسی است.",
                    type="info",
                    read=False,
                    action_url=f"/customer/withdrawal/{transaction_id}"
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
            except Exception as e:
                logger.error(f"Error sending notification: {str(e)}")
        
        background_tasks.add_task(send_notification)
        
        # Return response
        return WithdrawResponse(
            transaction_id=str(transaction_id),
            user_id=user_id,
            amount=request.amount,
            currency=request.currency,
            status="pending",
            created_at=transaction.created_at.isoformat(),
            reference_id=reference_id,
            description=transaction.description
        )
    
    except Exception as e:
        logger.error(f"Error processing withdrawal: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process withdrawal: {str(e)}"
        ) 