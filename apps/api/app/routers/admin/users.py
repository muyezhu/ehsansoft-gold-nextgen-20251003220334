from typing import List, Optional, Any
import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

# Assuming these are the correct paths for dependencies
# Adjust them based on your project structure
from apps.api.app.db.session import get_async_db # Placeholder
from apps.api.app.auth.dependencies import get_current_admin_user # Placeholder

from apps.api.app.services import admin_user_service
from apps.api.app.schemas.admin_user import (
    UserListResponse,
    UserListResponseItem,
    UserListFilterParams,
    UserDetailResponse,
    UserStatusUpdate,
    UserProfileSummarySchema,
    WalletSummarySchema,
    KYCSummarySchema,
)
from apps.api.app.models.user import User # For type hinting current_admin


router = APIRouter(
    prefix="/users", # Corrected prefix
    tags=["Admin - User Management"],
    dependencies=[Depends(get_current_admin_user)] # Apply admin auth to all routes
)

def map_user_model_to_list_item_schema(user_model: User) -> UserListResponseItem:
    """Maps a User ORM model to a UserListResponseItem Pydantic schema."""
    return UserListResponseItem(
        id=user_model.id,
        email=user_model.email,
        full_name=user_model.full_name,
        is_active=user_model.is_active,
        created_at=user_model.created_at,
        last_login=user_model.last_login,
    )

def map_user_model_to_detail_schema(user_model: User) -> UserDetailResponse:
    """Maps a User ORM model (with loaded relationships) to a UserDetailResponse Pydantic schema."""
    profile_data = None
    if user_model.profile:
        profile_data = UserProfileSummarySchema(
            country=user_model.profile.country,
            phone_number=user_model.profile.phone_number # Assuming direct attribute access
        )

    wallets_data = []
    if user_model.wallets:
        for wallet in user_model.wallets:
            wallets_data.append(WalletSummarySchema(
                currency=wallet.currency, # Assuming direct attribute access
                balance=wallet.balance    # Assuming direct attribute access
            ))

    kyc_data = None
    has_completed_kyc = False
    kyc_level = 0 # Default or indicating no KYC

    if user_model.kyc_verification:
        kyc_data = KYCSummarySchema(
            status=user_model.kyc_verification.status, # Assuming direct attribute access
            level_name=user_model.kyc_verification.level_name # Assuming direct attribute access
        )
        # Example logic for has_completed_kyc and kyc_level
        # This might need adjustment based on your actual KYC model fields and logic
        if user_model.kyc_verification.status == "verified": # Or "approved", "completed" etc.
            has_completed_kyc = True
        # Assuming level is an int on the kyc_verification model or derived
        if hasattr(user_model.kyc_verification, 'level'):
             kyc_level = user_model.kyc_verification.level
        elif user_model.kyc_verification.level_name: # Fallback if only name is there
            # You might have a mapping from level_name to an integer level
            pass # kyc_level remains 0 or needs specific mapping logic

    return UserDetailResponse(
        id=user_model.id,
        email=user_model.email,
        full_name=user_model.full_name,
        is_active=user_model.is_active,
        created_at=user_model.created_at,
        last_login=user_model.last_login,
        profile=profile_data,
        wallets=wallets_data,
        kyc=kyc_data,
        has_completed_kyc=has_completed_kyc,
        kyc_level=kyc_level,
    )


@router.get("/", response_model=UserListResponse)
async def list_users(
    db: AsyncSession = Depends(get_async_db),
    # current_admin: User = Depends(get_current_admin_user), # Already in router dependencies
    email: Optional[str] = Query(None, description="Filter by email (partial match, case-insensitive)"),
    is_active: Optional[bool] = Query(None, description="Filter by account status"),
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(20, ge=1, le=100, description="Items per page")
):
    filter_params = UserListFilterParams(email=email, is_active=is_active)
    limit = size
    offset = (page - 1) * size

    users_models, total_count = await admin_user_service.get_users(
        db, limit=limit, offset=offset, filter_params=filter_params
    )

    items = [map_user_model_to_list_item_schema(user) for user in users_models]

    return UserListResponse(
        items=items,
        total=total_count,
        page=page,
        size=size,
        pages=math.ceil(total_count / size) if total_count > 0 else 0,
    )


@router.get("/{user_id}", response_model=UserDetailResponse)
async def get_user_detail(
    user_id: int,
    db: AsyncSession = Depends(get_async_db),
    # current_admin: User = Depends(get_current_admin_user) # Already in router dependencies
):
    user_model = await admin_user_service.get_user_details(db, user_id=user_id)
    if not user_model:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    return map_user_model_to_detail_schema(user_model)


@router.patch("/{user_id}/status", response_model=UserDetailResponse)
async def update_user_status_endpoint(
    user_id: int,
    status_update: UserStatusUpdate,
    db: AsyncSession = Depends(get_async_db),
    # current_admin: User = Depends(get_current_admin_user) # Already in router dependencies
):
    updated_user_brief = await admin_user_service.update_user_status(
        db, user_id=user_id, is_active=status_update.is_active
    )

    if not updated_user_brief:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # Fetch the full details again to return the complete UserDetailResponse
    user_model = await admin_user_service.get_user_details(db, user_id=user_id)
    if not user_model:
        # This should ideally not happen if update_user_status succeeded
        # but as a safeguard:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found after update")

    return map_user_model_to_detail_schema(user_model)

# Ensure the file ends with a newline

from fastapi import APIRouter

router = APIRouter(
    prefix="/users",
    tags=["Admin - Users"],
)

# Endpoints will be added here in subsequent steps.
# For example:
# @router.get("/{user_id}")
# async def get_user_details(user_id: str):
#     pass
#
# @router.patch("/{user_id}/status")
# async def update_user_status(user_id: str):
#     pass
 main
