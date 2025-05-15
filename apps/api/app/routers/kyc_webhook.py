"""
KYC Webhook handler for SumSub callbacks.

This module verifies webhook signatures from SumSub and updates 
KYC verification status in the database.
"""
import hmac
import hashlib
import base64
import json
import logging
from typing import Dict, Any, Optional
from fastapi import APIRouter, Request, HTTPException, Header, BackgroundTasks, status, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field, validator

from app.core.config import settings
from app.core.db import get_db
from app.models.kyc import KYCVerification, KYCVerificationStatus
from app.models.user import User
from app.services.notifications import create_notification
from app.services.redis import Redis, get_redis
from app.core.audit_log import create_audit_log, AuditLogAction

# Setup module-specific logger
logger = logging.getLogger("app.kyc.webhook")

router = APIRouter(prefix="/kyc", tags=["KYC"])

class WebhookEvent(BaseModel):
    """SumSub webhook event structure."""
    type: str = Field(..., description="Event type")
    applicantId: str = Field(..., description="SumSub applicant ID")
    externalUserId: str = Field(..., description="User ID in our system")
    inspectionId: Optional[str] = Field(None, description="ID of the verification inspection")
    correlationId: Optional[str] = Field(None, description="Correlation ID for tracking")
    reviewStatus: Optional[str] = Field(None, description="Status of the review")
    reviewResult: Optional[Dict[str, Any]] = Field(None, description="Review result details")
    createdAt: str = Field(..., description="Timestamp of the event")
    sandbox: Optional[bool] = Field(False, description="Whether the event is from sandbox environment")
    
    @validator('reviewStatus', pre=True)
    def validate_review_status(cls, v):
        """Validate and normalize the review status."""
        if v is None:
            return None
        status_map = {
            "pending": "PENDING",
            "completed": "COMPLETED",
            "onHold": "ON_HOLD",
            "queued": "QUEUED"
        }
        return status_map.get(v, v.upper())

async def verify_webhook_signature(signature: str, payload: bytes) -> bool:
    """
    Verify the signature of a SumSub webhook.
    
    Args:
        signature: The signature provided in the X-Sumsub-Signature header
        payload: The raw request body bytes
    
    Returns:
        bool: True if the signature is valid, False otherwise
    """
    if not signature or not payload:
        return False
    
    secret = settings.SUMSUB_SECRET_KEY.encode('utf-8')
    expected_signature = base64.b64encode(
        hmac.new(
            secret,
            payload,
            hashlib.sha256
        ).digest()
    ).decode('utf-8')
    
    return hmac.compare_digest(signature, expected_signature)

async def update_verification_status(
    user_id: str,
    applicant_id: str,
    new_status: KYCVerificationStatus,
    rejection_reason: Optional[str] = None,
    db: AsyncSession = None
) -> KYCVerification:
    """
    Update KYC verification status for a user.
    
    Args:
        user_id: User ID
        applicant_id: SumSub applicant ID
        new_status: New verification status
        rejection_reason: Reason for rejection (if applicable)
        db: Database session
    
    Returns:
        KYCVerification: Updated verification record
    """
    if db is None:
        return None
    
    # Check if verification record exists
    verification = await KYCVerification.get_by_applicant_id(
        applicant_id=applicant_id,
        db=db
    )
    
    # If not, check if we can find user by ID
    if not verification:
        user = await User.get(user_id, db=db)
        if not user:
            logger.error(f"User {user_id} not found for KYC verification update")
            raise HTTPException(status_code=404, detail=f"User {user_id} not found")
        
        # Create new verification record
        verification = KYCVerification(
            user_id=user_id,
            applicant_id=applicant_id,
            status=new_status,
            rejection_reason=rejection_reason
        )
    else:
        # Update existing record
        verification.status = new_status
        if rejection_reason:
            verification.rejection_reason = rejection_reason
    
    # Save changes
    await verification.save(db)
    
    # If status is VERIFIED, update user has_completed_kyc field
    if new_status == KYCVerificationStatus.VERIFIED:
        user = await User.get(user_id, db=db)
        if user:
            user.has_completed_kyc = True
            user.kyc_level = 1  # Basic KYC level
            await user.save(db)
            
            # Create audit log for KYC verification
            await create_audit_log(
                user_id=user_id,
                action=AuditLogAction.KYC_VERIFIED,
                object_id=verification.id,
                object_type="KYCVerification",
                metadata={"applicant_id": applicant_id},
                db=db
            )
    
    return verification

@router.post("/webhook", status_code=status.HTTP_200_OK)
async def sumsub_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    x_sumsub_signature: str = Header(..., alias="X-Sumsub-Signature"),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis)
):
    """
    Webhook endpoint for SumSub events.
    
    This endpoint receives and processes webhook events from SumSub.
    It verifies the signature, updates the verification status,
    and sends notifications to users.
    """
    # Get raw payload for signature verification
    payload = await request.body()
    
    # Verify signature
    is_valid = await verify_webhook_signature(x_sumsub_signature, payload)
    if not is_valid:
        logger.warning("Invalid SumSub webhook signature received")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid signature"
        )
    
    # Parse payload
    try:
        event_data = json.loads(payload)
        event = WebhookEvent(**event_data)
    except json.JSONDecodeError:
        logger.error("Invalid JSON payload in SumSub webhook")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JSON payload"
        )
    except Exception as e:
        logger.error(f"Invalid payload in SumSub webhook: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid payload: {str(e)}"
        )
    
    # Check for idempotency by inspecting webhook event ID
    webhook_id = f"sumsub:webhook:{event.type}:{event.applicantId}:{event.createdAt}"
    is_processed = await redis.get(webhook_id)
    
    if is_processed:
        logger.info(f"Duplicate webhook event received: {webhook_id}")
        return {
            "status": "acknowledged",
            "eventType": event.type,
            "message": "Webhook already processed"
        }
    
    # Map SumSub event type to our status
    status_mapping = {
        "applicantCreated": KYCVerificationStatus.NOT_SUBMITTED,
        "applicantPending": KYCVerificationStatus.PENDING,
        "applicantReviewed": KYCVerificationStatus.IN_REVIEW,
        "applicantApproved": KYCVerificationStatus.VERIFIED,
        "applicantRejected": KYCVerificationStatus.REJECTED,
    }
    
    new_status = status_mapping.get(event.type)
    if not new_status:
        # If we receive an event type we don't handle, just acknowledge it
        logger.info(f"Unhandled SumSub event type: {event.type}")
        return {"status": "acknowledged", "eventType": event.type}
    
    # Get rejection reason if applicable
    rejection_reason = None
    if event.type == "applicantRejected" and event.reviewResult:
        rejection_reason = event.reviewResult.get("moderationComment")
    
    # Update verification status in database
    try:
        verification = await update_verification_status(
            user_id=event.externalUserId,
            applicant_id=event.applicantId,
            new_status=new_status,
            rejection_reason=rejection_reason,
            db=db
        )
        
        # Mark webhook as processed
        await redis.set(webhook_id, "1", ex=86400)  # 24-hour expiration
        
        logger.info(f"Successfully processed KYC webhook for user {event.externalUserId}, new status: {new_status.value}")
    except Exception as e:
        # Log error but don't fail the webhook
        logger.error(f"Error updating verification status: {str(e)}", exc_info=True)
        # Still return 200 to acknowledge receipt
        return {"status": "error", "message": str(e)}
    
    # Create notification for user in background
    if new_status in [KYCVerificationStatus.VERIFIED, KYCVerificationStatus.REJECTED]:
        notification_title = "احراز هویت" 
        notification_message = ""
        
        if new_status == KYCVerificationStatus.VERIFIED:
            notification_message = "احراز هویت شما با موفقیت تایید شد."
        elif new_status == KYCVerificationStatus.REJECTED:
            notification_message = f"احراز هویت شما تایید نشد. {rejection_reason or 'لطفاً با پشتیبانی تماس بگیرید.'}"
        
        background_tasks.add_task(
            create_notification,
            user_id=event.externalUserId, 
            title=notification_title,
            message=notification_message,
            type="KYC",
            db=db
        )
    
    # Return success response
    return {
        "status": "success",
        "eventType": event.type,
        "newStatus": new_status.value
    } 