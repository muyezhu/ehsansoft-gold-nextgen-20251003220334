"""
Auth0 authentication module for MelliGold NextGen API.

This module provides JWT validation and user authentication for the API.
It integrates with Auth0 for secure authentication and authorization.
"""

import os
import jwt
import time
from typing import Dict, Optional, List, Union, Any
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import httpx

from app.models import User
from app.utils.settings import get_settings

# Auth configuration
settings = get_settings()
AUTH0_DOMAIN = settings.auth0_domain
AUTH0_API_AUDIENCE = settings.auth0_audience
AUTH0_ISSUER = f"https://{AUTH0_DOMAIN}/"
AUTH0_ALGORITHMS = ["RS256"]

# Security scheme for Swagger UI
security = HTTPBearer()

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


async def decode_and_validate_token(token: str) -> Dict:
    """
    Decode and validate the JWT token using Auth0's public keys.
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
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unable to validate token",
            headers={"WWW-Authenticate": "Bearer"},
        )


def get_token_from_request(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> str:
    """
    Extract the token from the Authorization header.
    """
    return credentials.credentials


async def get_token_data(token: str = Depends(get_token_from_request)) -> Dict:
    """
    Get the decoded token data after validation.
    """
    return await decode_and_validate_token(token)


def get_user_id_from_token(token_data: Dict) -> str:
    """
    Extract the user ID from the token data.
    Uses the 'sub' claim which contains the Auth0 user ID.
    """
    return token_data.get("sub")


async def get_user_from_token(token_data: Dict = Depends(get_token_data)) -> User:
    """
    Get the user from the database based on the token data.
    Creates the user if they don't exist in our database yet.
    """
    auth0_user_id = get_user_id_from_token(token_data)
    
    # Try to find the user in our database
    user = await User.filter(auth0_id=auth0_user_id).first()
    
    if not user:
        # User doesn't exist in our database yet
        # We'll create them based on the token data
        email = token_data.get("email")
        name = token_data.get("name", "")
        if not email:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email missing from token",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Create new user
        user = await User.create(
            auth0_id=auth0_user_id,
            email=email,
            full_name=name,
            short_name=name.split()[0] if name else "",
            is_active=True,
            is_verified=token_data.get("email_verified", False)
        )
    
    return user


async def get_current_user(token_data: Dict = Depends(get_token_data)) -> User:
    """
    Get the current authenticated user.
    This is the main dependency to use for protected routes.
    """
    user = await get_user_from_token(token_data)
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled",
        )
    
    return user


async def get_current_active_verified_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Get the current user and ensure they're verified.
    Use this for endpoints that require email verification.
    """
    if not current_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User email not verified",
        )
    
    return current_user


async def get_current_superuser(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Get the current user and ensure they're a superuser.
    Use this for admin-only endpoints.
    """
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions",
        )
    
    return current_user


def has_required_permissions(
    token_data: Dict, required_permissions: List[str]
) -> bool:
    """
    Check if the token has the required permissions.
    """
    if not required_permissions:
        return True
    
    permissions = token_data.get("permissions", [])
    for permission in required_permissions:
        if permission not in permissions:
            return False
    
    return True


# Permission dependency factory
def requires_permissions(required_permissions: List[str]):
    """
    Create a dependency that checks for specific permissions.
    Example: @router.get("/admin", dependencies=[Depends(requires_permissions(["read:admin"]))])
    """
    
    async def _check_permissions(token_data: Dict = Depends(get_token_data)):
        if not has_required_permissions(token_data, required_permissions):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return token_data
    
    return _check_permissions


# Function to get user ID for services that need it
async def get_user_id_from_token_str(token: str) -> str:
    """
    Get user ID from token string.
    Useful for services that receive the token string directly.
    """
    token_data = await decode_and_validate_token(token)
    return get_user_id_from_token(token_data) 