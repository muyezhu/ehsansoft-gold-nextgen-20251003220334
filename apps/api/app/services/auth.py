"""
Auth0 authentication service for MelliGold NextGen API.

This module provides comprehensive Auth0 integration with:
- OAuth 2.1 PKCE flow for secure authentication
- Multi-factor authentication (MFA) support
- JWT validation with role-based permissions
- User management with Auth0 Management API
"""

import os
import jwt
import time
import hashlib
import base64
import secrets
import json
import logging
from typing import Dict, Optional, List, Any, Union
from fastapi import Depends, HTTPException, status, Request, WebSocket
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import httpx

from app.models.user import User
from app.core.config import settings
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_session
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload
from app.services.metrics_service import record_login_metrics

# Setup logger
logger = logging.getLogger(__name__)

# Auth0 configuration
AUTH0_DOMAIN = settings.auth0_domain
AUTH0_CLIENT_ID = settings.auth0_client_id
AUTH0_CLIENT_SECRET = settings.auth0_client_secret
AUTH0_API_AUDIENCE = settings.auth0_audience
AUTH0_ISSUER = f"https://{AUTH0_DOMAIN}/"
AUTH0_ALGORITHMS = ["RS256"]
AUTH0_MANAGEMENT_TOKEN_CACHE = {"token": None, "expires_at": 0}

# Security scheme for Swagger UI
security = HTTPBearer(auto_error=False)

# Cache for Auth0 public keys (JWKs)
jwks_cache = {}
jwks_cache_timestamp = 0
CACHE_TTL = 3600  # 1 hour


async def get_jwks():
    """
    Retrieve the JWKs from Auth0's well-known endpoint.
    Caches results to minimize requests.
    """
    global jwks_cache, jwks_cache_timestamp
    
    # Return cached keys if they're still valid
    current_time = time.time()
    if jwks_cache and (current_time - jwks_cache_timestamp) < CACHE_TTL:
        return jwks_cache
    
    # Fetch new keys from Auth0
    url = f"https://{AUTH0_DOMAIN}/.well-known/jwks.json"
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        response.raise_for_status()
        jwks = response.json()
        
    jwks_cache = jwks
    jwks_cache_timestamp = current_time
    return jwks


def get_key_from_jwks(token: str, jwks: Dict) -> Dict:
    """
    Get the signing key from the JWKs that matches the token's key ID.
    """
    # Get the key ID from the token header
    try:
        unverified_header = jwt.get_unverified_header(token)
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token header",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    kid = unverified_header.get("kid")
    if not kid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No key ID in token header",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Find the matching key in JWKs
    rsa_key = {}
    for key in jwks["keys"]:
        if key["kid"] == kid:
            rsa_key = {
                "kty": key["kty"],
                "kid": key["kid"],
                "use": key["use"],
                "n": key["n"],
                "e": key["e"],
            }
            break
    
    if not rsa_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unable to find appropriate key",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return rsa_key


async def validate_token(token: str) -> Dict:
    """
    Validate a JWT token against Auth0's JWKS.
    
    Args:
        token: JWT token to validate
        
    Returns:
        Decoded token payload
    """
    try:
        jwks = await get_jwks()
        rsa_key = get_key_from_jwks(token, jwks)
        
        # Decode and validate the token
        payload = jwt.decode(
            token,
            rsa_key,
            algorithms=AUTH0_ALGORITHMS,
            audience=AUTH0_API_AUDIENCE,
            issuer=AUTH0_ISSUER,
        )
        
        return payload
    
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.JWTClaimsError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid claims: please check audience and issuer",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Unable to validate token: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_token_from_request(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    request: Request = None,
) -> str:
    """
    Extract the token from the Authorization header or query parameters.
    
    Args:
        credentials: Authorization credentials
        request: FastAPI request object
        
    Returns:
        JWT token
    """
    # Try to get token from Authorization header
    if credentials:
        return credentials.credentials
    
    # Try to get token from request cookies
    if request:
        token = request.cookies.get("access_token")
        if token:
            return token
        
        # Try to get token from query parameters
        token = request.query_params.get("access_token")
        if token:
            return token
    
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Missing authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )


async def get_token_from_cookie(websocket: WebSocket) -> Optional[str]:
    """
    Extract the token from cookies in WebSocket request.
    
    Args:
        websocket: FastAPI WebSocket connection
        
    Returns:
        JWT token if found, None otherwise
    """
    cookies = websocket.cookies
    token = cookies.get("access_token")
    
    if not token:
        # Try to get token from query parameters
        token = websocket.query_params.get("access_token")
    
    return token


async def get_current_user_from_token(token: str, db: AsyncSession) -> User:
    """
    Get the current user from the database based on the token.
    Creates the user if they don't exist yet.
    
    Args:
        token: JWT token
        db: Database session
        
    Returns:
        User object
    """
    # Validate the token
    payload = await validate_token(token)
    
    # Extract user ID from token
    auth0_id = payload.get("sub")
    if not auth0_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing user ID",
        )
    
    # Get user from database
    query = select(User).where(User.auth0_id == auth0_id)
    result = await db.execute(query)
    user = result.scalar_one_or_none()
    
    if not user:
        # User doesn't exist yet, create them
        email = payload.get("email")
        name = payload.get("name", "")
        
        if not email:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: missing email",
            )
        
        user = User(
            auth0_id=auth0_id,
            email=email,
            full_name=name,
            short_name=name.split()[0] if name else "",
            is_active=True,
            is_verified=payload.get("email_verified", False),
        )
        
        db.add(user)
        await db.commit()
        await db.refresh(user)
    
    return user


async def get_current_user(
    token: str = Depends(get_token_from_request),
    db: AsyncSession = Depends(get_session),
) -> User:
    """
    Get the current authenticated user.
    
    Args:
        token: JWT token
        db: Database session
        
    Returns:
        User object
    """
    try:
        user = await get_current_user_from_token(token, db)
        
        # Record successful login metric
        await record_login_metrics(success=True)
        
        return user
    except HTTPException as e:
        # Record failed login metric
        await record_login_metrics(success=False)
        raise e
    except Exception as e:
        # Record failed login metric
        await record_login_metrics(success=False)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Authentication error: {str(e)}",
        )


async def get_current_user_ws(websocket: WebSocket, token: str) -> Optional[User]:
    """
    Get the current authenticated user for WebSocket connections.
    
    Args:
        websocket: WebSocket connection
        token: JWT token
        
    Returns:
        User object or None if not authenticated
    """
    try:
        # Validate the token
        payload = await validate_token(token)
        
        # Get database session
        async with get_session() as db:
            user = await get_current_user_from_token(token, db)
            return user
    except Exception:
        return None


def require_admin(user: User = Depends(get_current_user)):
    """
    Dependency for admin-only routes.
    
    Args:
        user: Authenticated user
        
    Returns:
        User if admin, raises exception otherwise
    """
    if not user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required",
        )
    return user


# PKCE (Proof Key for Code Exchange) helper functions
def generate_code_verifier() -> str:
    """
    Generate a random PKCE code verifier.
    
    Returns:
        Random string between 43 and 128 characters
    """
    return secrets.token_urlsafe(64)


def generate_code_challenge(code_verifier: str) -> str:
    """
    Generate a PKCE code challenge from the code verifier.
    Uses SHA-256 for the transformation.
    
    Args:
        code_verifier: PKCE code verifier
        
    Returns:
        URL-safe base64-encoded code challenge
    """
    code_challenge = hashlib.sha256(code_verifier.encode()).digest()
    return base64.urlsafe_b64encode(code_challenge).decode().rstrip("=")


async def get_management_api_token() -> str:
    """
    Get an access token for the Auth0 Management API.
    Caches the token until it expires.
    
    Returns:
        Access token for Auth0 Management API
    """
    global AUTH0_MANAGEMENT_TOKEN_CACHE
    
    # Return cached token if it's still valid
    current_time = time.time()
    if (
        AUTH0_MANAGEMENT_TOKEN_CACHE["token"] and 
        current_time < AUTH0_MANAGEMENT_TOKEN_CACHE["expires_at"]
    ):
        return AUTH0_MANAGEMENT_TOKEN_CACHE["token"]
    
    # Request a new token
    url = f"https://{AUTH0_DOMAIN}/oauth/token"
    payload = {
        "client_id": AUTH0_CLIENT_ID,
        "client_secret": AUTH0_CLIENT_SECRET,
        "audience": f"https://{AUTH0_DOMAIN}/api/v2/",
        "grant_type": "client_credentials",
    }
    
    async with httpx.AsyncClient() as client:
        response = await client.post(url, json=payload)
        response.raise_for_status()
        data = response.json()
        
    # Cache the token
    AUTH0_MANAGEMENT_TOKEN_CACHE["token"] = data["access_token"]
    AUTH0_MANAGEMENT_TOKEN_CACHE["expires_at"] = current_time + data["expires_in"] - 60  # 60s buffer
    
    return data["access_token"]


async def enable_mfa_for_user(user_id: str) -> Dict:
    """
    Enable MFA for a user in Auth0.
    
    Args:
        user_id: Auth0 user ID
        
    Returns:
        MFA enrollment ticket
    """
    token = await get_management_api_token()
    
    # Get user's enrollment status first
    url = f"https://{AUTH0_DOMAIN}/api/v2/users/{user_id}/enrollments"
    
    async with httpx.AsyncClient() as client:
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.get(url, headers=headers)
        response.raise_for_status()
        enrollments = response.json()
        
        # If user already has MFA, just return the status
        if enrollments:
            return {"status": "enrolled", "enrollments": enrollments}
        
        # Create enrollment ticket
        ticket_url = f"https://{AUTH0_DOMAIN}/api/v2/guardian/enrollments/ticket"
        ticket_payload = {
            "user_id": user_id,
            "email": None,  # Use the email in the user's profile
            "send_mail": False,  # Don't send email, we'll handle the enrollment in the app
        }
        
        ticket_response = await client.post(
            ticket_url, 
            json=ticket_payload, 
            headers=headers
        )
        ticket_response.raise_for_status()
        ticket_data = ticket_response.json()
        
        return {
            "status": "pending_enrollment",
            "ticket": ticket_data["ticket_id"],
            "ticket_url": ticket_data["ticket_url"]
        }


async def get_user_mfa_status(user_id: str) -> Dict:
    """
    Get MFA status for a user.
    
    Args:
        user_id: Auth0 user ID
        
    Returns:
        MFA enrollment status
    """
    token = await get_management_api_token()
    url = f"https://{AUTH0_DOMAIN}/api/v2/users/{user_id}/enrollments"
    
    async with httpx.AsyncClient() as client:
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.get(url, headers=headers)
        response.raise_for_status()
        enrollments = response.json()
        
        return {
            "is_enrolled": len(enrollments) > 0,
            "enrollments": enrollments
        }


async def remove_mfa_enrollment(user_id: str, enrollment_id: str) -> None:
    """
    Remove an MFA enrollment from a user.
    
    Args:
        user_id: Auth0 user ID
        enrollment_id: MFA enrollment ID
    """
    token = await get_management_api_token()
    url = f"https://{AUTH0_DOMAIN}/api/v2/users/{user_id}/enrollments/{enrollment_id}"
    
    async with httpx.AsyncClient() as client:
        headers = {"Authorization": f"Bearer {token}"}
        response = await client.delete(url, headers=headers)
        response.raise_for_status() 