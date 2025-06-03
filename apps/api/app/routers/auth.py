"""
Authentication routes for Auth0 integration with PKCE flow and MFA support.

This module provides FastAPI endpoints for handling the OAuth 2.1 PKCE flow:
- Login with PKCE (generates code verifier and redirects to Auth0)
- Callback handling (exchanges code for tokens)
- MFA enrollment and status
- Logout endpoint
- NextAuth.js integration endpoints
"""

import os
import secrets
import logging
import time
import json
import base64
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, status, Request, Response, Cookie, Query, BackgroundTasks
from fastapi.responses import RedirectResponse, JSONResponse
from pydantic import BaseModel, Field
import httpx
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timedelta
from decimal import Decimal
import uuid

from app.services.auth import (
    generate_code_verifier,
    generate_code_challenge,
    get_current_user,
    enable_mfa_for_user,
    get_user_mfa_status,
    remove_mfa_enrollment,
    generate_verification_token,
    send_verification_sms,
    create_access_token,
    validate_token
)
from app.models.user import User
from app.models.wallet import Wallet
from app.models.ledger_entry import LedgerEntry
from app.core.config import settings
from app.database.session import get_db
from app.core.security import decode_jwt_token
from app.models.audit import AuditLog, AuditActionType
from app.services.notifications import _save_notification_to_db # Added
from app.models.notification import NotificationType, NotificationPriority # Added
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

# Added for phone OTP
import random
from redis.asyncio import Redis as AsyncRedis
from app.core.redis import get_redis_client
from app.models.user_profile import UserProfile
from app.models.wallet import CurrencyType
# Wallet model is already imported
# User model is already imported
# create_access_token from app.services.auth is already imported
# timedelta, uuid, status, HTTPException, Depends, APIRouter, BaseModel, Field are already imported
# AsyncSession and get_db are already imported
# settings from app.core.config is already imported
# logger is already configured and available

# Setup logging
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/auth", tags=["authentication"])

# Security scheme
security = HTTPBearer(auto_error=False)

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


class RegisterRequest(BaseModel):
    """Request model for user registration."""
    email: Optional[str] = Field(None, description="User's email address")
    phone: Optional[str] = Field(None, description="User's phone number")
    full_name: str = Field(..., description="User's full name")
    password: str = Field(..., min_length=8, description="User's password")
    verification_method: str = Field(..., description="Verification method (email or phone)")


class UserWithTokenResponse(BaseModel):
    """Response model for user registration."""
    user: Dict[str, Any]
    access_token: str
    token_type: str


class VerifyOtpRequest(BaseModel):
    """Request model for OTP verification."""
    email: Optional[str] = Field(None, description="User's email address")
    phone: Optional[str] = Field(None, description="User's phone number")
    code: str = Field(..., min_length=6, max_length=6, description="OTP code")
    verification_method: str = Field(..., description="Verification method (email or phone)")


class NextAuthCallbackRequest(BaseModel):
    """Request model for NextAuth callback integration."""
    token: str = Field(..., description="NextAuth JWT token")
    

class NextAuthResponse(BaseModel):
    """Response model for NextAuth callback."""
    success: bool
    user: Optional[Dict[str, Any]] = None
    error: Optional[str] = None


class ResendVerificationRequest(BaseModel):
    """Request model for resending verification code."""
    email: Optional[str] = Field(None, description="User's email address")
    phone: Optional[str] = Field(None, description="User's phone number")
    verification_method: str = Field(..., description="Verification method (email or phone)")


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


@router.post("/nextauth/validate", response_model=NextAuthResponse)
async def validate_nextauth_token(
    request: NextAuthCallbackRequest, 
    db: AsyncSession = Depends(get_db)
):
    """
    Validate a NextAuth.js token and return the associated user.
    
    This endpoint is used by the NextAuth.js middleware to validate tokens
    and retrieve user data for protected API routes.
    
    Args:
        request: Request containing NextAuth token
        db: Database session
        
    Returns:
        NextAuthResponse: Response with user data if successful
    """
    try:
        # Decode and validate token
        payload = decode_jwt_token(request.token)
        
        # Extract user ID
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: missing user identifier"
            )
        
        # Get or create user from database
        user_query = select(User).where(User.auth0_id == user_id)
        result = await db.execute(user_query)
        user = result.scalar_one_or_none()
        
        if not user:
            # User doesn't exist yet, create them based on token data
            email = payload.get("email")
            name = payload.get("name", "")
            
            if not email: # Should not happen if token is valid and contains email
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST, # 400 for bad data, 401 for auth issue
                    detail="Email missing from token for new user."
                )

            # Wrap User, UserProfile, Wallets, and AuditLog creation in a single transaction
            async with db.begin_nested(): # Assuming an outer transaction might exist or manage commit
                new_user = User( # Renamed to new_user to avoid confusion with outer 'user' variable
                    auth0_id=user_id, # This is the actual Auth0 ID
                    email=email,
                    full_name=name,
                    short_name=name.split()[0] if name else "",
                    phone_number=payload.get("phone_number"), # If available in Auth0 token
                    is_active=True,
                    is_verified=payload.get("email_verified", False),
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow()
                )
                db.add(new_user)
                await db.flush() # Get new_user.id for FKs

                # Create UserProfile
                user_profile = UserProfile(
                    id=str(uuid.uuid4()),
                    user_id=new_user.id,
                    country=payload.get("locale", "IR")[:2].upper() if payload.get("locale") else "IR"
                )
                user_profile.full_name = name # Use setter for encryption
                if payload.get("phone_number"):
                    user_profile.phone_number = payload.get("phone_number") # Use setter
                db.add(user_profile)

                # Create default wallets
                wallet_irt = Wallet(
                    id=str(uuid.uuid4()),
                    user_id=new_user.id,
                    currency=CurrencyType.IRT,
                    balance=Decimal("0.0"),
                    is_active=True,
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow()
                )
                db.add(wallet_irt)

                wallet_xau = Wallet(
                    id=str(uuid.uuid4()),
                    user_id=new_user.id,
                    currency=CurrencyType.XAU,
                    balance=Decimal("0.0"),
                    is_active=True,
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow()
                )
                db.add(wallet_xau)

                audit_log = AuditLog(
                    user_id=new_user.id,
                    action_type=AuditActionType.USER_CREATED,
                    details={
                        "method": "nextauth_login_new_user_creation", # More specific detail
                        "email": new_user.email,
                        "auth0_id": new_user.auth0_id
                    }
                )
                db.add(audit_log)
                # The commit for `begin_nested()` will be handled by the outer transaction manager
                # or by an explicit db.commit() if this is the top-level transaction for this part of the code.
                # For this refactor, we assume this nested block correctly groups operations.
            
            await db.refresh(new_user) # Refresh to get all fields, including those set by DB
            user = new_user # Assign new_user back to the 'user' variable used by subsequent code
        
        # Create user response data
        user_data = {
            "id": user.id,
            "auth0_id": user.auth0_id,
            "email": user.email,
            "full_name": user.full_name,
            "short_name": user.short_name,
            "is_active": user.is_active,
            "is_verified": user.is_verified,
            "two_factor_enabled": user.two_factor_enabled,
            "role": payload.get("role", "user")
        }
        
        return NextAuthResponse(
            success=True,
            user=user_data
        )
    
    except HTTPException as e:
        # Re-raise FastAPI HTTP exceptions
        raise e
    
    except Exception as e:
        logger.error(f"Error validating NextAuth token: {str(e)}")
        return NextAuthResponse(
            success=False,
            error=f"Invalid token: {str(e)}"
        )


@router.get("/session", response_model=NextAuthResponse)
async def validate_session(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db)
):
    """
    Validate the current session from either NextAuth or Auth0 tokens.
    This unified endpoint can work with both authentication methods.
    
    Args:
        credentials: HTTP Bearer token (from NextAuth or Auth0)
        db: Database session
        
    Returns:
        NextAuthResponse: Response with user data if successful
    """
    if not credentials:
        return NextAuthResponse(
            success=False,
            error="No authentication token provided"
        )
    
    try:
        # Try to decode as NextAuth token first
        try:
            payload = decode_jwt_token(credentials.credentials)
            # It's a NextAuth token
            is_nextauth = True
        except Exception:
            # Try Auth0 token
            try:
                payload = await validate_token(credentials.credentials)
                is_nextauth = False
            except Exception as e:
                logger.error(f"Token validation failed: {str(e)}")
                return NextAuthResponse(
                    success=False,
                    error="Invalid authentication token"
                )
        
        # Extract user ID (could be in sub or differently based on token type)
        if is_nextauth:
            user_id = payload.get("sub")
            auth0_id = user_id  # NextAuth uses Auth0 ID as subject
        else:
            auth0_id = payload.get("sub")  # Direct Auth0 token
        
        if not auth0_id:
            return NextAuthResponse(
                success=False,
                error="Invalid token: missing user identifier"
            )
        
        # Get user from database
        user_query = select(User).where(User.auth0_id == auth0_id)
        result = await db.execute(user_query)
        user = result.scalar_one_or_none()
        
        if not user:
            return NextAuthResponse(
                success=False,
                error="User not found"
            )
        
        # Create user response data
        user_data = {
            "id": user.id,
            "auth0_id": user.auth0_id,
            "email": user.email,
            "full_name": user.full_name,
            "short_name": user.short_name,
            "is_active": user.is_active,
            "is_verified": user.is_verified,
            "two_factor_enabled": user.two_factor_enabled,
            "role": payload.get("role", "user")
        }
        
        return NextAuthResponse(
            success=True,
            user=user_data
        )
    
    except Exception as e:
        logger.error(f"Session validation error: {str(e)}")
        return NextAuthResponse(
            success=False,
            error=f"Error validating session: {str(e)}"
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


@router.post("/register", response_model=UserWithTokenResponse)
async def register_user(
    request: RegisterRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """
    Register a new user with email or phone verification.
    
    This endpoint:
    1. Validates the registration data
    2. Creates a new user account
    3. Initializes their profile and wallet
    4. Returns the user data with auth token
    
    All database operations are performed in a single transaction
    to ensure data consistency.
    """
    try:
        # Validate verification method
        if request.verification_method not in ["email", "phone"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification method"
            )
        
        # Validate email or phone based on verification method
        if request.verification_method == "email" and not request.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is required for email verification"
            )
        
        if request.verification_method == "phone" and not request.phone:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Phone number is required for phone verification"
            )
        
        # Format phone number if needed
        phone = None
        if request.phone:
            phone = request.phone
            if phone.startswith('0') and not phone.startswith('+'):
                phone = f"+98{phone[1:]}"
            elif not phone.startswith('+'):
                phone = f"+98{phone}"
            
        # Check if user with this email or phone already exists
        async with db.begin():
            query = select(User)
            
            if request.verification_method == "email":
                query = query.where(User.email == request.email)
            else:
                query = query.where(User.phone == phone)
                
            existing_user = await db.execute(query)
            
            if existing_user.scalars().first():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"User with this {request.verification_method} already exists"
                )
            
            # Hash password
            # password_hash = get_password_hash(request.password) # User model does not have password_hash
            
            # Determine placeholder auth0_id
            placeholder_auth0_id = f"email|{request.email}" if request.email else f"phone|{phone}" if phone else f"user|{str(uuid.uuid4())}"
            if not request.email and not phone:
                 raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email or phone is required for registration.")

            user_email = request.email
            if not user_email and phone: # If only phone is provided, create a placeholder email
                user_email = f"{phone.replace('+', '')}@phone.placeholder.mellogold.app"
            elif not user_email and not phone: # Should be caught by prior validation
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot determine email for user.")

            # Create new user
            user = User(
                email=user_email,
                phone_number=phone, # Corrected from 'phone' to 'phone_number'
                full_name=request.full_name,
                short_name=request.full_name.split(" ")[0] if request.full_name else "",
                auth0_id=placeholder_auth0_id, # Added placeholder for non-nullable auth0_id
                # password_hash=password_hash, # Field does not exist on User model
                is_active=True,
                is_verified=False,  # Will be set to true after verification
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            
            # Add user to database
            db.add(user)
            await db.flush()  # Flush to get the user ID

            # Create UserProfile
            user_profile = UserProfile(
                id=str(uuid.uuid4()),
                user_id=user.id,
                country="IR" # Default country
            )
            user_profile.full_name = request.full_name # Use setter for encryption
            if phone:
                user_profile.phone_number = phone # Use setter for encryption
            db.add(user_profile)

            # Create default wallets (IRT and XAU)
            wallet_irt = Wallet(
                id=str(uuid.uuid4()),
                user_id=user.id,
                currency=CurrencyType.IRT,
                balance=Decimal("0.0"),
                is_active=True,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(wallet_irt)

            wallet_xau = Wallet(
                id=str(uuid.uuid4()),
                user_id=user.id,
                currency=CurrencyType.XAU,
                balance=Decimal("0.0"),
                is_active=True,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(wallet_xau)
            
            # Create initial ledger entry for account creation
            ledger_entry = LedgerEntry(
                user_id=user.id,
                transaction_id=str(uuid.uuid4()),
                type="ACCOUNT_CREATION",
                amount=Decimal("0"),
                balance_after=Decimal("0"),
                currency="IRT",
                description="Account initialization",
                created_at=datetime.utcnow()
            )
            
            # Add ledger entry to database
            db.add(ledger_entry)
            
            # Create verification token for OTP
            token = generate_verification_token()
            verification_type = "EMAIL" if request.verification_method == "email" else "PHONE"
            
            verification = UserVerification(
                user_id=user.id,
                token=token,
                type=verification_type,
                expires_at=datetime.utcnow() + timedelta(minutes=15),
                created_at=datetime.utcnow()
            )
            
            # Add verification to database
            db.add(verification)
        
        # Send verification code based on method
        if request.verification_method == "email":
            # Send verification email
            background_tasks.add_task(
                send_verification_email,
                email=request.email,
                token=token,
                user_name=user.full_name
            )
        else:
            # Send verification SMS
            background_tasks.add_task(
                send_verification_sms,
                phone=phone,
                token=token
            )
        
        # Generate access token
        access_token = create_access_token(
            data={"sub": str(user.id), "verified": False}
        )
        
        # Return user data with token
        return {
            "user": {
                "id": str(user.id),
                "email": user.email,
                "phone": user.phone,
                "full_name": user.full_name,
                "is_verified": user.is_verified
            },
            "access_token": access_token,
            "token_type": "bearer"
        }
    except HTTPException as e:
        # Re-raise HTTP exceptions
        raise e
    except Exception as e:
        logger.error(f"Registration error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error during registration"
        )


@router.post("/verify-otp", response_model=UserWithTokenResponse)
async def verify_otp(
    request: VerifyOtpRequest,
    background_tasks: BackgroundTasks, # Added
    db: AsyncSession = Depends(get_db)
):
    """
    Verify OTP code sent to user's email or phone.
    
    This endpoint:
    1. Validates the OTP code
    2. Marks the user as verified
    3. Returns the user data with a new auth token
    """
    try:
        # Validate verification method
        if request.verification_method not in ["email", "phone"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification method"
            )
        
        # Validate email or phone based on verification method
        if request.verification_method == "email" and not request.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is required for email verification"
            )
        
        if request.verification_method == "phone" and not request.phone:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Phone number is required for phone verification"
            )
        
        # Format phone number if needed
        phone = None
        if request.phone:
            phone = request.phone
            if phone.startswith('0') and not phone.startswith('+'):
                phone = f"+98{phone[1:]}"
            elif not phone.startswith('+'):
                phone = f"+98{phone}"
            
        # Find user by email or phone
        async with db.begin():
            query = select(User)
            
            if request.verification_method == "email":
                query = query.where(User.email == request.email)
            else:
                query = query.where(User.phone == phone)
                
            user_result = await db.execute(query)
            user = user_result.scalars().first()
            
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User not found"
                )
                
            # Find verification record
            verification_type = "EMAIL" if request.verification_method == "email" else "PHONE"
            verification_result = await db.execute(
                select(UserVerification)
                .where(UserVerification.user_id == user.id)
                .where(UserVerification.type == verification_type)
                .where(UserVerification.expires_at > datetime.utcnow())
                .order_by(UserVerification.created_at.desc())
            )
            verification = verification_result.scalars().first()
            
            if not verification:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="No valid verification request found"
                )
                
            # Verify OTP
            if verification.token != request.code:
                # Log failed attempt
                await create_audit_log(
                    db=db,
                    user_id=user.id,
                    action=AuditActionType.VERIFICATION_FAILED,
                    resource_type="user",
                    resource_id=str(user.id),
                    details={
                        "verification_method": request.verification_method,
                        "ip_address": None  # Would normally come from request
                    }
                )
                
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid verification code"
                )
                
            # Mark verification as used
            verification.used = True
            verification.used_at = datetime.utcnow()
            
            # Mark user as verified
            user.is_verified = True
            user.updated_at = datetime.utcnow()
            
            # Log successful verification
            await create_audit_log(
                db=db,
                user_id=user.id,
                action=AuditActionType.VERIFICATION_SUCCESS,
                resource_type="user",
                resource_id=str(user.id),
                details={
                    "verification_method": request.verification_method,
                    "ip_address": None  # Would normally come from request
                }
            )
            # End of 'async with db.begin()' block, commit is implicit here if no exceptions

        # Send welcome notification after successful verification and transaction commit
        # Assuming user.id can be cast/used as an int for notifications, which is a potential issue if it's a UUID.
        # For consistency with kyc.py, we try int(str(user.id)) if user.id is not directly int.
        # If user.id is already int, int(user.id) is fine. If it's UUID, int(str(UUID)) will fail.
        # This relies on User.id being a numeric string or an actual int.
        try:
            user_id_for_notification = int(str(user.id)) # Attempt to get an int ID
        except ValueError:
            logger.error(f"Cannot convert user.id '{user.id}' to int for notification. Skipping welcome notification.")
            # Optionally, raise an error or handle differently if this is critical
        else:
            background_tasks.add_task(
                _save_notification_to_db,
                db=db,
                user_id=user_id_for_notification,
                title="Welcome to MelliGold!",
                message=f"Hello {user.full_name}, your account has been successfully verified. Welcome aboard!",
                notification_type=NotificationType.SYSTEM,
                priority=NotificationPriority.MEDIUM,
                reference_id=str(user.id), # Use original user.id (string/UUID) for reference
                reference_type="user_verification"
            )
            
        # Generate access token with verified status
        access_token = create_access_token(
            data={"sub": str(user.id), "verified": True}
        )
        
        # Return user data with token
        return {
            "user": {
                "id": str(user.id),
                "email": user.email,
                "phone": user.phone,
                "full_name": user.full_name,
                "is_verified": user.is_verified
            },
            "access_token": access_token,
            "token_type": "bearer"
        }
    except HTTPException as e:
        # Re-raise HTTP exceptions
        raise e
    except Exception as e:
        logger.error(f"OTP verification error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error during OTP verification"
        )


@router.post("/resend-verification", response_model=Dict[str, Any])
async def resend_verification(
    request: ResendVerificationRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """
    Resend verification code to user's email or phone.
    
    This endpoint:
    1. Validates the request
    2. Finds the user by email or phone
    3. Generates a new verification token
    4. Sends the token via email or SMS
    5. Returns success status
    """
    try:
        # Validate verification method
        if request.verification_method not in ["email", "phone"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification method"
            )
        
        # Validate email or phone based on verification method
        if request.verification_method == "email" and not request.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is required for email verification"
            )
        
        if request.verification_method == "phone" and not request.phone:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Phone number is required for phone verification"
            )
        
        # Format phone number if needed
        phone = None
        if request.phone:
            phone = request.phone
            if phone.startswith('0') and not phone.startswith('+'):
                phone = f"+98{phone[1:]}"
            elif not phone.startswith('+'):
                phone = f"+98{phone}"
        
        # Find user by email or phone
        async with db.begin():
            query = select(User)
            
            if request.verification_method == "email":
                query = query.where(User.email == request.email)
            else:
                query = query.where(User.phone == phone)
                
            result = await db.execute(query)
            user = result.scalars().first()
            
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User not found"
                )
            
            # Check rate limiting for verification attempts (max 5 per hour)
            rate_key = f"verification_rate:{user.id}"
            redis_client = await get_redis_client()
            rate_count = await redis_client.get(rate_key)
            
            if rate_count and int(rate_count) >= 5:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Rate limit exceeded. Try again later."
                )
            
            # Increment rate limit counter
            await redis_client.incr(rate_key)
            if not await redis_client.ttl(rate_key):
                # Set expiry if not already set
                await redis_client.expire(rate_key, 3600)  # 1 hour
            
            # Create verification token
            token = generate_verification_token()
            verification_type = "EMAIL" if request.verification_method == "email" else "PHONE"
            
            # Save verification token
            verification = UserVerification(
                user_id=user.id,
                token=token,
                type=verification_type,
                expires_at=datetime.utcnow() + timedelta(minutes=15),
                created_at=datetime.utcnow()
            )
            
            db.add(verification)
            await db.flush()
        
        # Send verification code based on method
        if request.verification_method == "email":
            # Send verification email
            background_tasks.add_task(
                send_verification_email,
                email=request.email,
                token=token,
                user_name=user.full_name
            )
        else:
            # Send verification SMS
            background_tasks.add_task(
                send_verification_sms,
                phone=phone,
                token=token
            )
        
        # Create audit log
        await create_audit_log(
            db=db,
            user_id=user.id,
            action=AuditActionType.VERIFICATION_RESENT,
            resource_type="user",
            resource_id=str(user.id),
            details={
                "verification_method": request.verification_method,
                "ip_address": None  # Would normally come from request
            }
        )
        
        return {
            "success": True,
            "message": f"Verification code sent via {request.verification_method}"
        }
    
    except HTTPException as e:
        # Re-raise HTTP exceptions
        raise e
    except Exception as e:
        logger.error(f"Error resending verification: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error resending verification code"
        )


@router.get("/verification-status", response_model=Dict[str, Any])
async def get_verification_status(
    current_user: User = Depends(get_current_user)
):
    """
    Get the verification status of the current user.
    
    This endpoint returns the user's verification status for both
    email and phone, along with their contact information.
    """
    try:
        return {
            "is_verified": current_user.is_verified,
            "email": current_user.email,
            "phone": current_user.phone_number, # Corrected from current_user.phone
            "full_name": current_user.full_name
        }
    except Exception as e:
        logger.error(f"Error getting verification status: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error retrieving verification status"
        )


# Pydantic Models for Phone OTP Registration
class PhoneSendOtpRequest(BaseModel):
    full_name: str = Field(..., description="User's full name")
    phone_number: str = Field(..., description="User's phone number, e.g., +989123456789")

class PhoneVerifyOtpRequest(BaseModel):
    phone_number: str = Field(..., description="User's phone number")
    otp: str = Field(..., min_length=6, max_length=6, description="6-digit OTP code")
    full_name: str # Keep full_name here as it's needed for user creation if not passed before

class UserResponseSchema(BaseModel):
    id: int
    phone_number: Optional[str] = None
    full_name: Optional[str] = None
    email: Optional[str] = None
    is_active: bool
    is_verified: bool
    kyc_level: int

class PhoneRegistrationSuccessResponse(BaseModel):
    user: UserResponseSchema
    access_token: str
    token_type: str = "bearer"

class MessageResponse(BaseModel):
    message: str

# OTP Helper function
def generate_otp(length: int = 6) -> str:
    """Generates a random OTP of specified length."""
    return "".join([str(random.randint(0, 9)) for _ in range(length)])

@router.post("/phone/send-otp", response_model=MessageResponse, status_code=status.HTTP_200_OK)
async def phone_send_otp(
    request: PhoneSendOtpRequest,
    db: AsyncSession = Depends(get_db),
    redis_client: AsyncRedis = Depends(get_redis_client)
):
    """
    Send an OTP to the user's phone number for registration.
    """
    # Basic phone number validation (e.g., starts with +, length)
    # This should be more robust in a production environment
    if not request.phone_number.startswith("+") or len(request.phone_number) < 11: # Example: +989123456789
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid phone number format. Expected format like +989123456789."
        )

    # Check if user already exists with this phone number
    user_query = select(User).where(User.phone_number == request.phone_number)
    existing_user_result = await db.execute(user_query)
    existing_user = existing_user_result.scalar_one_or_none()

    if existing_user:
        # If user exists and is verified, perhaps they should login.
        # If not verified, maybe resend OTP is okay, but for registration, this is a conflict.
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Phone number already registered. Please login or use a different number."
        )

    otp_code = generate_otp()
    otp_key = f"otp:register:{request.phone_number}"

    try:
        await redis_client.setex(otp_key, timedelta(minutes=10).total_seconds(), otp_code)
    except Exception as e:
        logger.error(f"Redis error while setting OTP for {request.phone_number}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to store OTP. Please try again."
        )

    # In a real application, you would integrate with an SMS gateway here
    logger.info(f"Mock SMS: Sending OTP {otp_code} to {request.phone_number} for user {request.full_name}")

    return MessageResponse(message="OTP sent successfully to your phone number.")


@router.post("/phone/verify-otp", response_model=PhoneRegistrationSuccessResponse, status_code=status.HTTP_201_CREATED)
async def phone_verify_otp(
    request: PhoneVerifyOtpRequest,
    db: AsyncSession = Depends(get_db),
    redis_client: AsyncRedis = Depends(get_redis_client)
):
    """
    Verify OTP and create a new user if OTP is valid.
    """
    otp_key = f"otp:register:{request.phone_number}"
    stored_otp_data = await redis_client.get(otp_key)

    if not stored_otp_data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP expired or not found. Please request a new one.")

    if stored_otp_data != request.otp:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OTP code.")

    # OTP is valid, delete it from Redis
    await redis_client.delete(otp_key)

    # Check again if user exists, in case of race condition
    user_query = select(User).where(User.phone_number == request.phone_number)
    existing_user_result = await db.execute(user_query)
    if existing_user_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Phone number already registered. Please login."
        )

    # Create user, profile, and wallets within a transaction
    async with db.begin():
        try:
            # User model requires email and auth0_id as non-nullable
            # Create placeholder values for phone-only registration
            placeholder_email = f"{request.phone_number.replace('+', '')}@phone.mellogold.app"
            # Ensure auth0_id is unique if there's a unique constraint.
            # Using phone number ensures this if phone_number itself is unique for users.
            placeholder_auth0_id = f"phone|{request.phone_number}"

            new_user = User(
                # id is auto-incrementing
                email=placeholder_email,
                phone_number=request.phone_number,
                full_name=request.full_name,
                short_name=request.full_name.split(" ")[0] if request.full_name else "",
                auth0_id=placeholder_auth0_id, # Placeholder for phone-only registration
                is_active=True,
                is_verified=True, # Verified via OTP
                kyc_level=0, # Default KYC level
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(new_user)
            await db.flush() # To get new_user.id

            user_profile = UserProfile(
                id=str(uuid.uuid4()), # UserProfile ID is string UUID
                user_id=new_user.id,
                # Set PII fields using setters for encryption
                # phone_number=request.phone_number, # This will call the setter
                # full_name=request.full_name,     # This will call the setter
                country="IR", # Default or detect later
                is_kyc_verified=False,
                kyc_level=0
            )
            # Manually assign to encrypted fields if direct assignment to hybrid properties in constructor is tricky
            user_profile.phone_number = request.phone_number
            user_profile.full_name = request.full_name
            db.add(user_profile)

            wallet_irt = Wallet(
                id=str(uuid.uuid4()),
                user_id=new_user.id,
                currency=CurrencyType.IRT,
                balance=Decimal("0.0"),
                is_active=True,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(wallet_irt)

            wallet_xau = Wallet(
                id=str(uuid.uuid4()),
                user_id=new_user.id,
                currency=CurrencyType.XAU,
                balance=Decimal("0.0"),
                is_active=True,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(wallet_xau)

            # Commit is handled by `async with db.begin():`
        except Exception as e:
            await db.rollback() # Explicit rollback on error inside transaction block
            logger.error(f"Database error during user registration for {request.phone_number}: {str(e)}")
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Could not create user account.")

    await db.refresh(new_user)
    # UserProfile and Wallets don't need refresh for the response data typically, unless populated by DB defaults not set in code.

    # Generate access token
    # Using User.id (int) for "sub" claim. Ensure create_access_token handles int or convert to str.
    # The existing create_access_token in services.auth takes `data: dict`.
    token_data = {
        "sub": str(new_user.id), # Subject claim, usually user ID
        "user_id": new_user.id, # Custom claim for user ID
        "phone": new_user.phone_number,
        "name": new_user.full_name,
        "verified": new_user.is_verified,
        "kyc_level": new_user.kyc_level
    }

    # ACCESS_TOKEN_EXPIRE_MINUTES is expected to be in settings
    # The create_access_token function in services.auth likely uses settings.JWT_EXPIRATION_DELTA
    # or similar, so explicit expires_delta might not be needed if default is fine.
    # For consistency with subtask, passing it.
    expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(data=token_data, expires_delta=expires_delta)

    user_response = UserResponseSchema(
        id=new_user.id,
        phone_number=new_user.phone_number,
        full_name=new_user.full_name,
        email=new_user.email, # Will be the placeholder email
        is_active=new_user.is_active,
        is_verified=new_user.is_verified,
        kyc_level=new_user.kyc_level
    )

    return PhoneRegistrationSuccessResponse(
        user=user_response,
        access_token=access_token
    )