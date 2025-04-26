"""
Authentication routes for Auth0 integration with PKCE flow and MFA support.

This module provides FastAPI endpoints for handling the OAuth 2.1 PKCE flow:
- Login with PKCE (generates code verifier and redirects to Auth0)
- Callback handling (exchanges code for tokens)
- MFA enrollment and status
- Logout endpoint
"""

import os
import secrets
import logging
import time
import json
import base64
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, status, Request, Response, Cookie, Query
from fastapi.responses import RedirectResponse, JSONResponse
from pydantic import BaseModel, Field
import httpx

from app.services.auth import (
    generate_code_verifier,
    generate_code_challenge,
    get_current_user,
    enable_mfa_for_user,
    get_user_mfa_status,
    remove_mfa_enrollment
)
from app.models.user import User
from app.core.config import settings

# Setup logging
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/auth", tags=["authentication"])

# Auth0 configuration
AUTH0_DOMAIN = settings.auth0_domain
AUTH0_CLIENT_ID = settings.auth0_client_id
AUTH0_CLIENT_SECRET = settings.auth0_client_secret
AUTH0_AUDIENCE = settings.auth0_audience
AUTH0_CALLBACK_URL = settings.auth0_callback_url
FRONTEND_URL = settings.frontend_url

# In-memory store for PKCE code verifiers (in production, use Redis)
code_verifier_store = {}


# Request and response models
class LoginRequest(BaseModel):
    """Request model for login."""
    redirect_uri: str = Field(..., description="URI to redirect after successful login")
    audience: Optional[str] = Field(None, description="API audience override")
    connection: Optional[str] = Field(None, description="Auth0 connection to use")


class LoginResponse(BaseModel):
    """Response for login request."""
    authorization_url: str
    state: str
    code_verifier: str


class TokenRequest(BaseModel):
    """Request for token exchange."""
    code: str = Field(..., description="Authorization code from Auth0")
    code_verifier: str = Field(..., description="PKCE code verifier")
    redirect_uri: str = Field(..., description="Redirect URI used for login")
    state: str = Field(..., description="State parameter for CSRF protection")


class TokenResponse(BaseModel):
    """Response for token exchange."""
    access_token: str
    id_token: str
    refresh_token: Optional[str] = None
    token_type: str
    expires_in: int


class RefreshRequest(BaseModel):
    """Request for token refresh."""
    refresh_token: str = Field(..., description="Refresh token")


class MFAStatusResponse(BaseModel):
    """Response for MFA status check."""
    is_enrolled: bool
    enrollments: List[Dict[str, Any]] = []


class MFAEnrollResponse(BaseModel):
    """Response for MFA enrollment."""
    status: str
    ticket: Optional[str] = None
    ticket_url: Optional[str] = None
    enrollments: Optional[List[Dict[str, Any]]] = None


@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """
    Start the Auth0 PKCE login flow.
    
    Generates PKCE code verifier and challenge, then constructs the authorization URL.
    The frontend should redirect the user to this URL to authenticate with Auth0.
    
    Args:
        request: Login request with redirect URI
    
    Returns:
        Login response with authorization URL, state, and code verifier
    """
    # Generate state and code verifier
    state = secrets.token_urlsafe(32)
    code_verifier = generate_code_verifier()
    code_challenge = generate_code_challenge(code_verifier)
    
    # Store code verifier temporarily (in production, use Redis)
    # With TTL to clean up automatically
    code_verifier_store[state] = {
        "code_verifier": code_verifier,
        "expires_at": time.time() + 600  # 10 minutes
    }
    
    # Build authorization URL
    params = {
        "client_id": AUTH0_CLIENT_ID,
        "response_type": "code",
        "redirect_uri": request.redirect_uri,
        "scope": "openid profile email offline_access",
        "state": state,
        "code_challenge": code_challenge,
        "code_challenge_method": "S256",
    }
    
    # Add optional parameters
    if request.audience:
        params["audience"] = request.audience
    else:
        params["audience"] = AUTH0_AUDIENCE
        
    if request.connection:
        params["connection"] = request.connection
    
    # Build query string
    query_string = "&".join([f"{k}={v}" for k, v in params.items()])
    authorization_url = f"https://{AUTH0_DOMAIN}/authorize?{query_string}"
    
    return LoginResponse(
        authorization_url=authorization_url,
        state=state,
        code_verifier=code_verifier
    )


@router.post("/token", response_model=TokenResponse)
async def exchange_token(request: TokenRequest):
    """
    Exchange authorization code for tokens using PKCE flow.
    
    Args:
        request: Token request with code, code_verifier, and state
    
    Returns:
        Token response with access_token, id_token, refresh_token
    """
    # Verify state and get code verifier
    verifier_data = code_verifier_store.get(request.state)
    if not verifier_data or verifier_data["expires_at"] < time.time():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired state parameter"
        )
    
    # Clean up the stored verifier
    code_verifier = verifier_data["code_verifier"]
    del code_verifier_store[request.state]
    
    # Exchange code for tokens
    token_url = f"https://{AUTH0_DOMAIN}/oauth/token"
    payload = {
        "grant_type": "authorization_code",
        "client_id": AUTH0_CLIENT_ID,
        "client_secret": AUTH0_CLIENT_SECRET,
        "code": request.code,
        "redirect_uri": request.redirect_uri,
        "code_verifier": request.code_verifier
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(token_url, json=payload)
            response.raise_for_status()
            token_data = response.json()
            
            return TokenResponse(
                access_token=token_data["access_token"],
                id_token=token_data["id_token"],
                refresh_token=token_data.get("refresh_token"),
                token_type=token_data["token_type"],
                expires_in=token_data["expires_in"]
            )
    except httpx.HTTPStatusError as e:
        logger.error(f"Error exchanging token: {str(e)}")
        # Include Auth0 error details if available
        error_detail = "Failed to exchange code for tokens"
        try:
            error_data = e.response.json()
            if "error_description" in error_data:
                error_detail = error_data["error_description"]
        except Exception:
            pass
            
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_detail
        )


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(request: RefreshRequest):
    """
    Refresh an expired access token using a refresh token.
    
    Args:
        request: Refresh request with refresh token
    
    Returns:
        New token response
    """
    token_url = f"https://{AUTH0_DOMAIN}/oauth/token"
    payload = {
        "grant_type": "refresh_token",
        "client_id": AUTH0_CLIENT_ID,
        "client_secret": AUTH0_CLIENT_SECRET,
        "refresh_token": request.refresh_token
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(token_url, json=payload)
            response.raise_for_status()
            token_data = response.json()
            
            # Some Auth0 connections might not return a new refresh token
            refresh_token = token_data.get("refresh_token", request.refresh_token)
            
            return TokenResponse(
                access_token=token_data["access_token"],
                id_token=token_data["id_token"],
                refresh_token=refresh_token,
                token_type=token_data["token_type"],
                expires_in=token_data["expires_in"]
            )
    except httpx.HTTPStatusError as e:
        logger.error(f"Error refreshing token: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to refresh token"
        )


@router.get("/user")
async def get_user_profile(current_user: User = Depends(get_current_user)):
    """
    Get the current authenticated user's profile.
    
    Args:
        current_user: Current authenticated user
    
    Returns:
        User profile
    """
    return current_user


@router.get("/mfa/status", response_model=MFAStatusResponse)
async def get_mfa_status(current_user: User = Depends(get_current_user)):
    """
    Get the current user's MFA enrollment status.
    
    Args:
        current_user: Current authenticated user
    
    Returns:
        MFA status response
    """
    status = await get_user_mfa_status(current_user.auth0_id)
    return status


@router.post("/mfa/enroll", response_model=MFAEnrollResponse)
async def enroll_mfa(current_user: User = Depends(get_current_user)):
    """
    Start the MFA enrollment process for the current user.
    
    Args:
        current_user: Current authenticated user
    
    Returns:
        MFA enrollment response with ticket for enrollment
    """
    enrollment = await enable_mfa_for_user(current_user.auth0_id)
    return enrollment


@router.delete("/mfa/enrollment/{enrollment_id}")
async def delete_mfa_enrollment(
    enrollment_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Remove an MFA enrollment from the current user.
    
    Args:
        enrollment_id: MFA enrollment ID to remove
        current_user: Current authenticated user
    
    Returns:
        Success message
    """
    await remove_mfa_enrollment(current_user.auth0_id, enrollment_id)
    return {"message": "MFA enrollment removed successfully"}


@router.get("/logout")
async def logout(
    request: Request,
    redirect_uri: Optional[str] = Query(None, description="URI to redirect after logout")
):
    """
    Log out the current user and redirect to Auth0 logout endpoint.
    
    Args:
        redirect_uri: URI to redirect after logout
    
    Returns:
        Redirect to Auth0 logout
    """
    return_to = redirect_uri or FRONTEND_URL
    
    # Encode the return_to URL
    encoded_return_to = base64.urlsafe_b64encode(return_to.encode()).decode()
    
    # Build the logout URL
    logout_url = (
        f"https://{AUTH0_DOMAIN}/v2/logout?"
        f"client_id={AUTH0_CLIENT_ID}&"
        f"returnTo={return_to}"
    )
    
    # In a real implementation, you'd also clear cookies, session, etc.
    return RedirectResponse(url=logout_url) 