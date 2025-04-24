"""
Authentication routes for the Auth0 integration.

This module provides FastAPI endpoints for handling Auth0 authentication:
- Login (redirect to Auth0)
- Callback (handle Auth0 redirect with code)
- Logout
- Token refresh
- User info
"""
import os
import secrets
import logging
from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status, Request, Response, Cookie, Query
from fastapi.responses import RedirectResponse, JSONResponse
from pydantic import BaseModel, Field

from app.core.config import settings
from app.auth.auth0 import (
    get_login_url, 
    exchange_code_for_token, 
    refresh_token,
    get_user_info,
    logout,
    get_current_user
)

# Setup logging
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/auth", tags=["authentication"])

# Helper classes
class CodeExchangeRequest(BaseModel):
    """Request body for token exchange."""
    code: str = Field(..., description="Authorization code from Auth0")
    code_verifier: str = Field(..., description="PKCE code verifier")
    redirect_uri: str = Field(..., description="Redirect URI used in the authorization request")

class RefreshTokenRequest(BaseModel):
    """Request body for token refresh."""
    refresh_token: str = Field(..., description="Refresh token")

class TokenResponse(BaseModel):
    """Token response."""
    access_token: str
    id_token: Optional[str] = None
    token_type: str
    expires_in: int
    refresh_token: Optional[str] = None

# In a real application, we'd store these in Redis or another distributed cache
# For demo purposes, we're using in-memory storage
pkce_code_verifiers = {}  # Maps state -> code_verifier


@router.get("/login")
async def login(
    request: Request,
    redirect_uri: str = Query(..., description="URI to redirect after successful authentication"),
    audience: Optional[str] = Query(None, description="Optional API audience override")
):
    """
    Redirect to Auth0 login page with PKCE flow.
    
    Args:
        redirect_uri: URI to redirect after successful authentication
        audience: Optional API audience override
        
    Returns:
        Redirect to Auth0 login page
    """
    # Generate state parameter for CSRF protection
    state = secrets.token_urlsafe(32)
    
    # Generate code verifier for PKCE
    code_verifier = secrets.token_urlsafe(64)
    
    # Store code verifier for later use in callback
    pkce_code_verifiers[state] = {
        "code_verifier": code_verifier,
        "redirect_uri": redirect_uri
    }
    
    # Generate login URL
    login_url = await get_login_url(redirect_uri, state, audience)
    
    # Return redirect to Auth0 login page
    return RedirectResponse(url=login_url)


@router.get("/callback")
async def auth0_callback(
    request: Request,
    code: str = Query(..., description="Authorization code from Auth0"),
    state: str = Query(..., description="State parameter for CSRF protection")
):
    """
    Handle Auth0 callback after successful authentication.
    
    Args:
        code: Authorization code from Auth0
        state: State parameter for CSRF protection
        
    Returns:
        Redirect to the original redirect_uri with token in query params
    """
    try:
        # Verify state parameter
        if state not in pkce_code_verifiers:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid state parameter"
            )
        
        # Get code verifier and redirect URI
        code_verifier = pkce_code_verifiers[state]["code_verifier"]
        redirect_uri = pkce_code_verifiers[state]["redirect_uri"]
        
        # Clean up
        del pkce_code_verifiers[state]
        
        # Exchange code for token
        token_response = await exchange_code_for_token(code, code_verifier, redirect_uri)
        
        # In a real implementation, you might set cookies or forward tokens
        # to the client application in a secure way
        
        # For demo, we'll redirect with tokens as query params
        # NOTE: In production, never pass tokens in URL query parameters!
        redirect_url = f"{redirect_uri}?access_token={token_response['access_token']}"
        
        if "refresh_token" in token_response:
            redirect_url += f"&refresh_token={token_response['refresh_token']}"
            
        if "id_token" in token_response:
            redirect_url += f"&id_token={token_response['id_token']}"
        
        return RedirectResponse(url=redirect_url)
    
    except Exception as e:
        logger.error(f"Error in callback: {str(e)}")
        # Redirect to front-end error page
        error_redirect = f"{settings.FRONTEND_URL}/auth/error?message=Authentication%20failed"
        return RedirectResponse(url=error_redirect)


@router.post("/token", response_model=TokenResponse)
async def token_exchange(request: CodeExchangeRequest):
    """
    Exchange authorization code for tokens.
    Used when the front-end handles the Auth0 redirect.
    
    Args:
        request: Code exchange request with code, code_verifier, and redirect_uri
        
    Returns:
        Token response
    """
    try:
        token_response = await exchange_code_for_token(
            request.code, 
            request.code_verifier, 
            request.redirect_uri
        )
        return token_response
    except Exception as e:
        logger.error(f"Error exchanging token: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to exchange code for token"
        )


@router.post("/refresh", response_model=TokenResponse)
async def refresh(request: RefreshTokenRequest):
    """
    Refresh an access token using a refresh token.
    
    Args:
        request: Refresh token request
        
    Returns:
        New token response
    """
    try:
        token_response = await refresh_token(request.refresh_token)
        return token_response
    except Exception as e:
        logger.error(f"Error refreshing token: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to refresh token"
        )


@router.get("/userinfo")
async def userinfo(user: Dict[str, Any] = Depends(get_current_user)):
    """
    Get the authenticated user's information.
    
    Args:
        user: User information from the token
        
    Returns:
        User profile information
    """
    return user


@router.get("/logout")
async def auth0_logout(
    request: Request,
    redirect_uri: Optional[str] = Query(None, description="URI to redirect after logout")
):
    """
    Logout and redirect to Auth0 logout endpoint.
    
    Args:
        redirect_uri: URI to redirect after logout
        
    Returns:
        Redirect to Auth0 logout endpoint
    """
    redirect_to = redirect_uri or settings.FRONTEND_URL
    logout_url = await logout(redirect_to)
    
    # In a real implementation, you would also clear any session cookies
    return RedirectResponse(url=logout_url) 