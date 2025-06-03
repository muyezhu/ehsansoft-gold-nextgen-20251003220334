"""
Admin endpoints for managing KYC verifications.

This module provides endpoints for admins to list, view,
approve, or reject KYC verification requests.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Path, Query, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field

from app.auth.deps import get_current_admin_user
from app.core.db import get_db
from app.models.user import User
from app.models.kyc import KYCVerification, KYCVerificationStatus
from app.services.notifications import _internal_create_notification as create_notification_service_call
from app.models.notification import NotificationType # Added
from app.services.notifications import _save_notification_to_db # Changed
main
from app.services.audit import log_admin_action

from app.services.notifications import create_notification
from app.models.audit import create_audit_log, AuditActionType
 main

router = APIRouter(prefix="/admin/kyc", tags=["admin"])

class KYCVerificationResponse(BaseModel):
    """Response model for KYC verification details."""
    id: int
    user_id: str
    applicant_id: str
    status: str
    level_name: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: str
    updated_at: Optional[str] = None
    user_name: Optional[str] = None
    user_email: Optional[str] = None

class KYCListResponse(BaseModel):
    """Response model for paginated KYC verification list."""
    items: List[KYCVerificationResponse]
    total: int
    page: int
    pages: int
    has_next: bool
    has_prev: bool

class KYCUpdateRequest(BaseModel):
    """Request model for updating KYC verification status."""
    status: KYCVerificationStatus
    rejection_reason: Optional[str] = Field(None, description="Required when status is REJECTED")
    
    class Config:
        use_enum_values = True

@router.get("", response_model=KYCListResponse)
async def list_kyc_verifications(
    status: Optional[KYCVerificationStatus] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    user_id: Optional[str] = None,
    current_admin: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """
    List KYC verifications with optional filtering by status or user ID.
    
    This endpoint returns a paginated list of KYC verification requests.
    It supports filtering by status (pending, verified, rejected) or by user ID.
    """
    # Get verifications with pagination and filters
    verifications, total = await KYCVerification.get_paginated(
        page=page,
        limit=limit,
        status=status,
        user_id=user_id,
        db=db
    )
    
    # Calculate pagination info
    pages = (total // limit) + (1 if total % limit > 0 else 0)
    has_next = page < pages
    has_prev = page > 1
    
    # Get user details for each verification
    result_items = []
    for verification in verifications:
        user = await User.get(verification.user_id, db=db)
        user_name = f"{user.first_name} {user.last_name}" if user else None
        user_email = user.email if user else None
        
        result_items.append(
            KYCVerificationResponse(
                id=verification.id,
                user_id=verification.user_id,
                applicant_id=verification.applicant_id,
                status=verification.status.value,
                level_name=verification.level_name,
                rejection_reason=verification.rejection_reason,
                created_at=verification.created_at.isoformat(),
                updated_at=verification.updated_at.isoformat() if verification.updated_at else None,
                user_name=user_name,
                user_email=user_email
            )
        )
    
    return KYCListResponse(
        items=result_items,
        total=total,
        page=page,
        pages=pages,
        has_next=has_next,
        has_prev=has_prev
    )

@router.get("/{verification_id}", response_model=KYCVerificationResponse)
async def get_kyc_verification(
    verification_id: int = Path(...),
    current_admin: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get details of a specific KYC verification by ID.
    
    This endpoint returns detailed information about a KYC verification request,
    including the user details and verification status.
    """
    verification = await KYCVerification.get(verification_id, db=db)
    if not verification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"KYC verification with ID {verification_id} not found"
        )
    
    # Get user details
    user = await User.get(verification.user_id, db=db)
    user_name = f"{user.first_name} {user.last_name}" if user else None
    user_email = user.email if user else None
    
    return KYCVerificationResponse(
        id=verification.id,
        user_id=verification.user_id,
        applicant_id=verification.applicant_id,
        status=verification.status.value,
        level_name=verification.level_name,
        rejection_reason=verification.rejection_reason,
        created_at=verification.created_at.isoformat(),
        updated_at=verification.updated_at.isoformat() if verification.updated_at else None,
        user_name=user_name,
        user_email=user_email
    )

@router.patch("/{verification_id}", response_model=KYCVerificationResponse)
async def update_kyc_verification(
    verification_id: int = Path(...),
    update_data: KYCUpdateRequest = None,
    background_tasks: BackgroundTasks = None,
    current_admin: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Update the status of a KYC verification.
    
    This endpoint allows admins to approve or reject a KYC verification request.
    If rejected, a reason must be provided.
    """
    # Validate request
    if update_data.status == KYCVerificationStatus.REJECTED and not update_data.rejection_reason:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rejection reason is required when rejecting a verification"
        )
    
    # Get verification
    verification = await KYCVerification.get(verification_id, db=db)
    if not verification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"KYC verification with ID {verification_id} not found"
        )
    
    # Update verification
    old_status = verification.status
    verification.status = update_data.status
    
    # Update rejection reason if provided
    if update_data.rejection_reason:
        verification.rejection_reason = update_data.rejection_reason
    
    # Save changes
    await verification.save(db)
    
    # If status is now VERIFIED, update user has_completed_kyc field
    if update_data.status == KYCVerificationStatus.VERIFIED:
        user = await User.get(verification.user_id, db=db)
        if user:
            user.has_completed_kyc = True
            user.kyc_level = 1  # Basic KYC level
            await user.save(db)
    
    # Log admin action
    action_type = AuditActionType.APPROVE if update_data.status == KYCVerificationStatus.VERIFIED else AuditActionType.REJECT
    description = f"Admin {current_admin.email} {action_type.value}d KYC verification request for user {verification.user_id}."
    if update_data.status == KYCVerificationStatus.REJECTED and update_data.rejection_reason:
        description += f" Reason: {update_data.rejection_reason}"

    background_tasks.add_task(
        create_audit_log,
        db=db,
        user_id=current_admin.id, # Assuming current_admin.id is an int
        action=action_type,
        resource_type="kyc_verification",
        resource_id=str(verification_id),
        description=description,
        metadata={
            "old_status": old_status.value,
            "new_status": update_data.status.value,
            "rejection_reason": update_data.rejection_reason
        }
    )
    
    # Create notification for user
    notification_title = "احراز هویت"
    notification_message = ""
    
    if update_data.status == KYCVerificationStatus.VERIFIED:
        notification_message = "احراز هویت شما با موفقیت تایید شد."
    elif update_data.status == KYCVerificationStatus.REJECTED:
        notification_message = f"احراز هویت شما تایید نشد. {update_data.rejection_reason}"
    
    background_tasks.add_task(
        create_notification_service_call,
        db=db, # Pass db session first as per convention for service calls
        user_id=int(verification.user_id), # Convert str to int
        title=notification_title,
        message=notification_message,
        notification_type="KYC" # Pass as notification_type
        # action_url is omitted (optional)
        _save_notification_to_db,
        db=db, # db session first or as keyword
        user_id=int(verification.user_id), # Cast to int
        title=notification_title,
        message=notification_message, # This is for 'content'
        notification_type=NotificationType.KYC, # Use Enum
        reference_id=str(verification.id), # Add reference_id
        reference_type="kyc_verification" # Add reference_type
        # priority can use default NotificationPriority.MEDIUM
        # metadata and action_url can be None
 main
    )
    
    # Get user details for response
    user = await User.get(verification.user_id, db=db)
    user_name = f"{user.first_name} {user.last_name}" if user else None
    user_email = user.email if user else None
    
    return KYCVerificationResponse(
        id=verification.id,
        user_id=verification.user_id,
        applicant_id=verification.applicant_id,
        status=verification.status.value,
        level_name=verification.level_name,
        rejection_reason=verification.rejection_reason,
        created_at=verification.created_at.isoformat(),
        updated_at=verification.updated_at.isoformat() if verification.updated_at else None,
        user_name=user_name,
        user_email=user_email
    ) 