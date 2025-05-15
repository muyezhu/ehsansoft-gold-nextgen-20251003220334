import hmac
import hashlib
import json
from typing import Dict, Any, Optional
import os
import jwt
from datetime import datetime, timezone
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


def get_nextauth_secret() -> str:
    """
    Get the NextAuth secret key from environment variables.
    This is used to verify JWT tokens issued by NextAuth.js.
    
    Returns:
        str: The NextAuth secret key
    """
    nextauth_secret = os.getenv("NEXTAUTH_SECRET")
    if not nextauth_secret:
        logger.warning("NEXTAUTH_SECRET environment variable not set, using fallback secret")
        nextauth_secret = settings.JWT_SECRET_KEY
    
    return nextauth_secret


def decode_jwt_token(token: str) -> Dict[str, Any]:
    """
    Decode and validate a JWT token.
    
    Args:
        token: JWT token to decode
        
    Returns:
        Dict[str, Any]: Token payload
        
    Raises:
        HTTPException: If token is invalid or expired
    """
    secret = get_nextauth_secret()
    
    try:
        # Decode JWT token
        payload = jwt.decode(
            token, 
            secret, 
            algorithms=["HS256"]
        )
        
        # Verify expiration time
        exp = payload.get("exp")
        if not exp:
            logger.warning("Token missing expiration claim")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: missing expiration"
            )
            
        current_time = datetime.now(timezone.utc).timestamp()
        if current_time > exp:
            logger.info(f"Token expired: exp={exp}, current={current_time}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has expired"
            )
        
        return payload
        
    except jwt.ExpiredSignatureError:
        logger.warning("Token expired (JWT verification)")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
            headers={"WWW-Authenticate": "Bearer"}
        )
    except jwt.InvalidTokenError as e:
        logger.error(f"Invalid token: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"}
        )
    except jwt.PyJWTError as e:
        logger.error(f"JWT validation error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
            headers={"WWW-Authenticate": "Bearer"}
        )


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db = Depends(get_db)) -> User:
    """
    Get the current authenticated user. This function performs token validation,
    then fetches the user from the database based on the token claims.
    
    Args:
        credentials: HTTP Authorization Bearer token
        db: Database session
        
    Returns:
        User: Authenticated user object
        
    Raises:
        HTTPException: If token is invalid, expired, or user not found
    """
    if not credentials:
        logger.warning("No credentials provided for protected endpoint")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"}
        )
    
    # Decode and validate the token
    payload = decode_jwt_token(credentials.credentials)
    
    # Extract user ID (sub) from payload
    user_id = payload.get("sub")
    if not user_id:
        logger.error("Token missing subject claim")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing user identifier",
            headers={"WWW-Authenticate": "Bearer"}
        )
    
    # Get user from database
    query = db.query(User).filter(User.auth0_id == user_id)
    user = query.first()
    
    if not user:
        logger.warning(f"User with auth0_id {user_id} not found in database")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"}
        )
    
    if not user.is_active:
        logger.warning(f"Inactive user {user_id} attempted to access protected endpoint")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Inactive user",
            headers={"WWW-Authenticate": "Bearer"}
        )
    
    return user


async def get_optional_user(
    request: Request,
    db = Depends(get_db)
) -> Optional[User]:
    """
    Attempts to validate the JWT token if present, but doesn't require it.
    
    Args:
        request: FastAPI request object
        db: Database session
        
    Returns:
        Optional[User]: The authenticated user or None if no valid token
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    
    token = auth_header.split("Bearer ")[1]
    
    try:
        # Decode and validate the token
        payload = decode_jwt_token(token)
        
        # Get user from database
        user_id = payload.get("sub")
        if not user_id:
            return None
        
        user = await db.execute(User.select().where(User.id == user_id))
        user = user.first()
        
        return user
    except HTTPException:
        # Any token validation error just returns None
        return None
    except Exception as e:
        logger.error(f"Error in optional user authentication: {str(e)}")
        return None 