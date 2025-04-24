"""
Profiles service for MelliGold NextGen API.

This service handles user profile management, including retrieving,
updating user details, and managing preferences.
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field

from app.models import User
from app.auth.auth0 import get_current_user, get_current_active_verified_user
from app.utils import notifications

router = APIRouter(prefix="/profiles", tags=["Profiles"])


# =============== Data Models ===============

class ProfileUpdate(BaseModel):
    """Data model for profile updates."""
    full_name: Optional[str] = None
    short_name: Optional[str] = None
    phone_number: Optional[str] = None
    address: Optional[str] = None


class ProfilePreferences(BaseModel):
    """Data model for profile preferences."""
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


class ProfileResponse(BaseModel):
    """Data model for profile response."""
    id: str
    email: EmailStr
    full_name: str
    short_name: str
    phone_number: Optional[str] = None
    address: Optional[str] = None
    auth0_id: str
    is_verified: bool
    is_active: bool
    is_superuser: bool
    preferences: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


# =============== Endpoints ===============

@router.get("/me", response_model=ProfileResponse)
async def get_profile(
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
        phone_number=user.phone_number,
        address=user.address,
        auth0_id=user.auth0_id,
        is_verified=user.is_verified,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
        preferences=user.preferences,
        created_at=user.created_at,
        updated_at=user.updated_at
    )


@router.put("/me", response_model=ProfileResponse)
async def update_profile(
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
        phone_number=user.phone_number,
        address=user.address,
        auth0_id=user.auth0_id,
        is_verified=user.is_verified,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
        preferences=user.preferences,
        created_at=user.created_at,
        updated_at=user.updated_at
    )


@router.put("/me/preferences", response_model=ProfileResponse)
async def update_preferences(
    preferences: ProfilePreferences,
    user: User = Depends(get_current_user)
) -> ProfileResponse:
    """
    Update the current user's preferences.
    """
    # Initialize preferences if not present
    if user.preferences is None:
        user.preferences = {}
    
    # Update individual preference fields if provided
    if preferences.language is not None:
        user.preferences["language"] = preferences.language
    
    if preferences.theme is not None:
        user.preferences["theme"] = preferences.theme
    
    if preferences.currency is not None:
        user.preferences["currency"] = preferences.currency
    
    if preferences.gold_unit is not None:
        user.preferences["gold_unit"] = preferences.gold_unit
    
    if preferences.notifications is not None:
        if "notifications" not in user.preferences:
            user.preferences["notifications"] = {}
        user.preferences["notifications"].update(preferences.notifications)
    
    if preferences.display is not None:
        if "display" not in user.preferences:
            user.preferences["display"] = {}
        user.preferences["display"].update(preferences.display)
    
    # Save changes
    await user.save()
    
    # Create notification
    await notifications.create_notification(
        user_id=str(user.id),
        type="preferences_updated",
        title="Preferences Updated",
        message="Your account preferences have been updated.",
        data={"update_type": "preferences"}
    )
    
    return ProfileResponse(
        id=str(user.id),
        email=user.email,
        full_name=user.full_name,
        short_name=user.short_name,
        phone_number=user.phone_number,
        address=user.address,
        auth0_id=user.auth0_id,
        is_verified=user.is_verified,
        is_active=user.is_active,
        is_superuser=user.is_superuser,
        preferences=user.preferences,
        created_at=user.created_at,
        updated_at=user.updated_at
    )


@router.get("/me/activity", response_model=List[Dict[str, Any]])
async def get_activity_log(
    limit: int = 50,
    offset: int = 0,
    user: User = Depends(get_current_user)
) -> List[Dict[str, Any]]:
    """
    Get the current user's activity log.
    """
    # For now, return a placeholder - in a real implementation, 
    # we would fetch from an activity log table
    return [
        {
            "id": "sample-activity-1",
            "type": "login",
            "description": "Login from new device",
            "timestamp": datetime.now(),
            "metadata": {
                "ip": "192.168.1.1",
                "user_agent": "Example Browser"
            }
        }
    ]


@router.post("/me/verify-email", response_model=Dict[str, str])
async def request_email_verification(
    user: User = Depends(get_current_user)
) -> Dict[str, str]:
    """
    Request a new email verification link for the current user.
    """
    # In a real implementation, this would trigger an Auth0 email verification
    # For now, we'll just return a success message
    
    # Create notification
    await notifications.create_notification(
        user_id=str(user.id),
        type="verification_sent",
        title="Verification Email Sent",
        message="A new verification email has been sent to your email address.",
        data={}
    )
    
    return {"message": "Verification email sent. Please check your inbox."}


@router.post("/me/deactivate", response_model=Dict[str, str])
async def deactivate_account(
    user: User = Depends(get_current_active_verified_user)
) -> Dict[str, str]:
    """
    Deactivate the current user's account.
    """
    # In a production system, this might handle various cleanup tasks
    # For now, we'll just mark the user as inactive
    user.is_active = False
    await user.save()
    
    # Notification isn't needed here since the user is deactivated
    
    return {"message": "Your account has been deactivated."}


@router.post("/me/reactivate", response_model=Dict[str, str])
async def reactivate_account(
    user: User = Depends(get_current_user)
) -> Dict[str, str]:
    """
    Reactivate a previously deactivated account.
    """
    if user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is already active"
        )
    
    user.is_active = True
    await user.save()
    
    # Create notification
    await notifications.create_notification(
        user_id=str(user.id),
        type="account_reactivated",
        title="Account Reactivated",
        message="Your account has been successfully reactivated.",
        data={}
    )
    
    return {"message": "Your account has been reactivated."} 