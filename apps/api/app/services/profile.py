"""
Profile service for managing user account settings.

This service provides endpoints for retrieving and updating user profile information,
security settings, and preferences.
"""

import uuid
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, EmailStr, validator
from tortoise.exceptions import DoesNotExist

from app.core.config import settings
from app.models import User
from app.core.auth import get_current_user_from_token
from app.core.rate_limit import rate_limit
from app.services.notifications import create_notification, get_redis_conn

# Setup logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(prefix="/profile", tags=["profile"])

# Profile schemas
class UserBasicInfo(BaseModel):
    """Basic user information"""
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    short_name: Optional[str] = None
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    
    @validator('phone')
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

# Get authenticated user ID from token
async def get_user_id_from_token(token: str) -> str:
    """Extract user_id from JWT token."""
    payload = await get_current_user_from_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    return payload.get("sub")

# Endpoints
@router.get("", response_model=UserProfileResponse)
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
                short_name=user.short_name,
                full_name=user.full_name,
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

@router.patch("/basic", response_model=UserBasicInfo)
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
        
        # For fields not in the base User model, we'd need additional logic
        # This would depend on how we extend the user model or relate to other tables
        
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
            short_name=user.short_name,
            full_name=user.full_name,
            avatar_url=getattr(user, "avatar_url", None)
        )
    except Exception as e:
        logger.error(f"Error updating basic info: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error updating profile")

@router.patch("/additional", response_model=UserAdditionalInfo)
async def update_additional_info(
    request: UserAdditionalInfo,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """Update the user's additional information."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Validate user exists
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # In a real implementation, we would store this in a related table
        # For example, user_additional_info
        
        # For the demo, we'll just return the request data
        return request
    except Exception as e:
        logger.error(f"Error updating additional info: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error updating additional information")

@router.patch("/preferences", response_model=UserPreferences)
async def update_preferences(
    request: UserPreferences,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """Update the user's preferences."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Validate user exists
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # In a real implementation, we would store this in a related table
        # For example, user_preferences
        
        # For the demo, we'll just return the request data
        return request
    except Exception as e:
        logger.error(f"Error updating preferences: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error updating preferences")

@router.patch("/password")
async def update_password(
    request: UpdatePasswordRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    background_tasks: BackgroundTasks = None,
    _: None = Depends(rate_limit(max_requests=5, period=3600))  # Stricter rate limiting for password changes
):
    """Update the user's password."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Validate user exists
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # In a real implementation, we would verify the current password
        # and update with the new password using proper password hashing
        
        # For demonstration, we'll just simulate a successful update
        
        # Send notification (in background to avoid blocking)
        if background_tasks:
            background_tasks.add_task(
                create_notification,
                user_id=user_id,
                title="Password Updated",
                message="Your password has been updated successfully. If you did not make this change, please contact support immediately.",
                type="security"
            )
        
        return {"message": "Password updated successfully"}
    except Exception as e:
        logger.error(f"Error updating password: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error updating password")

@router.get("/sessions", response_model=List[DeviceSessionResponse])
async def get_sessions(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """Get the user's active sessions."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Validate user exists
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # In a real implementation, we would fetch active sessions from a database
        # For demonstration, return mock data
        
        return [
            DeviceSessionResponse(
                id="current-session",
                device_name="My Computer",
                browser="Chrome 118",
                os="Windows 11",
                ip_address="192.168.1.xxx",
                last_active=datetime.now().isoformat(),
                is_current=True
            ),
            DeviceSessionResponse(
                id="session-1",
                device_name="iPhone 13",
                browser="Safari Mobile",
                os="iOS 17",
                ip_address="172.16.254.xxx",
                last_active=(datetime.now().isoformat()),
                is_current=False
            )
        ]
    except Exception as e:
        logger.error(f"Error getting sessions: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error retrieving sessions")

@router.delete("/sessions/{session_id}")
async def revoke_session(
    session_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """Revoke a specific session."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Validate user exists
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # In a real implementation, we would invalidate the session token
        # For demonstration, just return a success message
        
        return {"message": "Session revoked successfully"}
    except Exception as e:
        logger.error(f"Error revoking session: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error revoking session")

@router.delete("/sessions")
async def revoke_all_sessions(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=5, period=300))
):
    """Revoke all sessions except the current one."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Validate user exists
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # In a real implementation, we would invalidate all session tokens except the current one
        # For demonstration, just return a success message
        
        return {"message": "All other sessions revoked successfully"}
    except Exception as e:
        logger.error(f"Error revoking all sessions: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error revoking sessions")

@router.patch("/2fa/enable")
async def enable_two_factor(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=5, period=300))
):
    """Enable two-factor authentication."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Validate user exists
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # In a real implementation, we would generate a TOTP secret, create a QR code, etc.
        # For demonstration, just return mock data
        
        return {
            "secret": "ABCDEFGHIJKLMNOP",
            "qr_code_url": "https://api.qrserver.com/v1/create-qr-code/?data=otpauth://totp/MelliGold:user@example.com?secret=ABCDEFGHIJKLMNOP&issuer=MelliGold&algorithm=SHA1&digits=6&period=30"
        }
    except Exception as e:
        logger.error(f"Error enabling 2FA: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error enabling two-factor authentication")

@router.post("/2fa/verify")
async def verify_two_factor(
    code: str = Query(..., min_length=6, max_length=6),
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=5, period=300))
):
    """Verify two-factor authentication code during setup."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Validate user exists
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # In a real implementation, we would validate the TOTP code
        # For demonstration, we'll accept any 6-digit code
        
        if not code.isdigit() or len(code) != 6:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid code format")
        
        # Create notification
        await create_notification(
            user_id=user_id,
            title="Two-Factor Authentication Enabled",
            message="Your account is now protected with two-factor authentication.",
            type="security"
        )
        
        return {"message": "Two-factor authentication enabled successfully"}
    except Exception as e:
        logger.error(f"Error verifying 2FA code: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error verifying two-factor authentication")

@router.delete("/2fa")
async def disable_two_factor(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=5, period=300))
):
    """Disable two-factor authentication."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Validate user exists
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # In a real implementation, we would disable 2FA in the database
        # For demonstration, just return a success message
        
        # Create notification
        await create_notification(
            user_id=user_id,
            title="Two-Factor Authentication Disabled",
            message="Two-factor authentication has been disabled for your account.",
            type="security"
        )
        
        return {"message": "Two-factor authentication disabled successfully"}
    except Exception as e:
        logger.error(f"Error disabling 2FA: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error disabling two-factor authentication") 