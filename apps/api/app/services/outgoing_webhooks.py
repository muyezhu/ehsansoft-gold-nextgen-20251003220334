"""
Outgoing webhook service with retry/backoff mechanism and dead-letter queue.

This module handles sending outgoing webhooks to external services with:
- Reliable delivery through Redis-based queuing
- Exponential backoff retry for failed deliveries 
- Dead-letter queue for persistently failing webhooks
- Admin interface for monitoring and replay
"""

import asyncio
import json
import logging
import time
import uuid
from datetime import datetime, timedelta
from enum import Enum
from typing import Any, Dict, List, Optional, Union

import httpx
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Path, Query, status
from pydantic import BaseModel, Field, HttpUrl

from app.core.config import settings
from app.core.redis import get_redis_client
from app.dependencies.admin import require_admin_role
from app.services.auth import get_current_user, User

# Configure logger
logger = logging.getLogger(__name__)

# Create router for webhook admin endpoints
router = APIRouter(
    prefix="/webhooks",
    tags=["Webhooks", "Admin"],
    dependencies=[Depends(require_admin_role)]
)

# Redis keys
WEBHOOK_QUEUE_KEY = "webhooks:queue"
WEBHOOK_PROCESSING_KEY = "webhooks:processing"
WEBHOOK_DEAD_LETTER_KEY = "webhooks:dead_letter"
WEBHOOK_HISTORY_KEY = "webhooks:history"


class WebhookStatus(str, Enum):
    """Status of a webhook delivery attempt."""
    PENDING = "pending"
    PROCESSING = "processing"
    DELIVERED = "delivered"
    FAILED = "failed"
    DEAD_LETTER = "dead_letter"


class WebhookEvent(BaseModel):
    """A webhook event to be delivered to an external service."""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    event_type: str
    url: HttpUrl
    payload: Dict[str, Any]
    headers: Dict[str, str] = Field(default_factory=dict)
    created_at: float = Field(default_factory=time.time)
    status: WebhookStatus = WebhookStatus.PENDING
    retry_count: int = 0
    max_retries: int = 5
    next_retry: Optional[float] = None
    last_attempt: Optional[float] = None
    last_error: Optional[str] = None
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class WebhookDeliveryResult(BaseModel):
    """Result of a webhook delivery attempt."""
    webhook_id: str
    success: bool
    status_code: Optional[int] = None
    response: Optional[str] = None
    error: Optional[str] = None
    attempt_time: float = Field(default_factory=time.time)


class WebhookStats(BaseModel):
    """Statistics about webhook processing."""
    queue_size: int
    processing_count: int
    dead_letter_count: int
    history_count: int


class WebhookBatch(BaseModel):
    """A batch of webhooks."""
    webhooks: List[WebhookEvent]
    total: int


async def queue_webhook(
    event_type: str,
    url: str,
    payload: Dict[str, Any],
    headers: Optional[Dict[str, str]] = None,
    max_retries: int = 5
) -> str:
    """
    Queue a webhook for delivery.
    
    Args:
        event_type: Type of event
        url: Webhook URL to deliver to
        payload: JSON payload to send
        headers: Optional HTTP headers
        max_retries: Maximum number of retry attempts
        
    Returns:
        ID of the queued webhook
    """
    webhook = WebhookEvent(
        event_type=event_type,
        url=url,
        payload=payload,
        headers=headers or {},
        max_retries=max_retries
    )
    
    # Add to Redis queue
    redis_client = await get_redis_client()
    await redis_client.lpush(WEBHOOK_QUEUE_KEY, webhook.json())
    
    logger.info(f"Queued webhook {webhook.id} of type {event_type} to {url}")
    return webhook.id


async def process_webhooks_task():
    """
    Background task to process queued webhooks.
    
    This function runs continuously, picking up webhooks from the queue,
    attempting delivery, and handling retries or moving to dead-letter queue.
    """
    logger.info("Starting webhook processing task")
    
    try:
        while True:
            try:
                # Get Redis client
                redis_client = await get_redis_client()
                
                # Check for due webhooks to retry
                current_time = time.time()
                processing_webhooks = await redis_client.hgetall(WEBHOOK_PROCESSING_KEY)
                
                for webhook_id, webhook_json in processing_webhooks.items():
                    try:
                        webhook = WebhookEvent.parse_raw(webhook_json)
                        
                        # Check if it's time to retry
                        if webhook.next_retry and webhook.next_retry <= current_time:
                            logger.info(f"Moving webhook {webhook.id} back to queue for retry #{webhook.retry_count + 1}")
                            
                            # Remove from processing set
                            await redis_client.hdel(WEBHOOK_PROCESSING_KEY, webhook_id)
                            
                            # Add back to queue
                            await redis_client.lpush(WEBHOOK_QUEUE_KEY, webhook.json())
                    except Exception as e:
                        logger.error(f"Error processing webhook {webhook_id} for retry: {str(e)}")
                
                # Get next webhook from queue
                webhook_data = await redis_client.rpop(WEBHOOK_QUEUE_KEY)
                if not webhook_data:
                    # No webhooks in queue, wait before checking again
                    await asyncio.sleep(1)
                    continue
                
                # Parse webhook
                webhook = WebhookEvent.parse_raw(webhook_data)
                webhook.status = WebhookStatus.PROCESSING
                webhook.last_attempt = time.time()
                
                # Add to processing set
                await redis_client.hset(
                    WEBHOOK_PROCESSING_KEY,
                    webhook.id,
                    webhook.json()
                )
                
                # Attempt delivery
                logger.info(f"Delivering webhook {webhook.id} to {webhook.url} (attempt {webhook.retry_count + 1}/{webhook.max_retries + 1})")
                
                try:
                    async with httpx.AsyncClient(timeout=10.0) as client:
                        response = await client.post(
                            str(webhook.url),
                            json=webhook.payload,
                            headers=webhook.headers
                        )
                        
                        # Record result
                        result = WebhookDeliveryResult(
                            webhook_id=webhook.id,
                            success=response.status_code >= 200 and response.status_code < 300,
                            status_code=response.status_code,
                            response=response.text[:1000] if response.text else None
                        )
                        
                        if result.success:
                            # Success! Remove from processing and add to history
                            await redis_client.hdel(WEBHOOK_PROCESSING_KEY, webhook.id)
                            
                            webhook.status = WebhookStatus.DELIVERED
                            await redis_client.hset(
                                WEBHOOK_HISTORY_KEY,
                                webhook.id,
                                webhook.json()
                            )
                            
                            logger.info(f"Successfully delivered webhook {webhook.id} to {webhook.url}")
                        else:
                            # Failed, but may retry
                            await handle_delivery_failure(
                                redis_client,
                                webhook,
                                f"HTTP {response.status_code}: {response.text[:100] if response.text else 'No response body'}"
                            )
                    
                except Exception as e:
                    # Connection error or other exception
                    logger.error(f"Error delivering webhook {webhook.id} to {webhook.url}: {str(e)}")
                    
                    # Record result
                    result = WebhookDeliveryResult(
                        webhook_id=webhook.id,
                        success=False,
                        error=str(e)
                    )
                    
                    await handle_delivery_failure(
                        redis_client,
                        webhook,
                        str(e)
                    )
                
            except asyncio.CancelledError:
                raise
            except Exception as e:
                logger.error(f"Error in webhook processing task: {str(e)}")
                await asyncio.sleep(5)  # Wait before retrying the main loop
    
    except asyncio.CancelledError:
        logger.info("Webhook processing task cancelled")


async def handle_delivery_failure(redis_client, webhook: WebhookEvent, error_message: str):
    """
    Handle a webhook delivery failure with retry logic or move to dead-letter queue.
    
    Args:
        redis_client: Redis client
        webhook: The webhook that failed delivery
        error_message: Error message from the failed attempt
    """
    webhook.retry_count += 1
    webhook.last_error = error_message
    
    if webhook.retry_count <= webhook.max_retries:
        # Calculate next retry with exponential backoff
        # Base delay is 30 seconds, then 1 min, 2 min, 4 min, 8 min
        delay = 30 * (2 ** (webhook.retry_count - 1))
        webhook.next_retry = time.time() + delay
        
        logger.info(
            f"Webhook {webhook.id} delivery failed. "
            f"Will retry in {delay} seconds (attempt {webhook.retry_count}/{webhook.max_retries})"
        )
        
        # Update in processing set
        await redis_client.hset(
            WEBHOOK_PROCESSING_KEY,
            webhook.id,
            webhook.json()
        )
    else:
        # Max retries reached, move to dead-letter queue
        logger.warning(
            f"Webhook {webhook.id} delivery failed after {webhook.retry_count} attempts. "
            f"Moving to dead-letter queue. Last error: {error_message}"
        )
        
        webhook.status = WebhookStatus.DEAD_LETTER
        
        # Remove from processing
        await redis_client.hdel(WEBHOOK_PROCESSING_KEY, webhook.id)
        
        # Add to dead-letter queue
        await redis_client.hset(
            WEBHOOK_DEAD_LETTER_KEY,
            webhook.id,
            webhook.json()
        )


# Start the webhook processing task on application startup
async def start_webhook_processor():
    """Start the webhook processor background task."""
    asyncio.create_task(process_webhooks_task())


# Admin API endpoints
@router.get("/stats", response_model=WebhookStats)
async def get_webhook_stats():
    """
    Get statistics about webhook processing.
    
    Returns:
        Statistics about queue sizes and counts
    """
    redis_client = await get_redis_client()
    
    # Get counts
    queue_size = await redis_client.llen(WEBHOOK_QUEUE_KEY)
    processing_count = await redis_client.hlen(WEBHOOK_PROCESSING_KEY)
    dead_letter_count = await redis_client.hlen(WEBHOOK_DEAD_LETTER_KEY)
    history_count = await redis_client.hlen(WEBHOOK_HISTORY_KEY)
    
    return WebhookStats(
        queue_size=queue_size,
        processing_count=processing_count,
        dead_letter_count=dead_letter_count,
        history_count=history_count
    )


@router.get("/dead-letter", response_model=WebhookBatch)
async def get_dead_letter_queue(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0)
):
    """
    Get webhooks in the dead-letter queue.
    
    Args:
        limit: Maximum number of webhooks to return
        offset: Offset for pagination
        
    Returns:
        Batch of webhooks in the dead-letter queue
    """
    redis_client = await get_redis_client()
    
    # Get all dead letter webhooks
    all_webhooks = await redis_client.hgetall(WEBHOOK_DEAD_LETTER_KEY)
    total = len(all_webhooks)
    
    # Sort by timestamp, newest first
    sorted_webhooks = []
    for webhook_id, webhook_json in all_webhooks.items():
        try:
            webhook = WebhookEvent.parse_raw(webhook_json)
            sorted_webhooks.append(webhook)
        except Exception as e:
            logger.error(f"Error parsing webhook {webhook_id}: {str(e)}")
    
    sorted_webhooks.sort(key=lambda w: w.last_attempt or 0, reverse=True)
    
    # Apply pagination
    paginated = sorted_webhooks[offset:offset + limit]
    
    return WebhookBatch(webhooks=paginated, total=total)


@router.post("/replay/{webhook_id}", status_code=status.HTTP_202_ACCEPTED)
async def replay_webhook(webhook_id: str = Path(..., description="ID of the webhook to replay")):
    """
    Replay a webhook from the dead-letter queue.
    
    Args:
        webhook_id: ID of the webhook to replay
        
    Returns:
        Success message
        
    Raises:
        HTTPException: If the webhook is not found
    """
    redis_client = await get_redis_client()
    
    # Check if webhook exists in dead-letter queue
    webhook_data = await redis_client.hget(WEBHOOK_DEAD_LETTER_KEY, webhook_id)
    if not webhook_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Webhook {webhook_id} not found in dead-letter queue"
        )
    
    # Parse webhook
    webhook = WebhookEvent.parse_raw(webhook_data)
    
    # Reset retry count and status
    webhook.retry_count = 0
    webhook.status = WebhookStatus.PENDING
    webhook.next_retry = None
    webhook.last_attempt = None
    
    # Remove from dead-letter queue
    await redis_client.hdel(WEBHOOK_DEAD_LETTER_KEY, webhook_id)
    
    # Add back to processing queue
    await redis_client.lpush(WEBHOOK_QUEUE_KEY, webhook.json())
    
    logger.info(f"Replaying webhook {webhook_id} from dead-letter queue")
    
    return {"status": "accepted", "message": f"Webhook {webhook_id} queued for replay"}


@router.delete("/dead-letter/{webhook_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_dead_letter_webhook(
    webhook_id: str = Path(..., description="ID of the webhook to delete")
):
    """
    Delete a webhook from the dead-letter queue.
    
    Args:
        webhook_id: ID of the webhook to delete
        
    Raises:
        HTTPException: If the webhook is not found
    """
    redis_client = await get_redis_client()
    
    # Check if webhook exists
    exists = await redis_client.hexists(WEBHOOK_DEAD_LETTER_KEY, webhook_id)
    if not exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Webhook {webhook_id} not found in dead-letter queue"
        )
    
    # Delete from dead-letter queue
    await redis_client.hdel(WEBHOOK_DEAD_LETTER_KEY, webhook_id)
    
    logger.info(f"Deleted webhook {webhook_id} from dead-letter queue")


@router.post("/replay-all", status_code=status.HTTP_202_ACCEPTED)
async def replay_all_dead_letter():
    """
    Replay all webhooks in the dead-letter queue.
    
    Returns:
        Count of webhooks queued for replay
    """
    redis_client = await get_redis_client()
    
    # Get all dead letter webhooks
    all_webhooks = await redis_client.hgetall(WEBHOOK_DEAD_LETTER_KEY)
    count = 0
    
    # Process each webhook
    for webhook_id, webhook_json in all_webhooks.items():
        try:
            webhook = WebhookEvent.parse_raw(webhook_json)
            
            # Reset retry count and status
            webhook.retry_count = 0
            webhook.status = WebhookStatus.PENDING
            webhook.next_retry = None
            webhook.last_attempt = None
            
            # Add back to processing queue
            await redis_client.lpush(WEBHOOK_QUEUE_KEY, webhook.json())
            
            # Remove from dead-letter queue
            await redis_client.hdel(WEBHOOK_DEAD_LETTER_KEY, webhook_id)
            
            count += 1
        except Exception as e:
            logger.error(f"Error replaying webhook {webhook_id}: {str(e)}")
    
    logger.info(f"Replayed {count} webhooks from dead-letter queue")
    
    return {"status": "accepted", "count": count} 