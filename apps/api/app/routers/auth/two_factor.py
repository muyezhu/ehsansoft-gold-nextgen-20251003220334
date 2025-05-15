"""
Two-factor authentication API endpoints.

This module contains endpoints for setting up, verifying, and disabling 2FA.
"""
import json
from typing import Dict, Any, Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
import qrcode
import qrcode.image.svg
import base64
from io import BytesIO
import logging

from app.models.user import User
from app.models.two_factor import TwoFactorAuth
from app.core.security import get_current_user
from app.db.session import get_db

logger = logging.getLogger(__name__)

router = APIRouter()


# Request and response models
class OTPVerificationRequest(BaseModel):
    token: str = Field(..., description="6-digit OTP token", min_length=6, max_length=6)


class OTPVerificationResponse(BaseModel):
    success: bool
    message: str


class SetupTwoFactorResponse(BaseModel):
    secret: str
    qr_code: str  # Base64 encoded QR code image
    backup_codes: list[str]
    provisioning_uri: str


# Helper functions
def generate_qr_code(uri: str) -> str:
    """
    Generate a QR code for the OTP URI.
    
    Args:
        uri: OTP provisioning URI
        
    Returns:
        str: Base64 encoded QR code image
    """
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(uri)
    qr.make(fit=True)
    
    # Create an in-memory image
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = BytesIO()
    img.save(buffer)
    
    # Convert to base64
    img_str = base64.b64encode(buffer.getvalue()).decode('utf-8')
    return f"data:image/png;base64,{img_str}"


# Endpoints
@router.post("/setup", response_model=SetupTwoFactorResponse)
async def setup_two_factor(
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """
    Begin setup of two-factor authentication.
    
    This endpoint generates a new TOTP secret for the user and returns it
    along with a QR code for scanning with an authenticator app.
    """
    # Check if user already has 2FA enabled
    if current_user.has_2fa:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Two-factor authentication is already enabled"
        )
    
    # Generate a new TOTP secret
    secret = TwoFactorAuth.generate_secret()
    
    # Generate backup codes
    backup_codes = TwoFactorAuth.generate_backup_codes()
    
    # Create a new TwoFactorAuth record for the user
    two_factor = TwoFactorAuth(
        user_id=current_user.id,
        secret=secret,
        is_enabled=False,  # Not enabled until verified
        backup_codes=json.dumps(backup_codes)
    )
    
    # If user already has a record, update it
    existing = await db.execute(TwoFactorAuth.select().where(TwoFactorAuth.user_id == current_user.id))
    existing = existing.first()
    if existing:
        await db.execute(
            TwoFactorAuth.update()
            .where(TwoFactorAuth.user_id == current_user.id)
            .values(
                secret=secret,
                is_enabled=False,
                backup_codes=json.dumps(backup_codes)
            )
        )
    else:
        # Otherwise, create a new record
        db.add(two_factor)
    
    await db.commit()
    
    # Generate the provisioning URI for the QR code
    provisioning_uri = two_factor.get_provisioning_uri(current_user.email)
    
    # Generate QR code
    qr_code = generate_qr_code(provisioning_uri)
    
    logger.info(f"2FA setup initiated for user {current_user.id}")
    
    return {
        "secret": secret,
        "qr_code": qr_code,
        "backup_codes": backup_codes,
        "provisioning_uri": provisioning_uri
    }


@router.post("/verify", response_model=OTPVerificationResponse)
async def verify_two_factor(
    otp_request: OTPVerificationRequest,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """
    Verify a TOTP token and enable 2FA if valid.
    
    This endpoint is used to complete the 2FA setup process by verifying that
    the user's authenticator app is correctly configured.
    """
    # Find user's 2FA record
    two_factor = await db.execute(TwoFactorAuth.select().where(TwoFactorAuth.user_id == current_user.id))
    two_factor = two_factor.first()
    
    if not two_factor:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Two-factor authentication not set up"
        )
    
    # Verify the token
    if not two_factor.verify_totp(otp_request.token):
        logger.warning(f"Invalid 2FA token for user {current_user.id}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid token"
        )
    
    # Enable 2FA if not already enabled
    if not two_factor.is_enabled:
        await db.execute(
            TwoFactorAuth.update()
            .where(TwoFactorAuth.user_id == current_user.id)
            .values(is_enabled=True)
        )
        await db.commit()
        logger.info(f"2FA enabled for user {current_user.id}")
    
    return {
        "success": True,
        "message": "Two-factor authentication verified and enabled"
    }


@router.post("/disable", response_model=OTPVerificationResponse)
async def disable_two_factor(
    otp_request: OTPVerificationRequest,
    current_user: User = Depends(get_current_user),
    db = Depends(get_db)
):
    """
    Disable two-factor authentication.
    
    This endpoint disables 2FA for the user after verifying their identity
    with a valid TOTP token.
    """
    # Check if user has 2FA enabled
    if not current_user.has_2fa:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Two-factor authentication is not enabled"
        )
    
    # Verify the token
    if not current_user.verify_otp(otp_request.token):
        logger.warning(f"Invalid 2FA token for user {current_user.id}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid token"
        )
    
    # Disable 2FA
    await db.execute(
        TwoFactorAuth.update()
        .where(TwoFactorAuth.user_id == current_user.id)
        .values(is_enabled=False)
    )
    await db.commit()
    
    logger.info(f"2FA disabled for user {current_user.id}")
    
    return {
        "success": True,
        "message": "Two-factor authentication disabled"
    }


@router.post("/validate-login", response_model=OTPVerificationResponse)
async def validate_login(
    otp_request: OTPVerificationRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Validate a login attempt with 2FA.
    
    This endpoint is used during the login process when 2FA is enabled.
    """
    # Verify the token
    if not current_user.verify_otp(otp_request.token):
        logger.warning(f"Invalid 2FA token for login attempt by user {current_user.id}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid token"
        )
    
    logger.info(f"2FA login validated for user {current_user.id}")
    
    return {
        "success": True,
        "message": "Login verified"
    }


@router.get("/status", response_model=Dict[str, Any])
async def get_two_factor_status(
    current_user: User = Depends(get_current_user),
):
    """
    Get the current 2FA status for the user.
    
    Returns whether 2FA is enabled for the user.
    """
    return {
        "enabled": current_user.has_2fa
    } 