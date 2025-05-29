"""
Authentication dependencies for FastAPI routes.

This module provides dependency functions for user authentication and
authorization that can be injected into FastAPI route functions.
"""
from typing import Optional, Annotated, Union
from datetime import datetime, timedelta
import logging

from fastapi import Depends, HTTPException, status, Request, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlmodel import Session

from app.core.database import db_session
from app.core.config import settings
from app.models.user import User
from app.models.two_factor import TwoFactorAuth
from app.services.auth import validate_auth0_token

# Setup logger
logger = logging.getLogger(__name__)

# Setup HTTPBearer for token extraction
security = HTTPBearer(auto_error=False)


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    session: Session = Depends(db_session),
) -> User:
    """
    Get the current authenticated user based on Auth0 JWT token.
    
    Args:
        request: FastAPI request object
        credentials: HTTP Authorization credentials
        session: Database session
        
    Returns:
        User: The authenticated user
        
    Raises:
        HTTPException: If authentication fails
    """
    # Check for token in Authorization header
    if credentials is None:
        # Check for token in cookie (for web clients)
        token = request.cookies.get("auth_token")
        if not token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not authenticated",
                headers={"WWW-Authenticate": "Bearer"},
            )
    else:
        token = credentials.credentials
    
    try:
        # Validate Auth0 token
        user_data = await validate_auth0_token(token)
        
        # Extract user identifier - could be sub (user_id) or email
        user_identifier = user_data.get("sub")  # Auth0 uses 'sub' for the user ID
        email = user_data.get("email")
        
        # Get user from database
        user = None
        
        # Try to find user by Auth0 ID first
        if user_identifier:
            user = session.query(User).filter(User.auth0_id == user_identifier).first()
        
        # If not found by ID, try by email (for users who might have been created before Auth0 integration)
        if user is None and email:
            user = session.query(User).filter(User.email == email).first()
        
        if user is None:
            # User exists in Auth0 but not in our database, create a new user
            logger.info(f"Creating new user from Auth0: {user_identifier} / {email}")
            
            new_user = User(
                auth0_id=user_identifier,
                email=email,
                name=user_data.get("name", ""),
                email_verified=user_data.get("email_verified", False),
                is_active=True
            )
            
            session.add(new_user)
            await session.commit()
            await session.refresh(new_user)
            return new_user
        
        return user
    
    except Exception as error:
        logger.error(f"Authentication error: {str(error)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    """
    Get the current user and verify they are active.
    
    Args:
        current_user: The authenticated user
        
    Returns:
        User: The user if they are active
        
    Raises:
        HTTPException: If the user is not active
    """
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user"
        )
    return current_user


def admin_required(current_user: User = Depends(get_current_active_user)) -> User:
    """
    Verify the current user has admin privileges.
    
    Args:
        current_user: The authenticated active user
        
    Returns:
        User: The user if they have admin privileges
        
    Raises:
        HTTPException: If the user doesn't have admin privileges
    """
    # Check if user is admin based on Auth0 roles
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required"
        )
    return current_user


CurrentUser = Annotated[User, Depends(get_current_active_user)]


async def require_verified_email(
    current_user: CurrentUser
) -> User:
    """
    Require that the user's email is verified.
    
    Args:
        current_user: Active authenticated user
        
    Returns:
        User: User with verified email
        
    Raises:
        HTTPException: If email is not verified
    """
    if not current_user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email verification required for this operation",
        )
    
    return current_user


async def require_mfa_enabled(
    current_user: CurrentUser,
    session: Session = Depends(db_session),
) -> User:
    """
    Require that the user has MFA (2FA) enabled.
    
    Args:
        current_user: Active authenticated user
        session: Database session
        
    Returns:
        User: User with MFA enabled
        
    Raises:
        HTTPException: If MFA is not enabled
    """
    # Check if user has 2FA enabled
    two_factor = session.query(TwoFactorAuth).filter(
        TwoFactorAuth.user_id == current_user.id,
        TwoFactorAuth.is_enabled == True  # noqa: E712
    ).first()
    
    if not two_factor:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Two-factor authentication is required for this operation",
        )
    
    return current_user


async def require_verified_email_and_mfa(
    current_user: Annotated[User, Depends(require_verified_email)],
    session: Session = Depends(db_session),
) -> User:
    """
    Require that the user has both a verified email and MFA enabled.
    
    This is used for high-security operations like withdrawals, password changes,
    and 2FA management.
    
    Args:
        current_user: User with verified email
        session: Database session
        
    Returns:
        User: User with verified email and MFA enabled
        
    Raises:
        HTTPException: If MFA is not enabled
    """
    # Email already verified by the require_verified_email dependency
    # Now check MFA
    return await require_mfa_enabled(current_user, session)


async def check_recent_auth(
    current_user: CurrentUser,
    request: Request
) -> User:
    """
    Check that the user was recently authenticated (for sensitive operations).
    
    Args:
        current_user: Active authenticated user
        request: FastAPI request object
        
    Returns:
        User: User with recent authentication
        
    Raises:
        HTTPException: If authentication is too old
    """
    # Get auth time from request state or cookie
    auth_time = request.cookies.get("auth_time")
    
    if not auth_time:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Recent authentication required. Please log in again.",
        )
    
    try:
        auth_time_dt = datetime.fromtimestamp(float(auth_time))
        # Check if authentication is within the last 30 minutes
        if datetime.now() - auth_time_dt > timedelta(minutes=30):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Authentication too old. Please log in again for this sensitive operation.",
            )
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid authentication timestamp. Please log in again.",
        )
    
    return current_user


# Convenience dependencies for common use cases
VerifiedUser = Annotated[User, Depends(require_verified_email)]
SecureUser = Annotated[User, Depends(require_verified_email_and_mfa)]
RecentlyAuthenticatedUser = Annotated[User, Depends(check_recent_auth)] 