"""
Admin endpoints for managing feature flags.

This module provides admin-only endpoints for viewing and toggling feature flags.
"""
from typing import Dict, List
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.feature_flags import FeatureFlag, get_all_feature_flags, is_feature_enabled
from app.dependencies.admin import require_admin_role
from app.services.auth import get_current_user, User
from app.models.audit import create_audit_log, AuditActionType
from app.core.db import get_db


router = APIRouter(
    prefix="/feature-flags",
    tags=["Admin", "Feature Flags"],
    dependencies=[Depends(require_admin_role)]
)


class FeatureFlagResponse(BaseModel):
    """Response model for feature flag status."""
    name: str
    key: str
    enabled: bool
    description: str


# Feature flag descriptions
FLAG_DESCRIPTIONS = {
    FeatureFlag.API_V2: "API v2 endpoints for future breaking changes",
    FeatureFlag.ENHANCED_KYC: "Enhanced KYC verification process",
    FeatureFlag.NEW_TRADING_ENGINE: "New high-performance trading engine",
    FeatureFlag.WEBSOCKET_OPTIMIZATION: "Optimized WebSocket connections for real-time updates",
    FeatureFlag.ADVANCED_RISK_RULES: "Advanced risk detection rules",
}


class ToggleFeatureFlagRequest(BaseModel):
    """Request model for toggling a feature flag."""
    key: str
    enabled: bool


@router.get("", response_model=List[FeatureFlagResponse])
async def get_feature_flags():
    """
    Get all feature flags and their status.
    
    This endpoint is admin-only and allows viewing the status of all feature flags.
    """
    # Get all feature flags
    flags = get_all_feature_flags()
    
    # Format response
    response = []
    for flag in FeatureFlag:
        response.append(
            FeatureFlagResponse(
                name=flag.name.replace("_", " ").title(),
                key=flag.value,
                enabled=flags.get(flag.value, False),
                description=FLAG_DESCRIPTIONS.get(flag, "No description available")
            )
        )
    
    return response


# In-memory storage for runtime feature flag overrides
# In a production environment, this would be stored in a database or Redis
_FLAG_OVERRIDES = {}


@router.post("/{flag_key}/toggle", response_model=FeatureFlagResponse)
async def toggle_feature_flag(
    flag_key: str,
    enabled: bool,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Toggle a feature flag.
    
    This endpoint is admin-only and allows toggling feature flags at runtime.
    Note that changes are not persistent across application restarts.
    
    Args:
        flag_key: The key of the feature flag to toggle
        enabled: Whether to enable (true) or disable (false) the flag
    """
    # Validate flag key
    try:
        flag = FeatureFlag(flag_key)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Feature flag '{flag_key}' not found"
        )
    
    # Update in-memory override
    _FLAG_OVERRIDES[flag] = enabled
    
    # Log the change
    description = f"Admin {current_user.email} toggled feature flag '{flag.name}' to {enabled}."
    metadata = {
        "flag_key": flag_key,
        "flag_name": flag.name,
        "new_status": enabled,
        "admin_user_id": current_user.id,
        "admin_user_email": current_user.email
    }

    background_tasks.add_task(
        create_audit_log,
        db=db,
        user_id=current_user.id,
        action=AuditActionType.UPDATE,
        resource_type="feature_flag",
        resource_id=flag_key,
        description=description,
        metadata=metadata
    )
    
    # Return updated status
    return FeatureFlagResponse(
        name=flag.name.replace("_", " ").title(),
        key=flag.value,
        enabled=enabled,
        description=FLAG_DESCRIPTIONS.get(flag, "No description available")
    ) 