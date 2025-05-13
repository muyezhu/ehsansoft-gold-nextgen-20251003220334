import hmac
import hashlib
import json
from typing import Dict, Any, Optional
import os
import jwt
from datetime import datetime
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.core.config import settings
from app.models.user import User
from app.db.session import get_db
import logging

logger = logging.getLogger(__name__)

# Security utilities
security = HTTPBearer()

def get_hmac_signature(data: Dict[str, Any]) -> str:
    """
    Generate an HMAC signature for transaction security.
    
    This helps protect transaction data from tampering by signing
    the transaction details with a secret key.
    
    Args:
        data: Dictionary containing transaction data
        
    Returns:
        str: HMAC signature as hexadecimal string
    """
    # Get secret key from environment
    secret_key = os.getenv("TRANSACTION_HMAC_SECRET", "default-secret-change-in-production")
    
    # Convert data to sorted JSON string to ensure consistent ordering
    message = json.dumps(data, sort_keys=True).encode('utf-8')
    
    # Create signature using SHA-256
    signature = hmac.new(
        key=secret_key.encode('utf-8'),
        msg=message,
        digestmod=hashlib.sha256
    ).hexdigest()
    
    return signature


def verify_hmac_signature(data: Dict[str, Any], signature: str) -> bool:
    """
    Verify an HMAC signature for transaction security.
    
    Args:
        data: Dictionary containing transaction data
        signature: HMAC signature to verify
        
    Returns:
        bool: True if signature is valid, False otherwise
    """
    expected_signature = get_hmac_signature(data)
    
    # Use constant-time comparison to prevent timing attacks
    return hmac.compare_digest(expected_signature, signature)


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db = Depends(get_db)
) -> User:
    """
    Validates a JWT token from NextAuth.js and returns the user.
    
    Args:
        request: FastAPI request object
        credentials: HTTP Authorization Bearer token
        db: Database session
        
    Returns:
        User: The authenticated user
        
    Raises:
        HTTPException: If token is invalid, expired, or user not found
    """
    token = credentials.credentials
    
    # Get NextAuth secret from environment
    secret = os.getenv("NEXTAUTH_SECRET")
    if not secret:
        logger.error("NEXTAUTH_SECRET environment variable not set")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Server misconfiguration - missing authentication secret"
        )
    
    try:
        # Decode JWT token
        payload = jwt.decode(
            token, 
            secret, 
            algorithms=["HS256"]
        )
        
        # Verify expiration time
        exp = payload.get("exp")
        if not exp or datetime.utcnow().timestamp() > exp:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has expired"
            )
        
        # Get user from database
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload"
            )
        
        user = await db.execute(User.select().where(User.id == user_id))
        user = user.first()
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found"
            )
        
        return user
    
    except jwt.PyJWTError as e:
        logger.error(f"JWT validation error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token"
        ) 