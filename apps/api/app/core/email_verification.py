"""
Email Verification System for FastAPI.

This module centralizes email verification functionality, ensuring that
sensitive operations require verified email addresses before proceeding.
It provides dependencies and utilities for managing email verification.
"""

import logging
from typing import Dict, List, Any, Optional, Callable
from datetime import datetime, timedelta
import secrets
import string
from fastapi import Depends, HTTPException, status, Request, BackgroundTasks
from sqlmodel import Session
from pydantic import EmailStr

from app.core.database import db_session
from app.models.user import User
from app.dependencies.authenticated_user import get_current_user, get_current_active_user
from app.services.email import EmailService, get_email_service
from app.services.redis import get_redis

# Setup logger
logger = logging.getLogger(__name__)

# Constants
VERIFICATION_CODE_LENGTH = 6
VERIFICATION_CODE_TTL = 15 * 60  # 15 minutes
MAX_VERIFICATION_ATTEMPTS = 5
VERIFICATION_RATE_LIMIT_PERIOD = 3600  # 1 hour

# Redis key prefixes
VERIFICATION_CODE_PREFIX = "email:verification:"
VERIFICATION_ATTEMPTS_PREFIX = "email:verification:attempts:"


async def require_verified_email(
    current_user: User = Depends(get_current_active_user),
    request: Request = None
) -> User:
    """
    Dependency to ensure the user has a verified email address.
    
    Args:
        current_user: The authenticated active user
        request: FastAPI request object (optional)
        
    Returns:
        User: The user if their email is verified
        
    Raises:
        HTTPException: If the user's email is not verified
    """
    if not current_user.email_verified:
        # Log the unauthorized access attempt
        endpoint = request.url.path if request else "unknown"
        logger.warning(
            f"Unverified email access attempt to {endpoint} by user {current_user.id}",
            extra={
                "user_id": str(current_user.id),
                "email": current_user.email,
                "endpoint": endpoint,
            }
        )
        
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email verification required for this operation",
            headers={"X-Email-Verification-Required": "true"}
        )
    
    return current_user


def generate_verification_code() -> str:
    """
    Generate a random verification code.
    
    Returns:
        str: Random verification code
    """
    # Generate a numeric code for email verification
    return ''.join(secrets.choice(string.digits) for _ in range(VERIFICATION_CODE_LENGTH))


async def store_verification_code(user_id: str, email: str, code: str, redis_client=None) -> None:
    """
    Store a verification code in Redis.
    
    Args:
        user_id: User ID
        email: Email address
        code: Verification code
        redis_client: Redis client (if None, a new client will be created)
    """
    if redis_client is None:
        redis_client = await get_redis()
    
    # Create verification key
    key = f"{VERIFICATION_CODE_PREFIX}{user_id}:{email}"
    
    # Store code with expiration
    await redis_client.set(key, code, ex=VERIFICATION_CODE_TTL)


async def verify_code(user_id: str, email: str, code: str, redis_client=None) -> bool:
    """
    Verify a verification code.
    
    Args:
        user_id: User ID
        email: Email address
        code: Verification code to verify
        redis_client: Redis client (if None, a new client will be created)
        
    Returns:
        bool: True if verification succeeded, False otherwise
    """
    if redis_client is None:
        redis_client = await get_redis()
    
    # Create verification key
    key = f"{VERIFICATION_CODE_PREFIX}{user_id}:{email}"
    attempts_key = f"{VERIFICATION_ATTEMPTS_PREFIX}{user_id}:{email}"
    
    # Check if user has exceeded maximum attempts
    attempts = await redis_client.get(attempts_key)
    if attempts and int(attempts) >= MAX_VERIFICATION_ATTEMPTS:
        logger.warning(f"User {user_id} exceeded maximum verification attempts for {email}")
        return False
    
    # Increment attempt counter
    await redis_client.incr(attempts_key)
    if not await redis_client.ttl(attempts_key):
        # Set expiry if not already set
        await redis_client.expire(attempts_key, VERIFICATION_RATE_LIMIT_PERIOD)
    
    # Get stored code
    stored_code = await redis_client.get(key)
    if not stored_code:
        logger.warning(f"No verification code found for {email}")
        return False
    
    # Check if code matches
    if stored_code.decode() != code:
        logger.warning(f"Invalid verification code for {email}")
        return False
    
    # Code is valid, delete it to prevent reuse
    await redis_client.delete(key)
    await redis_client.delete(attempts_key)
    
    return True


async def send_verification_email(
    user: User,
    email_service: EmailService = None,
    background_tasks: BackgroundTasks = None,
    redis_client = None
) -> Dict[str, Any]:
    """
    Send a verification email with a code.
    
    Args:
        user: User to send verification email to
        email_service: Email service (if None, a new service will be created)
        background_tasks: Background tasks (if None, email will be sent synchronously)
        redis_client: Redis client (if None, a new client will be created)
        
    Returns:
        Dict with message and expiry information
    """
    if not user.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User has no email address"
        )
    
    if redis_client is None:
        redis_client = await get_redis()
    
    # Check rate limiting for verification attempts
    rate_key = f"email:verification:rate:{user.id}"
    rate_count = await redis_client.get(rate_key)
    
    if rate_count and int(rate_count) >= 5:
        logger.warning(f"Rate limit exceeded for verification emails to user {user.id}")
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Try again later."
        )
    
    # Increment rate limit counter
    await redis_client.incr(rate_key)
    if not await redis_client.ttl(rate_key):
        # Set expiry if not already set
        await redis_client.expire(rate_key, 3600)  # 1 hour
    
    # Generate verification code
    code = generate_verification_code()
    
    # Store code in Redis
    await store_verification_code(str(user.id), user.email, code, redis_client)
    
    # Initialize email service if not provided
    if email_service is None:
        email_service = get_email_service()
    
    # Email template context
    context = {
        "user_name": user.name or "User",
        "verification_code": code,
        "expiry_minutes": VERIFICATION_CODE_TTL // 60,
        "app_name": "MelliGold",
        "contact_email": "support@melligold.com",
    }
    
    # Send email in background if background_tasks is provided
    if background_tasks:
        background_tasks.add_task(
            email_service.send_email,
            recipient=user.email,
            subject="Email Verification Code",
            template_name="email_verification.html",
            context=context
        )
    else:
        # Send email synchronously
        await email_service.send_email(
            recipient=user.email,
            subject="Email Verification Code",
            template_name="email_verification.html",
            context=context
        )
    
    logger.info(f"Verification email sent to {user.email} for user {user.id}")
    
    return {
        "message": "Verification email sent successfully",
        "expires_in": VERIFICATION_CODE_TTL
    }


async def mark_email_verified(
    user: User,
    session: Session = Depends(db_session)
) -> User:
    """
    Mark a user's email as verified.
    
    Args:
        user: User to mark as verified
        session: Database session
        
    Returns:
        User: Updated user
    """
    # Update user in database
    user.email_verified = True
    session.add(user)
    await session.commit()
    await session.refresh(user)
    
    logger.info(f"Email {user.email} marked as verified for user {user.id}")
    
    return user


# Convenience dependency for requiring verified email
VerifiedUser = Depends(require_verified_email) 