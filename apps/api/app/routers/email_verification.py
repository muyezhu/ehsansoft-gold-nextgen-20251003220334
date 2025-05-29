"""
Email verification API endpoints.

This module provides endpoints for managing email verification, including
sending verification emails, verifying codes, and checking verification status.
"""

import logging
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Request, status
from pydantic import BaseModel, Field, EmailStr
from typing import Dict, Optional, Any
from datetime import datetime

from app.models.user import User
from app.core.database import db_session
from app.dependencies.authenticated_user import get_current_user
from app.core.email_verification import (
    send_verification_email,
    verify_code,
    mark_email_verified,
    require_verified_email
)
from app.core.rate_limiter import auth_rate_limit
from app.services.email import get_email_service
from app.services.redis import get_redis

# Configure logger
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/email-verification", tags=["verification"])


class SendVerificationRequest(BaseModel):
    """Request model for sending verification email."""
    email: Optional[EmailStr] = Field(None, description="Optional email override")


class VerifyCodeRequest(BaseModel):
    """Request model for verifying an email code."""
    code: str = Field(..., min_length=6, max_length=6, description="Verification code")
    email: Optional[EmailStr] = Field(None, description="Optional email override")


@router.post("/send", response_model=Dict[str, Any], dependencies=[Depends(auth_rate_limit())])
async def request_verification_email(
    request: SendVerificationRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    redis_client = Depends(get_redis),
):
    """
    Send a verification email to the user.
    
    This endpoint sends a verification code to the user's email address.
    The code can then be used to verify the email address.
    
    Args:
        request: Send verification request
        background_tasks: FastAPI background tasks
        current_user: Authenticated user
        redis_client: Redis client
        
    Returns:
        Dict with message and expiry information
    """
    # Use provided email or fall back to user's email
    email = request.email or current_user.email
    
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No email address available"
        )
    
    # If email override provided, update user email temporarily
    if request.email and request.email != current_user.email:
        logger.info(f"Using alternate email {request.email} for verification")
        current_user.email = request.email
    
    try:
        # Send verification email
        email_service = get_email_service()
        result = await send_verification_email(
            user=current_user,
            email_service=email_service,
            background_tasks=background_tasks,
            redis_client=redis_client
        )
        
        return result
    except Exception as e:
        logger.error(f"Error sending verification email: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send verification email"
        )


@router.post("/verify", response_model=Dict[str, Any], dependencies=[Depends(auth_rate_limit())])
async def verify_email_code(
    request: VerifyCodeRequest,
    current_user: User = Depends(get_current_user),
    session = Depends(db_session),
    redis_client = Depends(get_redis),
):
    """
    Verify an email verification code.
    
    This endpoint verifies the code sent to the user's email address.
    If successful, the user's email is marked as verified.
    
    Args:
        request: Verify code request
        current_user: Authenticated user
        session: Database session
        redis_client: Redis client
        
    Returns:
        Dict with verification status
    """
    # Use provided email or fall back to user's email
    email = request.email or current_user.email
    
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No email address available"
        )
    
    # Verify the code
    is_valid = await verify_code(
        user_id=str(current_user.id),
        email=email,
        code=request.code,
        redis_client=redis_client
    )
    
    if not is_valid:
        logger.warning(f"Invalid verification code for user {current_user.id}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification code"
        )
    
    # Mark the user's email as verified
    user = await mark_email_verified(current_user, session)
    
    # If email was an override, update the user's email permanently
    if request.email and request.email != user.email:
        user.email = request.email
        session.add(user)
        await session.commit()
        await session.refresh(user)
    
    logger.info(f"Email {email} verified for user {current_user.id}")
    
    return {
        "success": True,
        "message": "Email verified successfully",
        "email": user.email,
        "verified_at": datetime.utcnow().isoformat()
    }


@router.get("/status", response_model=Dict[str, Any])
async def get_verification_status(
    current_user: User = Depends(get_current_user),
):
    """
    Get the email verification status of the current user.
    
    This endpoint returns whether the user's email is verified.
    
    Args:
        current_user: Authenticated user
        
    Returns:
        Dict with verification status
    """
    return {
        "email": current_user.email,
        "is_verified": current_user.email_verified,
        "name": current_user.name
    } 