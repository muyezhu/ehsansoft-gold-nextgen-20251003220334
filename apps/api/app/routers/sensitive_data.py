"""
Router for managing sensitive user data with encryption.
Provides APIs for CRUD operations on sensitive data with proper access controls.
"""
import logging
from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status

from app.models.sensitive_data import (
    UserSensitiveDataCreate,
    UserSensitiveDataUpdate,
    UserSensitiveDataRead
)
from app.models.user import User
from app.services.sensitive_data import SensitiveDataService
from app.services.auth import get_current_user

# Configure logger
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(
    prefix="/sensitive-data",
    tags=["sensitive-data"],
    responses={
        401: {"description": "Unauthorized"},
        403: {"description": "Forbidden"},
        404: {"description": "Not found"}
    }
)


@router.post("/", response_model=UserSensitiveDataRead)
async def create_sensitive_data(
    data: UserSensitiveDataCreate,
    current_user: User = Depends(get_current_user),
    sensitive_data_service: SensitiveDataService = Depends()
):
    """
    Create sensitive data for the current user.
    All sensitive fields are encrypted using pgcrypto.
    """
    # Check if user already has sensitive data
    existing_data = await sensitive_data_service.get_user_sensitive_data(current_user.id)
    if existing_data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Sensitive data already exists for this user"
        )
    
    # Create sensitive data with the current user's ID
    data.user_id = current_user.id
    return await sensitive_data_service.create_user_sensitive_data(current_user.id, data)


@router.get("/", response_model=UserSensitiveDataRead)
async def get_sensitive_data(
    current_user: User = Depends(get_current_user),
    sensitive_data_service: SensitiveDataService = Depends()
):
    """
    Get sensitive data for the current user.
    All sensitive fields are decrypted before returning.
    """
    result = await sensitive_data_service.get_user_sensitive_data(current_user.id)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sensitive data not found"
        )
    return result


@router.patch("/", response_model=UserSensitiveDataRead)
async def update_sensitive_data(
    data: UserSensitiveDataUpdate,
    current_user: User = Depends(get_current_user),
    sensitive_data_service: SensitiveDataService = Depends()
):
    """
    Update sensitive data for the current user.
    Only provided fields will be updated and encrypted.
    """
    result = await sensitive_data_service.update_user_sensitive_data(current_user.id, data)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sensitive data not found"
        )
    return result


@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sensitive_data(
    current_user: User = Depends(get_current_user),
    sensitive_data_service: SensitiveDataService = Depends()
):
    """
    Delete sensitive data for the current user.
    """
    result = await sensitive_data_service.delete_user_sensitive_data(current_user.id)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sensitive data not found"
        )
    return None


# Admin endpoints
@router.get("/admin/{user_id}", response_model=UserSensitiveDataRead)
async def admin_get_user_sensitive_data(
    user_id: str,
    current_user: User = Depends(get_current_user),
    sensitive_data_service: SensitiveDataService = Depends()
):
    """
    Admin endpoint to get sensitive data for any user.
    Requires admin role.
    """
    # Check if current user is admin
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this resource"
        )
    
    result = await sensitive_data_service.get_user_sensitive_data(user_id)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Sensitive data not found for user {user_id}"
        )
    return result 