"""
KYC (Know Your Customer) API endpoints.

This module provides endpoints for KYC verification.
"""
from fastapi import APIRouter, Depends, HTTPException, Body, Header, BackgroundTasks, status, Request
from typing import Dict, Any, Optional

from app.services.kyc import (
    sumsub_service,
    TokenRequest,
    AccessTokenResponse,
    KYCStatusResponse,
    WebhookRequest
)
from app.auth.deps import get_current_user, get_current_admin_user
from app.models.user import User
from app.models.kyc import KYCVerification, KYCVerificationStatus
from app.routers.kyc_webhook import router as webhook_router

router = APIRouter(prefix="/kyc", tags=["KYC"])
# Include the webhook router
router.include_router(webhook_router)

@router.post("/token", response_model=AccessTokenResponse)
async def get_access_token(
    request: TokenRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Generate a SumSub SDK access token for the current user.
    
    This token is used by the SumSub WebSDK to authenticate the user.
    """
    token = await sumsub_service.generate_access_token(
        current_user.id,
        request.level_name,
        request.ttl_in_seconds
    )
    
    return {
        "token": token,
        "user_id": current_user.id,
        "expires_at": token.expires_at
    }

@router.get("/status", response_model=KYCStatusResponse)
async def get_kyc_status(current_user: User = Depends(get_current_user)):
    """
    Get the KYC verification status for the current user.
    """
    try:
        # Get status from SumSub
        status_data = await sumsub_service.get_applicant_status(current_user.id)
        
        # Map SumSub status to our status
        verification_status = KYCVerificationStatus.NOT_SUBMITTED
        rejection_reason = None
        
        if "reviewStatus" in status_data:
            if status_data["reviewStatus"] == "pending":
                verification_status = KYCVerificationStatus.PENDING
            elif status_data["reviewStatus"] == "completed":
                if status_data.get("reviewResult", {}).get("reviewAnswer") == "GREEN":
                    verification_status = KYCVerificationStatus.VERIFIED
                else:
                    verification_status = KYCVerificationStatus.REJECTED
                    rejection_reason = status_data.get("reviewResult", {}).get("moderationComment")
        
        return {
            "status": verification_status,
            "level_name": status_data.get("levelName"),
            "rejection_reason": rejection_reason,
            "created_at": None,  # SumSub doesn't provide this
            "updated_at": None,  # SumSub doesn't provide this
            "expires_at": None   # SumSub doesn't provide this
        }
    except HTTPException as e:
        if e.status_code == 404:
            # No applicant found, return default status
            return {
                "status": KYCVerificationStatus.NOT_SUBMITTED
            }
        raise

@router.get("/admin/verifications", tags=["admin"])
async def get_all_verifications(
    status: Optional[KYCVerificationStatus] = None,
    page: int = 1,
    limit: int = 20,
    current_admin: User = Depends(get_current_admin_user)
):
    """
    Admin endpoint to get all KYC verifications with pagination and filtering.
    """
    return await sumsub_service.get_all_verifications(status, page, limit)

@router.get("/admin/verifications/{user_id}", tags=["admin"])
async def get_user_verification(
    user_id: str,
    current_admin: User = Depends(get_current_admin_user)
):
    """
    Admin endpoint to get KYC verification details for a specific user.
    """
    return await sumsub_service.get_user_verification(user_id) 