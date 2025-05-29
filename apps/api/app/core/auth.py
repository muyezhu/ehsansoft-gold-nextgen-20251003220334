"""
Unified Auth0 authentication module for the FastAPI backend.

This module centralizes all Auth0 authentication logic to ensure consistent 
JWT validation across the application.
"""

import jwt
import time
import logging
from typing import Dict, Optional, List, Any, Union
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import httpx

from app.core.config import settings
from app.models.user import User
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from sqlalchemy.future import select

# Setup logger
logger = logging.getLogger(__name__)

# Auth0 configuration
AUTH0_DOMAIN = settings.AUTH0_DOMAIN
AUTH0_API_AUDIENCE = settings.AUTH0_API_AUDIENCE
AUTH0_ISSUER = f"https://{AUTH0_DOMAIN}/"
AUTH0_ALGORITHMS = ["RS256"]

# HTTP Bearer security scheme
security = HTTPBearer(auto_error=False)

# Cache for Auth0 public keys (JWKs)
jwks_cache = {}
jwks_cache_timestamp = 0
CACHE_TTL = 3600  # 1 hour


async def get_jwks():
    """
    Retrieve the JWKs from Auth0's well-known endpoint.
    Uses caching to minimize requests.
    
    Returns:
        Dict: The JWKS response containing public keys
    """
    global jwks_cache, jwks_cache_timestamp
    
    # Return cached keys if they're still valid
    current_time = time.time()
    if jwks_cache and (current_time - jwks_cache_timestamp) < CACHE_TTL:
        return jwks_cache
    
    # Fetch new keys from Auth0
    url = f"https://{AUTH0_DOMAIN}/.well-known/jwks.json"
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url)
            response.raise_for_status()
            jwks = response.json()
            
        jwks_cache = jwks
        jwks_cache_timestamp = current_time
        return jwks
    except Exception as e:
        logger.error(f"Failed to fetch JWKS: {str(e)}")
        # If we have cached keys, return them even if expired
        if jwks_cache:
            logger.warning("Using expired JWKS cache")
            return jwks_cache
        raise


def get_rsa_key_from_jwks(token: str, jwks: Dict) -> Dict:
    """
    Get the RSA public key from JWKS that matches the key ID in the token.
    
    Args:
        token: JWT token
        jwks: JSON Web Key Set
    
    Returns:
        Dict: RSA public key for token verification
        
    Raises:
        HTTPException: If matching key cannot be found
    """
    try:
        # Get the key ID from the token header
        unverified_header = jwt.get_unverified_header(token)
        kid = unverified_header.get("kid")
        
        if not kid:
            logger.warning("Token missing 'kid' in header")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: missing key ID",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Find the matching key in JWKS
        for key in jwks.get("keys", []):
            if key.get("kid") == kid:
                return {
                    "kty": key.get("kty"),
                    "kid": key.get("kid"),
                    "use": key.get("use"),
                    "n": key.get("n"),
                    "e": key.get("e"),
                }
        
        logger.warning(f"No matching key found for kid: {kid}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: no matching key found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.PyJWTError as e:
        logger.error(f"JWT header parsing error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token format",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def validate_auth0_token(token: str) -> Dict:
    """
    Validate an Auth0 JWT token using RS256 and JWKS.
    
    Args:
        token: JWT token to validate
        
    Returns:
        Dict: Decoded token payload
        
    Raises:
        HTTPException: If token is invalid
    """
    try:
        # Get JWKS and find matching key
        jwks = await get_jwks()
        rsa_key = get_rsa_key_from_jwks(token, jwks)
        
        # Verify and decode the token
        payload = jwt.decode(
            token,
            rsa_key,
            algorithms=AUTH0_ALGORITHMS,
            audience=AUTH0_API_AUDIENCE,
            issuer=AUTH0_ISSUER,
        )
        
        return payload
    except jwt.ExpiredSignatureError:
        logger.warning("Token expired")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.JWTClaimsError as e:
        logger.warning(f"JWT claims error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid claims: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except Exception as e:
        logger.error(f"Token validation error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_token_from_request(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    request: Request = None,
) -> str:
    """
    Extract JWT token from request (Authorization header, cookies, or query).
    
    Args:
        credentials: HTTP Authorization credentials
        request: FastAPI request object
        
    Returns:
        str: JWT token
        
    Raises:
        HTTPException: If no token is found
    """
    # Try Authorization header
    if credentials and credentials.credentials:
        return credentials.credentials
    
    if request:
        # Try cookies
        token = request.cookies.get("auth_token") or request.cookies.get("access_token")
        if token:
            return token
        
        # Try query parameters
        token = request.query_params.get("token") or request.query_params.get("access_token")
        if token:
            return token
    
    logger.warning("No authentication token found in request")
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required",
        headers={"WWW-Authenticate": "Bearer"},
    )


async def get_current_user(
    token: str = Depends(get_token_from_request),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Get the current authenticated user from the database.
    
    Args:
        token: JWT token
        db: Database session
        
    Returns:
        User: Authenticated user
        
    Raises:
        HTTPException: If user is not found or inactive
    """
    # Validate token
    payload = await validate_auth0_token(token)
    
    # Extract user identifier
    auth0_id = payload.get("sub")
    if not auth0_id:
        logger.error("Token missing 'sub' claim")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing user identifier",
        )
    
    # Get user from database
    query = select(User).where(User.auth0_id == auth0_id)
    result = await db.execute(query)
    user = result.scalar_one_or_none()
    
    if not user:
        logger.warning(f"User not found for Auth0 ID: {auth0_id}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    
    if not user.is_active:
        logger.warning(f"Inactive user attempted access: {auth0_id}")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
        )
    
    return user


def admin_required(user: User = Depends(get_current_user)) -> User:
    """
    Dependency to ensure the user has admin privileges.
    
    Args:
        user: Authenticated user
        
    Returns:
        User: Admin user
        
    Raises:
        HTTPException: If user is not an admin
    """
    if not user.is_superuser and not user.has_permission("admin:access"):
        logger.warning(f"Unauthorized admin access attempt by user {user.id}")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return user


async def get_optional_user(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """
    Get the current user if authenticated, otherwise return None.
    Useful for endpoints that work with or without authentication.
    
    Args:
        request: FastAPI request
        db: Database session
        
    Returns:
        Optional[User]: Authenticated user or None
    """
    try:
        # Try to get token from request
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.replace("Bearer ", "")
            payload = await validate_auth0_token(token)
            
            # Get user from database
            auth0_id = payload.get("sub")
            if auth0_id:
                query = select(User).where(User.auth0_id == auth0_id)
                result = await db.execute(query)
                return result.scalar_one_or_none()
        
        # Also try cookie-based authentication
        token = request.cookies.get("auth_token") or request.cookies.get("access_token")
        if token:
            payload = await validate_auth0_token(token)
            
            # Get user from database
            auth0_id = payload.get("sub")
            if auth0_id:
                query = select(User).where(User.auth0_id == auth0_id)
                result = await db.execute(query)
                return result.scalar_one_or_none()
    
    except (HTTPException, Exception) as e:
        # Log but don't raise for optional auth
        logger.debug(f"Optional auth failed: {str(e)}")
    
    return None
