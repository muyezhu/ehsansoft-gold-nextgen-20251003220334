"""
Webhook handler for external services.

This module provides functionality for validating and handling
webhooks from external services like KYC providers and payment processors.
"""
import hmac
import hashlib
import json
import time
from typing import Dict, Any, Optional, List, Callable, Awaitable
from datetime import datetime, timedelta

from fastapi import APIRouter, Request, HTTPException, Depends, Header, status
from pydantic import BaseModel, Field
from sqlmodel import Session

from app.core.database import db_session
from app.core.config import settings
from app.core.redis import get_redis
from app.models.webhook_log import WebhookLog

# Configure router
router = APIRouter(
    prefix="/webhooks",
    tags=["webhooks"],
)

# Define signature verification functions
async def verify_sumsub_signature(request: Request, x_signature: str = Header(None)) -> bool:
    """
    Verify the signature of a SumSub webhook request.
    
    Args:
        request: FastAPI request object
        x_signature: X-Signature header from the request
        
    Returns:
        bool: True if signature is valid, False otherwise
    """
    if not x_signature:
        return False
    
    # Get the SumSub webhook secret from settings
    webhook_secret = settings.SUMSUB_WEBHOOK_SECRET
    if not webhook_secret:
        # If secret not configured, reject webhook
        return False
    
    # Get request body
    body = await request.body()
    
    # Compute expected HMAC signature
    expected_signature = hmac.new(
        webhook_secret.encode(),
        body,
        hashlib.sha256
    ).hexdigest()
    
    # Compare signatures using constant-time comparison to prevent timing attacks
    return hmac.compare_digest(expected_signature, x_signature)


async def verify_zarinpal_signature(request: Request, signature: str = Header(None)) -> bool:
    """
    Verify the signature of a Zarinpal webhook request.
    
    Args:
        request: FastAPI request object
        signature: Signature header from the request
        
    Returns:
        bool: True if signature is valid, False otherwise
    """
    if not signature:
        return False
    
    # Get the Zarinpal webhook secret from settings
    webhook_secret = settings.ZARINPAL_WEBHOOK_SECRET
    if not webhook_secret:
        # If secret not configured, reject webhook
        return False
    
    # Get request body
    body = await request.body()
    
    # Compute expected HMAC signature (Zarinpal uses SHA1 for webhooks)
    expected_signature = hmac.new(
        webhook_secret.encode(),
        body,
        hashlib.sha1
    ).hexdigest()
    
    # Compare signatures using constant-time comparison
    return hmac.compare_digest(expected_signature, signature)


# Webhook request log functions
async def log_webhook_request(
    service: str,
    event_type: str,
    body: Dict[str, Any],
    signature_valid: bool,
    session: Session
) -> WebhookLog:
    """
    Log a webhook request to the database.
    
    Args:
        service: Service name (e.g., "sumsub", "zarinpal")
        event_type: Type of event
        body: Request body
        signature_valid: Whether the signature was valid
        session: Database session
        
    Returns:
        WebhookLog: Created webhook log
    """
    webhook_log = WebhookLog(
        service=service,
        event_type=event_type,
        payload=body,
        signature_valid=signature_valid,
        processed=False,
        received_at=datetime.utcnow(),
    )
    
    session.add(webhook_log)
    await session.commit()
    await session.refresh(webhook_log)
    
    return webhook_log


async def mark_webhook_processed(
    webhook_id: int,
    success: bool,
    result: Optional[Dict[str, Any]],
    session: Session
) -> WebhookLog:
    """
    Mark a webhook as processed in the database.
    
    Args:
        webhook_id: ID of the webhook log
        success: Whether processing was successful
        result: Processing result data
        session: Database session
        
    Returns:
        WebhookLog: Updated webhook log
    """
    webhook_log = await session.get(WebhookLog, webhook_id)
    if not webhook_log:
        raise ValueError(f"Webhook log with ID {webhook_id} not found")
    
    webhook_log.processed = True
    webhook_log.success = success
    webhook_log.result = result
    webhook_log.processed_at = datetime.utcnow()
    
    await session.commit()
    await session.refresh(webhook_log)
    
    return webhook_log


# Replay protection using Redis
async def is_webhook_replay(
    service: str,
    event_id: str,
    payload_hash: str,
    expires_in: int = 86400
) -> bool:
    """
    Check if a webhook event is a replay attack.
    
    Args:
        service: Service name
        event_id: Event ID from the webhook
        payload_hash: Hash of the request payload
        expires_in: Time in seconds for the replay check to expire
        
    Returns:
        bool: True if webhook is a replay, False otherwise
    """
    # Get Redis connection
    redis = await get_redis()
    redis_key = f"webhook:{service}:{event_id}:{payload_hash}"
    
    # Check if this event has been seen before
    exists = await redis.exists(redis_key)
    if exists:
        return True
    
    # Store the event in Redis with expiration
    await redis.set(redis_key, "1", ex=expires_in)
    return False


# SumSub webhook handler
@router.post("/sumsub", status_code=status.HTTP_200_OK)
async def handle_sumsub_webhook(
    request: Request,
    session: Session = Depends(db_session),
    x_signature: str = Header(None)
) -> Dict[str, Any]:
    """
    Handle webhooks from SumSub (KYC provider).
    
    This endpoint receives KYC verification result webhooks from SumSub,
    validates their signatures, and processes the events.
    
    Args:
        request: FastAPI request object
        session: Database session
        x_signature: Signature header from SumSub
        
    Returns:
        Dict[str, Any]: Success response
    """
    # Verify signature
    signature_valid = await verify_sumsub_signature(request, x_signature)
    if not signature_valid:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid signature"
        )
    
    # Parse request body
    body = await request.body()
    try:
        payload = json.loads(body)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON payload"
        )
    
    # Extract event information
    event_type = payload.get("type", "unknown")
    event_id = payload.get("id", "unknown")
    
    # Calculate payload hash for replay protection
    payload_hash = hashlib.sha256(body).hexdigest()
    
    # Check for replay
    is_replay = await is_webhook_replay("sumsub", event_id, payload_hash)
    if is_replay:
        # Return 200 OK to stop retries, but don't process
        return {"success": True, "message": "Event already processed"}
    
    # Log webhook
    webhook_log = await log_webhook_request(
        service="sumsub",
        event_type=event_type,
        body=payload,
        signature_valid=signature_valid,
        session=session
    )
    
    # Process webhook based on event type
    try:
        # Different handling for different event types
        if event_type == "applicantReviewed":
            # Handle applicant reviewed event
            # This would call your KYC service
            pass
        elif event_type == "applicantPending":
            # Handle applicant pending event
            pass
        elif event_type == "applicantCreated":
            # Handle applicant created event
            pass
        
        # Mark webhook as processed
        await mark_webhook_processed(
            webhook_id=webhook_log.id,
            success=True,
            result={"processed": True},
            session=session
        )
        
        return {"success": True, "message": "Webhook processed"}
    
    except Exception as e:
        # Mark webhook as failed
        await mark_webhook_processed(
            webhook_id=webhook_log.id,
            success=False,
            result={"error": str(e)},
            session=session
        )
        
        # Return 200 OK to prevent retries
        return {
            "success": False,
            "message": "Error processing webhook, logged for manual review"
        }


# Zarinpal webhook handler
@router.post("/zarinpal", status_code=status.HTTP_200_OK)
async def handle_zarinpal_webhook(
    request: Request,
    session: Session = Depends(db_session),
    signature: str = Header(None)
) -> Dict[str, Any]:
    """
    Handle webhooks from Zarinpal (payment processor).
    
    This endpoint receives payment notification webhooks from Zarinpal,
    validates their signatures, and processes the events.
    
    Args:
        request: FastAPI request object
        session: Database session
        signature: Signature header from Zarinpal
        
    Returns:
        Dict[str, Any]: Success response
    """
    # Verify signature
    signature_valid = await verify_zarinpal_signature(request, signature)
    if not signature_valid:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid signature"
        )
    
    # Parse request body
    body = await request.body()
    try:
        payload = json.loads(body)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON payload"
        )
    
    # Extract event information
    event_type = payload.get("event", "unknown")
    event_id = payload.get("transaction_id", "unknown")
    
    # Calculate payload hash for replay protection
    payload_hash = hashlib.sha256(body).hexdigest()
    
    # Check for replay
    is_replay = await is_webhook_replay("zarinpal", event_id, payload_hash)
    if is_replay:
        # Return 200 OK to stop retries, but don't process
        return {"success": True, "message": "Event already processed"}
    
    # Log webhook
    webhook_log = await log_webhook_request(
        service="zarinpal",
        event_type=event_type,
        body=payload,
        signature_valid=signature_valid,
        session=session
    )
    
    # Process webhook based on event type
    try:
        # Different handling for different event types
        if event_type == "payment_success":
            # Handle payment success event
            # This would call your payment service
            pass
        elif event_type == "payment_failure":
            # Handle payment failure event
            pass
        elif event_type == "payment_refund":
            # Handle payment refund event
            pass
        
        # Mark webhook as processed
        await mark_webhook_processed(
            webhook_id=webhook_log.id,
            success=True,
            result={"processed": True},
            session=session
        )
        
        return {"success": True, "message": "Webhook processed"}
    
    except Exception as e:
        # Mark webhook as failed
        await mark_webhook_processed(
            webhook_id=webhook_log.id,
            success=False,
            result={"error": str(e)},
            session=session
        )
        
        # Return 200 OK to prevent retries
        return {
            "success": False,
            "message": "Error processing webhook, logged for manual review"
        }


# Generic webhook handler
@router.post("/generic/{service_name}", status_code=status.HTTP_200_OK)
async def handle_generic_webhook(
    service_name: str,
    request: Request,
    session: Session = Depends(db_session),
    x_webhook_signature: str = Header(None)
) -> Dict[str, Any]:
    """
    Handle webhooks from any service with configurable signature verification.
    
    Args:
        service_name: Name of the service sending the webhook
        request: FastAPI request object
        session: Database session
        x_webhook_signature: Signature header
        
    Returns:
        Dict[str, Any]: Success response
    """
    # Default to invalid signature
    signature_valid = False
    
    # Get the webhook secret for this service from settings
    webhook_secret_key = f"{service_name.upper()}_WEBHOOK_SECRET"
    webhook_secret = getattr(settings, webhook_secret_key, None)
    
    # Verify signature if secret is configured
    if webhook_secret and x_webhook_signature:
        # Get request body
        body = await request.body()
        
        # Compute expected HMAC signature
        expected_signature = hmac.new(
            webhook_secret.encode(),
            body,
            hashlib.sha256
        ).hexdigest()
        
        # Compare signatures
        signature_valid = hmac.compare_digest(expected_signature, x_webhook_signature)
    
    # If signature is invalid and required, reject the webhook
    if not signature_valid and webhook_secret:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid signature"
        )
    
    # Parse request body
    body = await request.body()
    try:
        payload = json.loads(body)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON payload"
        )
    
    # Extract event information
    event_type = payload.get("event", "unknown")
    event_id = payload.get("id", str(int(time.time())))
    
    # Calculate payload hash for replay protection
    payload_hash = hashlib.sha256(body).hexdigest()
    
    # Check for replay
    is_replay = await is_webhook_replay(service_name, event_id, payload_hash)
    if is_replay:
        # Return 200 OK to stop retries, but don't process
        return {"success": True, "message": "Event already processed"}
    
    # Log webhook
    webhook_log = await log_webhook_request(
        service=service_name,
        event_type=event_type,
        body=payload,
        signature_valid=signature_valid,
        session=session
    )
    
    # Process webhook
    try:
        # Mark webhook as processed
        await mark_webhook_processed(
            webhook_id=webhook_log.id,
            success=True,
            result={"processed": True, "note": "Logged for manual processing"},
            session=session
        )
        
        return {"success": True, "message": "Webhook received and logged"}
    
    except Exception as e:
        # Mark webhook as failed
        await mark_webhook_processed(
            webhook_id=webhook_log.id,
            success=False,
            result={"error": str(e)},
            session=session
        )
        
        # Return 200 OK to prevent retries
        return {
            "success": False,
            "message": "Error processing webhook, logged for manual review"
        } 