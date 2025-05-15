"""
SumSub KYC webhook handler with enhanced reliability.

This module handles:
1. Webhook signature verification
2. Idempotent processing of webhooks
3. Retry handling for failed webhook processing
4. State transitions for KYC verification
"""

import logging
import json
from typing import Dict, Any, Optional, Tuple
from fastapi import APIRouter, Request, Depends, HTTPException, status, BackgroundTasks
import httpx

from app.models.user import User
from app.models.kyc import KYCVerification, KYCStatus
from app.services.kyc import update_verification_status, get_applicant_status
from app.services.notifications import create_notification
from app.core.audit_log import create_audit_log, AuditLogAction
from app.core.config import settings
from app.core.redis import get_redis
from app.core.webhook_handler import (
    WebhookSource,
    WebhookEvent,
    handle_webhook_request,
    process_webhook
)

router = APIRouter()
logger = logging.getLogger("app.kyc.webhook")

# Mapping of SumSub review statuses to our KYC statuses
SUMSUB_STATUS_MAPPING = {
    "init": KYCStatus.PENDING,
    "pending": KYCStatus.PENDING,
    "prechecked": KYCStatus.PENDING,
    "queued": KYCStatus.PENDING,
    "completed": KYCStatus.PENDING,  # We need to check the result
    "onHold": KYCStatus.ON_HOLD,
    "rejected": KYCStatus.REJECTED
}

# Mapping of SumSub review results to our KYC statuses
SUMSUB_RESULT_MAPPING = {
    "GREEN": KYCStatus.APPROVED,
    "YELLOW": KYCStatus.PENDING_REVIEW,
    "RED": KYCStatus.REJECTED
}

async def process_sumsub_webhook(webhook: WebhookEvent) -> Tuple[bool, Optional[str]]:
    """
    Process a SumSub webhook event.
    
    Args:
        webhook: Webhook event
        
    Returns:
        Tuple of (success, error_message)
    """
    try:
        payload = webhook.payload
        logger.info(f"Processing SumSub webhook: {webhook.event_type}")
        
        # Extract user ID from applicant reference
        applicant_id = payload.get("applicantId")
        if not applicant_id:
            return False, "Missing applicantId in webhook payload"
        
        # We store the user ID as the externalUserId in SumSub
        external_user_id = payload.get("externalUserId")
        if not external_user_id:
            return False, "Missing externalUserId in webhook payload"
        
        # Get the review status and result from the webhook
        review_status = payload.get("reviewStatus")
        review_result = payload.get("reviewResult", {}).get("reviewAnswer")
        
        if not review_status:
            return False, "Missing reviewStatus in webhook payload"
        
        # Map SumSub status to our KYC status
        kyc_status = SUMSUB_STATUS_MAPPING.get(review_status, KYCStatus.PENDING)
        
        # If completed, check the result
        if review_status == "completed" and review_result:
            kyc_status = SUMSUB_RESULT_MAPPING.get(review_result, KYCStatus.PENDING_REVIEW)
        
        # Get rejection reason if applicable
        rejection_reason = None
        if kyc_status == KYCStatus.REJECTED:
            rejection_reason = payload.get("reviewResult", {}).get("moderationComment")
        
        # Find the user
        user = await User.filter(id=external_user_id).first()
        if not user:
            return False, f"User not found: {external_user_id}"
        
        # Find the verification record
        verification = await KYCVerification.filter(user_id=user.id).first()
        if not verification:
            # Create a new verification record if not found
            verification = KYCVerification(
                user_id=user.id,
                provider="sumsub",
                provider_reference=applicant_id,
                status=kyc_status,
                rejection_reason=rejection_reason
            )
            await verification.save()
        else:
            # Update the existing verification record
            old_status = verification.status
            verification.status = kyc_status
            verification.provider_reference = applicant_id
            verification.rejection_reason = rejection_reason
            await verification.save()
            
            # Create audit log for state transition
            await create_audit_log(
                action=AuditLogAction.KYC_STATUS_CHANGED,
                entity_type="kyc_verification",
                entity_id=str(verification.id),
                user_id=user.id,
                details={
                    "old_status": old_status,
                    "new_status": kyc_status,
                    "provider": "sumsub",
                    "applicant_id": applicant_id,
                    "webhook_event": webhook.event_type
                }
            )
        
        # Create notification for the user based on status
        notification_title = "KYC Verification Update"
        notification_message = "Your KYC verification status has been updated."
        
        if kyc_status == KYCStatus.APPROVED:
            notification_title = "KYC Verification Approved"
            notification_message = "Your identity verification has been approved. You now have full access to the platform."
        elif kyc_status == KYCStatus.REJECTED:
            notification_title = "KYC Verification Rejected"
            notification_message = "Your identity verification was not approved. Please check your account for details."
        elif kyc_status == KYCStatus.PENDING_REVIEW:
            notification_title = "KYC Verification Needs Review"
            notification_message = "Your identity verification requires additional review. We'll update you soon."
        
        # Create notification (non-blocking)
        background_tasks = BackgroundTasks()
        background_tasks.add_task(
            create_notification,
            user_id=user.id,
            title=notification_title,
            message=notification_message,
            type="KYC"
        )
        
        logger.info(f"Successfully processed SumSub webhook for user {user.id}: Status = {kyc_status}")
        return True, None
        
    except Exception as e:
        logger.error(f"Error processing SumSub webhook: {str(e)}", exc_info=True)
        return False, f"Error processing webhook: {str(e)}"

@router.post("/sumsub")
async def sumsub_webhook(request: Request, background_tasks: BackgroundTasks):
    """
    Handle SumSub webhook with enhanced reliability.
    
    This endpoint:
    1. Verifies the webhook signature
    2. Processes the webhook idempotently
    3. Updates the user's KYC status
    4. Creates notifications for the user
    """
    try:
        # Get raw body for signature verification
        body = await request.body()
        payload = json.loads(body)
        
        # Get headers for signature verification
        headers = dict(request.headers)
        
        # Determine event type
        event_type = payload.get("type", "applicantReviewed")
        
        # Process webhook with our handling framework
        success, error = await handle_webhook_request(
            source=WebhookSource.SUMSUB,
            event_type=event_type,
            payload=payload,
            headers=headers,
            handler=process_sumsub_webhook,
            verify_signature=True,
            signature_header="x-signature"
        )
        
        if not success:
            if "duplicate" in (error or ""):
                # Duplicate webhook is not an error
                return {"success": True, "message": "Webhook already processed"}
            
            logger.warning(f"Failed to process SumSub webhook: {error}")
            return {"success": False, "message": error}
            
        return {"success": True, "message": "Webhook processed successfully"}
        
    except Exception as e:
        logger.error(f"Error handling SumSub webhook: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing webhook: {str(e)}"
        ) 