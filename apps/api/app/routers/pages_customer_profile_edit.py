"""
Profile edit router for handling all tab views.

This consolidated router handles all profile edit tabs through a single endpoint,
replacing the separate tab-specific routers.
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from pydantic import BaseModel

router = APIRouter(prefix='/customer/profile/edit')

class ProfileEditResponse(BaseModel):
    """Response model for profile edit tabs."""
    tab: int
    title: str
    content: dict

# Define tab data
TAB_DATA = {
    1: {"title": "اطلاعات شخصی", "fields": ["name", "email", "phone"]},
    2: {"title": "آدرس ها", "fields": ["addresses"]},
    3: {"title": "تنظیمات امنیتی", "fields": ["mfa", "password"]},
    4: {"title": "اطلاعات بانکی", "fields": ["bank_cards"]},
    5: {"title": "تنظیمات اطلاع رسانی", "fields": ["notifications"]}
}

@router.get('/')
async def get_profile_edit(tab: Optional[int] = Query(1, ge=1, le=5)):
    """
    Get profile edit page with the specified tab.
    
    Args:
        tab: The tab number (1-5) to display.
    
    Returns:
        Profile edit data for the specified tab.
    """
    if tab not in TAB_DATA:
        raise HTTPException(status_code=404, detail=f"Tab {tab} not found")
    
    # In a real implementation, this would fetch user-specific data
    # For now, return placeholder data
    return ProfileEditResponse(
        tab=tab,
        title=TAB_DATA[tab]["title"],
        content={"fields": TAB_DATA[tab]["fields"], "data": {}}
    )
