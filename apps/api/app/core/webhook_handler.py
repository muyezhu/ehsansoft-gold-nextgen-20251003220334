"""
Webhook Handling Framework

This module provides a robust framework for handling external webhooks with:
1. Idempotency to prevent duplicate processing
2. Signature verification for security
3. Error handling and recovery mechanisms
4. Retry logic for failed webhook processing
5. Audit logging for webhook events
"""

import json
import time
import hashlib
import hmac
import logging
import asyncio
from enum import Enum
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Callable, Awaitable, Tuple, Union
from pydantic import BaseModel
import redis.asyncio as redis

from app.core.config import settings
from app.services.redis import get_redis
from app.core.audit_log import create_audit_log, AuditLogAction

# Configure logger
logger = logging.getLogger("app.webhooks")

# Constants
WEBHOOK_PROCESS_LOCK_TIMEOUT = 60  # seconds
WEBHOOK_IDEMPOTENCY_TTL = 86400  # 24 hours in seconds
WEBHOOK_RETRY_DELAY = 60  # seconds

class WebhookSource(str, Enum):
    """Webhook sources supported by the application."""
    SUMSUB = "sumsub"
    ZARINPAL = "zarinpal"
    NOTIFICATION = "notification"
    PRICE = "price"
    CUSTOM = "custom"
    UNKNOWN = "unknown"

class WebhookStatus(str, Enum):
    """Status of a webhook processing."""
    RECEIVED = "received"
    PROCESSING = "processing"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    RETRYING = "retrying"

class WebhookEvent(BaseModel):
    """A webhook event to be processed."""
    id: str
    source: WebhookSource
    event_type: str
    timestamp: datetime
    payload: Dict[str, Any]
    headers: Optional[Dict[str, str]] = None
    signature: Optional[str] = None
    attempt: int = 1
    max_attempts: int = 3
    status: WebhookStatus = WebhookStatus.RECEIVED

class WebhookRecord(BaseModel):
    """Database record of a webhook."""
    id: str
    source: str
    event_type: str
    timestamp: datetime
    status: str
    attempts: int
    last_attempt: Optional[datetime] = None
    payload: Dict[str, Any]
    error: Optional[str] = None

class WebhookSignatureVerifier:
    """Base class for webhook signature verification."""
    
    def verify(self, payload: bytes, signature: str, secret: str) -> bool:
        """
        Verify the webhook signature.
        
        Args:
            payload: Raw webhook payload
            signature: Signature provided in the webhook request
            secret: Secret key for verification
            
        Returns:
            True if the signature is valid, False otherwise
        """
        raise NotImplementedError("Subclasses must implement this method")

class HmacSha256Verifier(WebhookSignatureVerifier):
    """HMAC-SHA256 signature verification."""
    
    def verify(self, payload: bytes, signature: str, secret: str) -> bool:
        """
        Verify using HMAC-SHA256.
        
        Args:
            payload: Raw webhook payload
            signature: Signature provided in the webhook request
            secret: Secret key for verification
            
        Returns:
            True if the signature is valid, False otherwise
        """
        computed_signature = hmac.new(
            secret.encode(),
            payload,
            hashlib.sha256
        ).hexdigest()
        
        return hmac.compare_digest(computed_signature, signature)

class SumSubSignatureVerifier(WebhookSignatureVerifier):
    """SumSub webhook signature verification."""
    
    def verify(self, payload: bytes, signature: str, secret: str) -> bool:
        """
        Verify SumSub webhook signature.
        
        Args:
            payload: Raw webhook payload
            signature: X-Signature header value
            secret: SumSub secret key
            
        Returns:
            True if the signature is valid, False otherwise
        """
        computed_signature = hmac.new(
            secret.encode(),
            payload,
            hashlib.sha1
        ).hexdigest()
        
        return hmac.compare_digest(computed_signature, signature)

# Map of webhook sources to signature verifiers
SIGNATURE_VERIFIERS = {
    WebhookSource.SUMSUB: SumSubSignatureVerifier(),
    WebhookSource.ZARINPAL: HmacSha256Verifier(),
    WebhookSource.NOTIFICATION: HmacSha256Verifier(),
    WebhookSource.PRICE: HmacSha256Verifier(),
    WebhookSource.CUSTOM: HmacSha256Verifier(),
}

# Map of webhook sources to secret keys
WEBHOOK_SECRETS = {
    WebhookSource.SUMSUB: settings.SUMSUB_SECRET_KEY,
    WebhookSource.ZARINPAL: settings.ZARINPAL_WEBHOOK_SECRET,
    WebhookSource.NOTIFICATION: settings.NOTIFICATION_WEBHOOK_SECRET,
    WebhookSource.PRICE: settings.PRICE_WEBHOOK_SECRET,
    WebhookSource.CUSTOM: settings.CUSTOM_WEBHOOK_SECRET,
}

async def is_duplicate_webhook(
    webhook_id: str, 
    source: WebhookSource,
    redis_client: redis.Redis
) -> bool:
    """
    Check if a webhook has already been processed.
    
    Args:
        webhook_id: Unique ID of the webhook
        source: Source of the webhook
        redis_client: Redis client
        
    Returns:
        True if the webhook is a duplicate, False otherwise
    """
    key = f"webhook:{source.value}:{webhook_id}"
    exists = await redis_client.exists(key)
    return bool(exists)

async def mark_webhook_processed(
    webhook_id: str,
    source: WebhookSource,
    status: WebhookStatus,
    redis_client: redis.Redis,
    ttl: int = WEBHOOK_IDEMPOTENCY_TTL
) -> None:
    """
    Mark a webhook as processed to prevent duplicate processing.
    
    Args:
        webhook_id: Unique ID of the webhook
        source: Source of the webhook
        status: Status of the webhook processing
        redis_client: Redis client
        ttl: Time-to-live in seconds
    """
    key = f"webhook:{source.value}:{webhook_id}"
    value = {
        "status": status.value,
        "processed_at": datetime.utcnow().isoformat(),
    }
    await redis_client.set(key, json.dumps(value), ex=ttl)

async def verify_webhook_signature(
    payload: bytes,
    signature: str,
    source: WebhookSource
) -> bool:
    """
    Verify the signature of a webhook.
    
    Args:
        payload: Raw webhook payload
        signature: Signature provided in the webhook request
        source: Source of the webhook
        
    Returns:
        True if the signature is valid, False otherwise
    """
    if source not in SIGNATURE_VERIFIERS:
        logger.warning(f"No signature verifier found for webhook source: {source}")
        return False
    
    if source not in WEBHOOK_SECRETS:
        logger.warning(f"No secret key found for webhook source: {source}")
        return False
    
    verifier = SIGNATURE_VERIFIERS[source]
    secret = WEBHOOK_SECRETS[source]
    
    return verifier.verify(payload, signature, secret)

async def acquire_processing_lock(
    webhook_id: str,
    source: WebhookSource,
    redis_client: redis.Redis,
    lock_timeout: int = WEBHOOK_PROCESS_LOCK_TIMEOUT
) -> bool:
    """
    Acquire a lock to process a webhook to prevent concurrent processing.
    
    Args:
        webhook_id: Unique ID of the webhook
        source: Source of the webhook
        redis_client: Redis client
        lock_timeout: Lock timeout in seconds
        
    Returns:
        True if the lock was acquired, False otherwise
    """
    lock_key = f"webhook:lock:{source.value}:{webhook_id}"
    acquired = await redis_client.set(lock_key, "1", nx=True, ex=lock_timeout)
    return bool(acquired)

async def release_processing_lock(
    webhook_id: str,
    source: WebhookSource,
    redis_client: redis.Redis
) -> None:
    """
    Release a webhook processing lock.
    
    Args:
        webhook_id: Unique ID of the webhook
        source: Source of the webhook
        redis_client: Redis client
    """
    lock_key = f"webhook:lock:{source.value}:{webhook_id}"
    await redis_client.delete(lock_key)

async def schedule_webhook_retry(
    webhook: WebhookEvent,
    redis_client: redis.Redis,
    delay: int = WEBHOOK_RETRY_DELAY
) -> bool:
    """
    Schedule a webhook for retry.
    
    Args:
        webhook: Webhook event to retry
        redis_client: Redis client
        delay: Delay in seconds before retry
        
    Returns:
        True if the webhook was scheduled for retry, False otherwise
    """
    # Check if max attempts reached
    if webhook.attempt >= webhook.max_attempts:
        logger.warning(f"Max retry attempts reached for webhook {webhook.id} from {webhook.source}")
        webhook.status = WebhookStatus.FAILED
        await store_webhook_record(webhook)
        return False
    
    # Increment attempt counter
    webhook.attempt += 1
    webhook.status = WebhookStatus.RETRYING
    
    # Store in Redis for retry
    retry_key = f"webhook:retry:{webhook.source.value}:{webhook.id}"
    retry_data = webhook.dict()
    retry_data["timestamp"] = retry_data["timestamp"].isoformat()
    
    # Schedule retry
    await redis_client.set(retry_key, json.dumps(retry_data), ex=delay)
    
    logger.info(f"Scheduled webhook {webhook.id} from {webhook.source} for retry in {delay}s (attempt {webhook.attempt}/{webhook.max_attempts})")
    
    # Store webhook record
    await store_webhook_record(webhook)
    
    return True

async def store_webhook_record(webhook: WebhookEvent) -> None:
    """
    Store a webhook record in the database.
    
    Args:
        webhook: Webhook event
    """
    # This would typically store in database, but for now we'll just log
    logger.info(f"Storing webhook record: {webhook.id} from {webhook.source} (status: {webhook.status})")
    
    # Create audit log entry
    await create_audit_log(
        action=AuditLogAction.WEBHOOK_PROCESSED,
        entity_id=webhook.id,
        entity_type=f"webhook.{webhook.source.value}",
        user_id=None,  # System action
        details={
            "source": webhook.source.value,
            "event_type": webhook.event_type,
            "status": webhook.status.value,
            "attempt": webhook.attempt,
        }
    )

async def process_webhook(
    webhook: WebhookEvent,
    handler: Callable[[WebhookEvent], Awaitable[Tuple[bool, Optional[str]]]],
    redis_client: redis.Redis = None
) -> Tuple[bool, Optional[str]]:
    """
    Process a webhook with proper idempotency and error handling.
    
    Args:
        webhook: Webhook event to process
        handler: Function to handle the webhook
        redis_client: Redis client (optional)
        
    Returns:
        Tuple of (success, error_message)
    """
    if redis_client is None:
        redis_client = await get_redis()
    
    # Check for duplicate webhook
    is_duplicate = await is_duplicate_webhook(webhook.id, webhook.source, redis_client)
    if is_duplicate:
        logger.info(f"Ignoring duplicate webhook {webhook.id} from {webhook.source}")
        return True, None
    
    # Try to acquire processing lock
    lock_acquired = await acquire_processing_lock(webhook.id, webhook.source, redis_client)
    if not lock_acquired:
        logger.warning(f"Cannot acquire lock for webhook {webhook.id} from {webhook.source}, already being processed")
        return False, "Webhook is already being processed"
    
    try:
        # Mark webhook as processing
        webhook.status = WebhookStatus.PROCESSING
        
        # Process webhook
        logger.info(f"Processing webhook {webhook.id} from {webhook.source} (attempt {webhook.attempt}/{webhook.max_attempts})")
        success, error = await handler(webhook)
        
        if success:
            # Mark webhook as succeeded
            webhook.status = WebhookStatus.SUCCEEDED
            await mark_webhook_processed(webhook.id, webhook.source, webhook.status, redis_client)
            logger.info(f"Successfully processed webhook {webhook.id} from {webhook.source}")
        else:
            # Schedule retry if needed
            retry_scheduled = await schedule_webhook_retry(webhook, redis_client)
            if not retry_scheduled:
                # Mark as failed if no retry scheduled
                webhook.status = WebhookStatus.FAILED
                await mark_webhook_processed(webhook.id, webhook.source, webhook.status, redis_client)
            
            logger.warning(f"Failed to process webhook {webhook.id} from {webhook.source}: {error}")
        
        # Store webhook record
        await store_webhook_record(webhook)
        
        return success, error
    finally:
        # Release lock
        await release_processing_lock(webhook.id, webhook.source, redis_client)

async def handle_webhook_request(
    source: WebhookSource,
    event_type: str,
    payload: Dict[str, Any],
    headers: Dict[str, str],
    handler: Callable[[WebhookEvent], Awaitable[Tuple[bool, Optional[str]]]],
    webhook_id: Optional[str] = None,
    verify_signature: bool = True,
    signature_header: str = "x-signature"
) -> Tuple[bool, Optional[str]]:
    """
    Handle an incoming webhook request.
    
    Args:
        source: Source of the webhook
        event_type: Type of the webhook event
        payload: Webhook payload
        headers: Request headers
        handler: Function to handle the webhook
        webhook_id: Unique ID of the webhook (optional, extracted from payload if not provided)
        verify_signature: Whether to verify the webhook signature
        signature_header: Header containing the signature
        
    Returns:
        Tuple of (success, error_message)
    """
    # Extract webhook ID if not provided
    if webhook_id is None:
        # Try to extract from common fields
        webhook_id = payload.get("id") or payload.get("eventId") or payload.get("correlationId")
        
        if webhook_id is None:
            webhook_id = f"{source.value}_{int(time.time() * 1000)}"
            logger.warning(f"No webhook ID found in payload, generated: {webhook_id}")
    
    # Verify signature if required
    if verify_signature:
        signature = headers.get(signature_header)
        if not signature:
            logger.warning(f"No signature found in webhook headers: {signature_header}")
            return False, "Missing signature"
        
        # Convert payload to bytes for signature verification
        payload_bytes = json.dumps(payload).encode()
        valid = await verify_webhook_signature(payload_bytes, signature, source)
        
        if not valid:
            logger.warning(f"Invalid signature for webhook {webhook_id} from {source}")
            return False, "Invalid signature"
    
    # Create webhook event
    webhook = WebhookEvent(
        id=webhook_id,
        source=source,
        event_type=event_type,
        timestamp=datetime.utcnow(),
        payload=payload,
        headers=headers,
    )
    
    # Process webhook
    redis_client = await get_redis()
    return await process_webhook(webhook, handler, redis_client)

async def webhook_retry_worker():
    """
    Worker to process webhook retries.
    
    This worker should be run as a background task to handle webhook retries.
    """
    logger.info("Starting webhook retry worker")
    
    while True:
        try:
            redis_client = await get_redis()
            
            # Find all retry keys
            retry_keys = await redis_client.keys("webhook:retry:*")
            
            if retry_keys:
                logger.info(f"Found {len(retry_keys)} webhooks to retry")
                
                for key in retry_keys:
                    try:
                        # Get retry data
                        retry_data = await redis_client.get(key)
                        if not retry_data:
                            continue
                        
                        # Parse retry data
                        retry_data = json.loads(retry_data)
                        
                        # Delete retry key to prevent duplicate processing
                        await redis_client.delete(key)
                        
                        # Convert timestamp back to datetime
                        retry_data["timestamp"] = datetime.fromisoformat(retry_data["timestamp"])
                        
                        # Create webhook event
                        webhook = WebhookEvent(**retry_data)
                        
                        # TODO: Need to look up appropriate handler for this webhook
                        # For now, just log
                        logger.info(f"Would process retry for webhook {webhook.id} from {webhook.source} (attempt {webhook.attempt}/{webhook.max_attempts})")
                        
                    except Exception as e:
                        logger.error(f"Error processing retry key {key}: {str(e)}")
            
            # Sleep before next check
            await asyncio.sleep(5)
            
        except asyncio.CancelledError:
            logger.info("Webhook retry worker cancelled")
            break
        except Exception as e:
            logger.error(f"Error in webhook retry worker: {str(e)}")
            await asyncio.sleep(30)  # Sleep longer on error 