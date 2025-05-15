"""
Phone number verification API.

This module provides endpoints for sending and verifying OTP codes for phone numbers,
with rate limiting and security measures.
"""

import logging
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, status
from pydantic import BaseModel, Field, validator
from typing import Dict, Optional
import time
from datetime import datetime

from app.services.sms import SmsService, SmsType, get_sms_service
from app.services.redis import Redis, get_redis
from app.core.audit_log import create_audit_log, AuditLogAction
from app.core.rate_limit import rate_limit
from app.services.auth import get_current_user
from app.models.user import User
from app.db.session import get_db
from sqlalchemy.ext.asyncio import AsyncSession

# Configure logger
logger = logging.getLogger("app.phone_verification")

# Create router
router = APIRouter(prefix="/phone-verification", tags=["verification"])

class SendOtpRequest(BaseModel):
    """Request to send an OTP code."""
    phone_number: str = Field(..., description="Phone number to send OTP to")
    
    @validator('phone_number')
    def validate_phone_number(cls, v):
        """Basic validation for phone number."""
        # Strip any spaces or non-digit characters except +
        v = ''.join(c for c in v if c.isdigit() or c == '+')
        
        if len(v) < 10:
            raise ValueError("Phone number too short")
        
        return v

class SendOtpResponse(BaseModel):
    """Response for OTP send request."""
    success: bool
    message: str
    expires_in: int = 120  # Seconds until OTP expires

class VerifyOtpRequest(BaseModel):
    """Request to verify an OTP code."""
    phone_number: str = Field(..., description="Phone number OTP was sent to")
    code: str = Field(..., description="OTP code to verify")
    
    @validator('code')
    def validate_code(cls, v):
        """Validate OTP code format."""
        # Remove any spaces
        v = v.replace(" ", "")
        
        if not v.isdigit():
            raise ValueError("OTP code must contain only digits")
        
        if len(v) != 6:
            raise ValueError("OTP code must be 6 digits")
        
        return v

class VerifyOtpResponse(BaseModel):
    """Response for OTP verification."""
    success: bool
    message: str
    verified_at: Optional[str] = None

@router.post("/send-otp", response_model=SendOtpResponse)
async def send_otp(
    request: SendOtpRequest,
    background_tasks: BackgroundTasks,
    sms_service: SmsService = Depends(get_sms_service),
    redis: Redis = Depends(get_redis),
    current_user: Optional[User] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(rate_limit(max_requests=5, period=60))  # Rate limit: 5 requests per minute
):
    """
    Send an OTP code to a phone number for verification.
    
    This endpoint:
    1. Validates the phone number
    2. Checks rate limits
    3. Generates and sends an OTP code
    4. Returns success/failure status
    
    Rate limited to 5 requests per minute per IP address.
    """
    try:
        # If authenticated, check if user is trying to verify their own number
        if current_user:
            if current_user.phone_verified and current_user.phone_number == request.phone_number:
                return SendOtpResponse(
                    success=False,
                    message="This phone number is already verified for your account",
                    expires_in=0
                )
        
        # Send OTP
        success, result, message_id = await sms_service.send_otp(request.phone_number)
        
        if success:
            # Log OTP sending (don't include the actual OTP)
            logger.info(f"OTP sent to {request.phone_number}")
            
            # Create audit log if user is authenticated
            if current_user:
                background_tasks.add_task(
                    create_audit_log,
                    user_id=current_user.id,
                    action=AuditLogAction.PHONE_OTP_SENT,
                    object_id=request.phone_number,
                    object_type="PhoneVerification",
                    metadata={"phone_number": request.phone_number},
                    db=db
                )
            
            return SendOtpResponse(
                success=True,
                message="Verification code sent successfully",
                expires_in=120  # 2 minutes
            )
        else:
            logger.warning(f"Failed to send OTP to {request.phone_number}: {result}")
            return SendOtpResponse(
                success=False,
                message=f"Failed to send verification code: {result}",
                expires_in=0
            )
    
    except Exception as e:
        logger.error(f"Error sending OTP: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while sending the verification code"
        )

@router.post("/verify-otp", response_model=VerifyOtpResponse)
async def verify_otp(
    request: VerifyOtpRequest,
    background_tasks: BackgroundTasks,
    sms_service: SmsService = Depends(get_sms_service),
    redis: Redis = Depends(get_redis),
    current_user: Optional[User] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    _: None = Depends(rate_limit(max_requests=10, period=60))  # Rate limit: 10 requests per minute
):
    """
    Verify an OTP code for a phone number.
    
    This endpoint:
    1. Validates the OTP code
    2. Checks if it matches the stored OTP
    3. Updates user's phone verification status if applicable
    4. Returns success/failure status
    
    Rate limited to 10 verification attempts per minute per IP address.
    """
    try:
        # Verify OTP
        is_valid = await sms_service.verify_otp(request.phone_number, request.code)
        
        if is_valid:
            logger.info(f"OTP verified successfully for {request.phone_number}")
            
            # Update user's phone verification status if authenticated
            if current_user:
                # Update user's phone verification status
                current_user.phone_verified = True
                current_user.phone_verified_at = datetime.utcnow()
                
                # Only update phone number if it's different and not verified
                if not current_user.phone_number or current_user.phone_number != request.phone_number:
                    current_user.phone_number = request.phone_number
                
                await current_user.save(db)
                
                # Create audit log
                background_tasks.add_task(
                    create_audit_log,
                    user_id=current_user.id,
                    action=AuditLogAction.PHONE_VERIFIED,
                    object_id=request.phone_number,
                    object_type="PhoneVerification",
                    metadata={"phone_number": request.phone_number},
                    db=db
                )
            
            return VerifyOtpResponse(
                success=True,
                message="Phone number verified successfully",
                verified_at=datetime.utcnow().isoformat()
            )
        else:
            logger.warning(f"Invalid OTP for {request.phone_number}")
            return VerifyOtpResponse(
                success=False,
                message="Invalid verification code or code expired"
            )
    
    except Exception as e:
        logger.error(f"Error verifying OTP: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while verifying the code"
        )

@router.get("/status")
async def verification_status(
    current_user: User = Depends(get_current_user)
):
    """
    Get the phone verification status for the authenticated user.
    
    This endpoint returns:
    1. Whether the user's phone is verified
    2. The verified phone number (if applicable)
    3. When the verification was performed
    """
    return {
        "phone_verified": current_user.phone_verified,
        "phone_number": current_user.phone_number if current_user.phone_verified else None,
        "verified_at": current_user.phone_verified_at.isoformat() if current_user.phone_verified_at else None
    } 