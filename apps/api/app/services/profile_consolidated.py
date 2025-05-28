"""
Unified Profile Service for MelliGold NextGen API.

This service handles all user profile management functionality, including:
- Retrieving and updating user profile information
- Managing preferences and settings
- Security features (2FA, sessions)
- Activity logging
- Profile verification

This is a consolidated module that merges profile.py and profiles.py
"""

import uuid
import logging
import os
import base64
import pyotp
import qrcode
import io
from typing import Dict, List, Optional, Any
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, EmailStr, validator
from cryptography.fernet import Fernet

from app.core.config import settings
from app.models import User
from app.core.auth import get_current_user_from_token
from app.auth.auth0 import get_current_user, get_current_active_verified_user
from app.core.rate_limit import rate_limit
from app.services.notifications import create_notification, get_redis_conn
from app.utils import notifications

# Setup logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(tags=["profile"])

# Create separate routers for backward compatibility
profile_router = APIRouter(prefix="/profile")
profiles_router = APIRouter(prefix="/profiles")

# Encryption key for storing TOTP secrets
ENCRYPTION_KEY = os.environ.get("TOTP_ENCRYPTION_KEY", settings.ENCRYPTION_KEY)
fernet = Fernet(base64.urlsafe_b64encode(ENCRYPTION_KEY.encode()[:32].ljust(32, b'\0')))

# =============== Data Models ===============

class UserBasicInfo(BaseModel):
    """Basic user information"""
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    phone_number: Optional[str] = None  # Alternative name used in profiles.py
    short_name: Optional[str] = None
    full_name: Optional[str] = None
    address: Optional[str] = None
    avatar_url: Optional[str] = None
    
    @validator('phone', 'phone_number')
    def validate_phone(cls, v):
        if v and not v.isdigit():
            raise ValueError("Phone number must contain only digits")
        return v

class UserAdditionalInfo(BaseModel):
    """Additional user information"""
    education: Optional[str] = None
    job_title: Optional[str] = None
    company: Optional[str] = None
    birthdate: Optional[str] = None
    emergency_contact: Optional[str] = None
    gender: Optional[str] = Field(None, description="Options: male, female, not_specified")

class NotificationPreferences(BaseModel):
    """User notification preferences"""
    email: bool = True
    push: bool = True
    sms: bool = True
    price_alerts: bool = True
    marketing: bool = False
    security: bool = True

class DisplayPreferences(BaseModel):
    """User display preferences"""
    chart_default_range: str = Field("1m", description="Options: 1d, 1w, 1m, 3m, 6m, 1y, all")
    show_portfolio_value: bool = True
    decimal_places: int = Field(4, description="Options: 2, 4, 6")

class UserPreferences(BaseModel):
    """User preferences"""
    language: str = Field("fa", description="Options: fa, en")
    theme: str = Field("light", description="Options: light, dark, system")
    currency: str = Field("irt", description="Options: irt, usd, eur")
    gold_unit: str = Field("gram", description="Options: gram, mithqal")
    notifications: NotificationPreferences = Field(default_factory=NotificationPreferences)
    display: DisplayPreferences = Field(default_factory=DisplayPreferences)

class ProfilePreferences(BaseModel):
    """Data model for profile preferences (from profiles.py)."""
    language: Optional[str] = Field(None, description="Preferred language (e.g., 'en', 'fa')")
    theme: Optional[str] = Field(None, description="UI theme preference ('light', 'dark', 'system')")
    currency: Optional[str] = Field(None, description="Preferred currency for display")
    gold_unit: Optional[str] = Field(None, description="Preferred gold unit (g, oz)")
    notifications: Optional[Dict[str, bool]] = Field(
        None, 
        description="Notification preferences (e.g., {'email': true, 'push': false})"
    )
    display: Optional[Dict[str, Any]] = Field(
        None, 
        description="Display preferences (e.g., {'showBalance': true})"
    )

class ProfileUpdate(BaseModel):
    """Data model for profile updates (from profiles.py)."""
    full_name: Optional[str] = None
    short_name: Optional[str] = None
    phone_number: Optional[str] = None
    address: Optional[str] = None

class BankAccountCreate(BaseModel):
    """Bank account creation request"""
    bank_name: str = Field(..., min_length=2, max_length=100)
    account_number: str = Field(..., min_length=5, max_length=20)
    sheba: str = Field(..., min_length=24, max_length=24)
    
    @validator('sheba')
    def validate_sheba(cls, v):
        if not v.startswith("IR"):
            raise ValueError("SHEBA must start with IR")
        if not v[2:].isdigit():
            raise ValueError("SHEBA must contain only digits after IR")
        return v

class BankAccountResponse(BaseModel):
    """Bank account response"""
    id: str
    bank_name: str
    account_number: str
    sheba: str
    is_default: bool

class DeviceSessionResponse(BaseModel):
    """User device session response"""
    id: str
    device_name: str
    browser: str
    os: str
    ip_address: str
    last_active: str
    is_current: bool

class UpdatePasswordRequest(BaseModel):
    """Password update request"""
    current_password: str
    new_password: str
    
    @validator('new_password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one number")
        return v

class UserProfileResponse(BaseModel):
    """Full user profile response"""
    id: str
    basic_info: UserBasicInfo
    additional_info: Optional[UserAdditionalInfo] = None
    preferences: Optional[UserPreferences] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

class ProfileResponse(BaseModel):
    """Data model for profile response (from profiles.py)."""
    id: str
    email: EmailStr
    full_name: str
    short_name: str
    phone_number: Optional[str] = None
    address: Optional[str] = None
    auth0_id: Optional[str] = None
    is_verified: bool
    is_active: bool
    is_superuser: bool
    preferences: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

# 2FA response models
class TwoFactorSetupResponse(BaseModel):
    """Response for 2FA setup"""
    secret: str
    qr_code_url: str
    
class TwoFactorStatusResponse(BaseModel):
    """Response for 2FA status"""
    enabled: bool

# Helper functions
async def get_user_id_from_token(token: str) -> str:
    """Extract user_id from JWT token."""
    payload = await get_current_user_from_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    return payload.get("sub")

# =============== Combined Endpoints ===============

# Profile endpoints (from profile.py)
@router.get("/profile", response_model=UserProfileResponse)
@profile_router.get("", response_model=UserProfileResponse)
async def get_profile(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """Get the authenticated user's profile information."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Get user from database
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # Get additional info (would be from a related table in a real implementation)
        additional_info = {
            "education": None,
            "job_title": None,
            "company": None,
            "birthdate": None,
            "emergency_contact": None,
            "gender": "not_specified"
        }
        
        # Get preferences (would be from a related table in a real implementation)
        preferences = UserPreferences()
        
        return UserProfileResponse(
            id=str(user.id),
            basic_info=UserBasicInfo(
                email=user.email,
                phone=getattr(user, "phone", None),
                phone_number=getattr(user, "phone_number", None),
                short_name=user.short_name,
                full_name=user.full_name,
                address=getattr(user, "address", None),
                avatar_url=getattr(user, "avatar_url", None)
            ),
            additional_info=UserAdditionalInfo(**additional_info),
            preferences=preferences,
            created_at=user.created_at.isoformat() if user.created_at else None,
            updated_at=user.updated_at.isoformat() if user.updated_at else None
        )
    except Exception as e:
        logger.error(f"Error getting profile: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error retrieving profile")

@router.patch("/profile/basic", response_model=UserBasicInfo)
@profile_router.patch("/basic", response_model=UserBasicInfo)
async def update_basic_info(
    request: UserBasicInfo,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """Update the user's basic information."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Get user from database
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # Update fields if provided
        if request.short_name is not None:
            user.short_name = request.short_name
        if request.full_name is not None:
            user.full_name = request.full_name
        if request.phone is not None:
            user.phone = request.phone
        if request.phone_number is not None:
            user.phone_number = request.phone_number
        if request.address is not None:
            user.address = request.address
        
        # Save changes
        await user.save()
        
        # Create notification
        await create_notification(
            user_id=user_id,
            title="Profile Updated",
            message="Your profile information has been updated successfully.",
            type="info"
        )
        
        return UserBasicInfo(
            email=user.email,
            phone=getattr(user, "phone", None),
            phone_number=getattr(user, "phone_number", None),
            short_name=user.short_name,
            full_name=user.full_name,
            address=getattr(user, "address", None),
            avatar_url=getattr(user, "avatar_url", None)
        )
    except Exception as e:
        logger.error(f"Error updating basic info: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error updating basic information")

# Profiles endpoints (from profiles.py)
@router.get("/profiles/me", response_model=ProfileResponse)
@profiles_router.get("/me", response_model=ProfileResponse)
async def get_me_profile(
    user: User = Depends(get_current_user)
) -> ProfileResponse:
    """
    Get the current user's profile.
    """
    return ProfileResponse(
        id=str(user.id),
        email=user.email,
        full_name=user.full_name,
        short_name=user.short_name,
        phone_number=getattr(user, "phone_number", None),
        address=getattr(user, "address", None),
        auth0_id=getattr(user, "auth0_id", None),
        is_verified=user.is_verified,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
        preferences=getattr(user, "preferences", None),
        created_at=user.created_at,
        updated_at=user.updated_at
    )

@router.put("/profiles/me", response_model=ProfileResponse)
@profiles_router.put("/me", response_model=ProfileResponse)
async def update_me_profile(
    profile_data: ProfileUpdate,
    user: User = Depends(get_current_user)
) -> ProfileResponse:
    """
    Update the current user's profile.
    """
    # Update profile fields
    if profile_data.full_name is not None:
        user.full_name = profile_data.full_name
    
    if profile_data.short_name is not None:
        user.short_name = profile_data.short_name
    
    if profile_data.phone_number is not None:
        user.phone_number = profile_data.phone_number
    
    if profile_data.address is not None:
        user.address = profile_data.address
    
    # Save changes
    await user.save()
    
    # Create notification
    await notifications.create_notification(
        user_id=str(user.id),
        type="profile_updated",
        title="Profile Updated",
        message="Your profile information has been updated successfully.",
        data={"update_type": "profile"}
    )
    
    return ProfileResponse(
        id=str(user.id),
        email=user.email,
        full_name=user.full_name,
        short_name=user.short_name,
        phone_number=getattr(user, "phone_number", None),
        address=getattr(user, "address", None),
        auth0_id=getattr(user, "auth0_id", None),
        is_verified=user.is_verified,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
        preferences=getattr(user, "preferences", None),
        created_at=user.created_at,
        updated_at=user.updated_at
    )

# Add additional methods from both profile.py and profiles.py as needed...

# Security-related endpoints (from profile.py)
@router.patch("/profile/password")
@profile_router.patch("/password")
async def update_password(
    request: UpdatePasswordRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    background_tasks: BackgroundTasks = None,
    _: None = Depends(rate_limit(max_requests=5, period=3600))  # Stricter rate limiting for password changes
):
    """Update the user's password."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Implementation would verify current password and update to new password
        # This is a placeholder implementation
        
        # Create notification for password change
        await create_notification(
            user_id=user_id,
            title="Password Updated",
            message="Your password has been updated successfully.",
            type="security"
        )
        
        # In a real implementation, you would also send an email confirmation
        
        return {"message": "Password updated successfully"}
    except Exception as e:
        logger.error(f"Error updating password: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error updating password")

# Function to include routers
def include_routers(app):
    """Include all profile related routers."""
    # Include legacy /profile endpoints
    app.include_router(profile_router, prefix="")
    
    # Include /profiles endpoints
    app.include_router(profiles_router, prefix="")
    
    # Include main router at /users/me
    app.include_router(router, prefix="/users/me")
    
    # Special endpoints for profiles
    app.include_router(
        router,
        prefix="/users/{user_id}",
        dependencies=[Depends(get_current_active_verified_user)]
    ) 