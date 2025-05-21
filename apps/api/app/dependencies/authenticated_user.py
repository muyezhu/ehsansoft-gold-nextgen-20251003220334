"""
Authentication dependencies for FastAPI routes.

This module provides dependency functions for user authentication and
authorization that can be injected into FastAPI route functions.
"""
from typing import Optional, Annotated, Union
from datetime import datetime, timedelta

from fastapi import Depends, HTTPException, status, Request, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlmodel import Session

from app.core.database import db_session
from app.core.config import settings
from app.models.user import User
from app.models.two_factor import TwoFactorAuth
from app.services.auth import get_token_data, validate_auth0_token

# Setup HTTPBearer for token extraction
security = HTTPBearer(auto_error=False)


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    session: Session = Depends(db_session),
) -> User:
    """
    Get the current authenticated user based on JWT token.
    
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
        # Determine token type and validate
        if token.startswith("eyJ") and "." in token:
            # Looks like a JWT, check if it's Auth0 or internal
            if settings.AUTH_PROVIDER == "auth0":
                # Validate Auth0 token
                user_data = await validate_auth0_token(token)
            else:
                # Validate internal JWT
                payload = jwt.decode(
                    token, 
                    settings.SECRET_KEY, 
                    algorithms=[settings.JWT_ALGORITHM]
                )
                user_data = payload.get("sub")
                
            # Handle both email or user_id cases
            user_identifier = user_data.get("email") if isinstance(user_data, dict) else user_data
            
            # Get user from database
            if "@" in str(user_identifier):
                # If email
                user = session.query(User).filter(User.email == user_identifier).first()
            else:
                # If user_id
                user = session.query(User).filter(User.id == user_identifier).first()
        else:
            # Not a valid token format
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        return user
    
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_active_user(
    current_user: Annotated[User, Depends(get_current_user)]
) -> User:
    """
    Get the current active user, checking that account is not disabled.
    
    Args:
        current_user: Authenticated user from get_current_user
        
    Returns:
        User: The active authenticated user
        
    Raises:
        HTTPException: If user is inactive
    """
    if current_user.is_disabled:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled",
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