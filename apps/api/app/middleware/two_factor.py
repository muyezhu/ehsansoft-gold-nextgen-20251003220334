"""
Two-factor authentication middleware.

This middleware enforces 2FA for users who have it enabled.
It checks for a valid 2FA session token on protected endpoints.
"""
from typing import Callable, Optional, List, Set
import time
import jwt
from fastapi import Request, Response, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
import logging
import os
import re

from app.core.security import decode_jwt_token, get_nextauth_secret
from app.models.user import User
from app.db.session import get_db

logger = logging.getLogger(__name__)


class TwoFactorMiddleware(BaseHTTPMiddleware):
    """
    Middleware to enforce 2FA for users who have it enabled.
    
    This middleware checks if a user has 2FA enabled and if so, it verifies
    that they have completed the 2FA verification step before allowing access
    to protected endpoints.
    """
    
    def __init__(
        self,
        app: ASGIApp,
        excluded_paths: Optional[List[str]] = None,
        otp_path_pattern: str = r"^/api/v[0-9]+/auth/otp/.*$",
    ):
        """
        Initialize the middleware.
        
        Args:
            app: The ASGI app
            excluded_paths: List of paths to exclude from 2FA check
            otp_path_pattern: Regex pattern for OTP-related paths
        """
        super().__init__(app)
        self.excluded_paths = set(excluded_paths or [])
        self.excluded_paths.add("/api/v1/auth/otp/validate-login")
        self.excluded_paths.add("/api/v1/auth/otp/status")
        self.otp_path_pattern = re.compile(otp_path_pattern)
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """
        Process the request and enforce 2FA if needed.
        
        Args:
            request: FastAPI request
            call_next: Next middleware or endpoint handler
            
        Returns:
            Response: The response from the API
        """
        # Skip 2FA check for excluded paths
        if request.url.path in self.excluded_paths or not request.url.path.startswith("/api/"):
            return await call_next(request)
        
        # Skip 2FA check for OTP-related paths
        if self.otp_path_pattern.match(request.url.path):
            return await call_next(request)
        
        # Check for authorization header
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            # No token, let the regular auth middleware handle it
            return await call_next(request)
        
        token = auth_header.split("Bearer ")[1]
        
        try:
            # Decode the token
            payload = decode_jwt_token(token)
            
            # Check if user has 2FA session
            has_2fa_session = payload.get("two_factor_verified", False)
            user_id = payload.get("sub")
            
            if not user_id:
                # Invalid token, let regular auth middleware handle it
                return await call_next(request)
            
            # Get database session
            db = next(get_db())
            
            # Check if user has 2FA enabled
            user = db.query(User).filter(User.id == user_id).first()
            if not user or not user.has_2fa:
                # User doesn't have 2FA enabled, proceed
                return await call_next(request)
            
            # Check if 2FA is verified
            if not has_2fa_session:
                logger.warning(f"User {user_id} with 2FA enabled attempting to access {request.url.path} without 2FA verification")
                
                # Return 401 with a specific error message to trigger OTP verification
                return Response(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content='{"detail": "Two-factor authentication required", "code": "2FA_REQUIRED"}',
                    media_type="application/json",
                    headers={"WWW-Authenticate": "Bearer"},
                )
            
            # 2FA is verified, proceed
            return await call_next(request)
            
        except HTTPException:
            # Pass through HTTP exceptions from token validation
            raise
        except Exception as e:
            logger.error(f"Error in 2FA middleware: {str(e)}")
            return await call_next(request)


def create_2fa_session_token(token: str, user_id: str) -> str:
    """
    Create a new JWT token with 2FA verification flag.
    
    Args:
        token: Original JWT token
        user_id: User ID
        
    Returns:
        str: New JWT token with 2FA verification flag
    """
    # Decode the original token
    secret = get_nextauth_secret()
    payload = jwt.decode(token, secret, algorithms=["HS256"])
    
    # Add 2FA verification flag
    payload["two_factor_verified"] = True
    
    # Create a new token
    new_token = jwt.encode(payload, secret, algorithm="HS256")
    
    return new_token 