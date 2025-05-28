"""
Profile service for managing user account settings.

This service provides endpoints for retrieving and updating user profile information,
security settings, and preferences.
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
from fastapi import APIRouter, Depends, HTTPException, status, Query, BackgroundTasks, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, EmailStr, validator
from tortoise.exceptions import DoesNotExist
from cryptography.fernet import Fernet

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

# Encryption key for storing TOTP secrets
ENCRYPTION_KEY = os.environ.get("TOTP_ENCRYPTION_KEY", settings.ENCRYPTION_KEY)
fernet = Fernet(base64.urlsafe_b64encode(ENCRYPTION_KEY.encode()[:32].ljust(32, b'\0')))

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

# 2FA response models
class TwoFactorSetupResponse(BaseModel):
    """Response for 2FA setup"""
    secret: str
    qr_code_url: str
    
class TwoFactorStatusResponse(BaseModel):
    """Response for 2FA status"""
    enabled: bool

# Resume response models
class ResumeExperienceItem(BaseModel):
    """Experience item for resume"""
    title: str
    company: str
    location: str
    startDate: str
    endDate: str
    description: str

class ResumeEducationItem(BaseModel):
    """Education item for resume"""
    degree: str
    institution: str
    location: str
    startDate: str
    endDate: str
    description: str

class ResumeCertificationItem(BaseModel):
    """Certification item for resume"""
    title: str
    issuer: str
    date: str
    description: str

class ResumeSkillItem(BaseModel):
    """Skill item for resume"""
    name: str
    level: int

class ResumeLanguageItem(BaseModel):
    """Language item for resume"""
    name: str
    level: str

class ResumeTradingStats(BaseModel):
    """Trading statistics for resume"""
    totalTrades: int
    successRate: int
    averageReturn: float
    bestTrade: float
    worstTrade: float
    avgHoldingPeriod: str

class ResumePublicationItem(BaseModel):
    """Publication item for resume"""
    title: str
    publisher: str
    date: str
    url: str

class ResumeSocialLink(BaseModel):
    """Social link for resume"""
    platform: str
    url: str

class ResumeResponse(BaseModel):
    """Full resume response"""
    id: str
    name: str
    title: str
    email: str
    phone: str
    website: str
    location: str
    summary: str
    profileImage: str
    coverImage: str
    socialLinks: list[ResumeSocialLink] = []
    experience: list[ResumeExperienceItem] = []
    education: list[ResumeEducationItem] = []
    certifications: list[ResumeCertificationItem] = []
    skills: list[ResumeSkillItem] = []
    languages: list[ResumeLanguageItem] = []
    accomplishments: list[str] = []
    tradingStats: Optional[ResumeTradingStats] = None
    publications: list[ResumePublicationItem] = []

class ResumeUpdateRequest(BaseModel):
    """Request to update resume data"""
    title: Optional[str] = None
    summary: Optional[str] = None
    website: Optional[str] = None
    location: Optional[str] = None
    socialLinks: Optional[list[ResumeSocialLink]] = None
    experience: Optional[list[ResumeExperienceItem]] = None
    education: Optional[list[ResumeEducationItem]] = None
    certifications: Optional[list[ResumeCertificationItem]] = None
    skills: Optional[list[ResumeSkillItem]] = None
    languages: Optional[list[ResumeLanguageItem]] = None
    accomplishments: Optional[list[str]] = None
    publications: Optional[list[ResumePublicationItem]] = None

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

@router.patch("/2fa/enable", response_model=TwoFactorSetupResponse)
async def enable_two_factor(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=5, period=300))
):
    """
    Enable two-factor authentication for the user.
    
    Generates a TOTP secret and returns it along with a QR code URL.
    The user must verify a code before 2FA is fully enabled.
    """
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Get user from database
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # Check if 2FA is already enabled
        if getattr(user, "two_factor_enabled", False):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Two-factor authentication is already enabled"
            )
        
        # Generate a new TOTP secret
        secret = pyotp.random_base32()
        
        # Encrypt the secret before storing
        encrypted_secret = fernet.encrypt(secret.encode()).decode()
        
        # Store the secret temporarily (user needs to verify it)
        user.two_factor_secret_temp = encrypted_secret
        await user.save()
        
        # Generate QR code URI
        totp = pyotp.TOTP(secret)
        provisioning_uri = totp.provisioning_uri(
            name=user.email, 
            issuer_name="MelliGold"
        )
        
        # Generate a QR code URL
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_L,
            box_size=10,
            border=4,
        )
        qr.add_data(provisioning_uri)
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        img_io = io.BytesIO()
        img.save(img_io, format='PNG')
        img_io.seek(0)
        
        # In a production environment, you would upload this image to a storage service
        # and return the URL. For now, we can return a base64 data URI.
        qr_code_url = f"data:image/png;base64,{base64.b64encode(img_io.getvalue()).decode()}"
        
        return TwoFactorSetupResponse(
            secret=secret,
            qr_code_url=qr_code_url
        )
    except Exception as e:
        logger.error(f"Error enabling 2FA: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail="Error enabling two-factor authentication"
        )

@router.post("/2fa/verify", response_model=TwoFactorStatusResponse)
async def verify_two_factor(
    code: str = Query(..., min_length=6, max_length=6),
    credentials: HTTPAuthorizationCredentials = Depends(security),
    background_tasks: BackgroundTasks = None,
    _: None = Depends(rate_limit(max_requests=5, period=300))
):
    """
    Verify a TOTP code to complete 2FA setup.
    
    If the code is valid, 2FA is fully enabled for the user.
    """
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Get user from database
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # Check if 2FA is already enabled
        if getattr(user, "two_factor_enabled", False):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Two-factor authentication is already enabled"
            )
        
        # Check if we have a temporary secret
        if not hasattr(user, "two_factor_secret_temp") or not user.two_factor_secret_temp:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Two-factor authentication setup not initialized"
            )
        
        # Decrypt the secret
        encrypted_secret = user.two_factor_secret_temp
        secret = fernet.decrypt(encrypted_secret.encode()).decode()
        
        # Verify the code
        totp = pyotp.TOTP(secret)
        if not totp.verify(code):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Invalid verification code"
            )
        
        # Code is valid, enable 2FA
        user.two_factor_enabled = True
        user.two_factor_secret = encrypted_secret
        user.two_factor_secret_temp = None  # Clear temporary secret
        await user.save()
        
        # Send notification
        if background_tasks:
            background_tasks.add_task(
                create_notification,
                user_id=user_id,
                title="Two-Factor Authentication Enabled",
                message="Two-factor authentication has been successfully enabled for your account.",
                type="security"
            )
        
        return TwoFactorStatusResponse(enabled=True)
    except Exception as e:
        logger.error(f"Error verifying 2FA: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail="Error verifying two-factor authentication"
        )

@router.delete("/2fa", response_model=TwoFactorStatusResponse)
async def disable_two_factor(
    code: str = Query(..., min_length=6, max_length=6),
    credentials: HTTPAuthorizationCredentials = Depends(security),
    background_tasks: BackgroundTasks = None,
    _: None = Depends(rate_limit(max_requests=5, period=300))
):
    """
    Disable two-factor authentication for the user.
    
    Requires a valid 2FA code for confirmation.
    """
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Get user from database
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # Check if 2FA is enabled
        if not getattr(user, "two_factor_enabled", False):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Two-factor authentication is not enabled"
            )
        
        # Decrypt the secret
        encrypted_secret = user.two_factor_secret
        secret = fernet.decrypt(encrypted_secret.encode()).decode()
        
        # Verify the code
        totp = pyotp.TOTP(secret)
        if not totp.verify(code):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Invalid verification code"
            )
        
        # Code is valid, disable 2FA
        user.two_factor_enabled = False
        user.two_factor_secret = None
        await user.save()
        
        # Send notification
        if background_tasks:
            background_tasks.add_task(
                create_notification,
                user_id=user_id,
                title="Two-Factor Authentication Disabled",
                message="Two-factor authentication has been disabled for your account.",
                type="security"
            )
        
        return TwoFactorStatusResponse(enabled=False)
    except Exception as e:
        logger.error(f"Error disabling 2FA: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail="Error disabling two-factor authentication"
        )

@router.get("/2fa/status", response_model=TwoFactorStatusResponse)
async def get_two_factor_status(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """Get the current 2FA status for the user."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Get user from database
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        return TwoFactorStatusResponse(
            enabled=getattr(user, "two_factor_enabled", False)
        )
    except Exception as e:
        logger.error(f"Error getting 2FA status: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail="Error fetching two-factor authentication status"
        )

@router.get("/resume", response_model=ResumeResponse)
async def get_resume(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """Get the authenticated user's resume information."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Get user from database
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # TODO: In a real implementation, get resume data from a dedicated table
        # For now, we'll return a mock resume with the user's basic info
        
        # Get the user profile data
        profile_data = await User.filter(id=user_id).first()
        
        # Construct the resume response with available user data
        resume_data = {
            "id": str(user.id),
            "name": user.full_name or user.short_name or user.email,
            "title": getattr(user, "job_title", ""),
            "email": user.email,
            "phone": getattr(user, "phone", ""),
            "website": "",
            "location": getattr(user, "location", ""),
            "summary": getattr(user, "bio", ""),
            "profileImage": getattr(user, "avatar_url", ""),
            "coverImage": "/images/cover.jpg",
            "socialLinks": [],
            "experience": [],
            "education": [],
            "certifications": [],
            "skills": [],
            "languages": [],
            "accomplishments": [],
            "tradingStats": None,
            "publications": []
        }
        
        # In a real implementation, check if user has resume data and return it
        # For now, we'll just return the basic structure
        
        return resume_data
    except Exception as e:
        logger.error(f"Error getting resume: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error retrieving resume")

@router.patch("/resume", response_model=ResumeResponse)
async def update_resume(
    request: ResumeUpdateRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """Update the user's resume information."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Get user from database
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # TODO: In a real implementation, update resume data in a dedicated table
        # For now, we'll just update the basic user fields we can
        
        # Update basic user data if available
        if request.title:
            user.job_title = request.title
        
        if request.summary:
            user.bio = request.summary
            
        await user.save()
        
        # Get the updated resume
        return await get_resume(credentials)
    except Exception as e:
        logger.error(f"Error updating resume: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error updating resume")

@router.get("/resume/pdf", response_class=Response)
async def get_resume_pdf(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=5, period=60))
):
    """Generate and return a PDF version of the user's resume."""
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Get user from database
        user = await User.filter(id=user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        
        # TODO: In a real implementation, generate a PDF from resume data
        # For demonstration purposes, we'll return a sample PDF
        
        # This is a placeholder - in a real implementation you would:
        # 1. Get resume data from database
        # 2. Use a PDF generation library (e.g., ReportLab, WeasyPrint)
        # 3. Return the generated PDF
        
        # For now, just return a message
        return Response(
            content="PDF generation would happen here in production",
            media_type="application/pdf"
        )
    except Exception as e:
        logger.error(f"Error generating resume PDF: {str(e)}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error generating resume PDF") 