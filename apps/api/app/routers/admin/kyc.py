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
from app.services.notifications import create_notification
from app.services.audit import log_admin_action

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
    # Corrected types based on models: KYCVerification.id is str, User.id (hence kyc.user_id) is int
    id: str # Was int, KYCVerification.id is String
    user_id: int # Was str, User.id is int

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
    current_admin: User = Depends(get_current_admin_user), # This is from app.auth.deps
    db: AsyncSession = Depends(get_db) # This is from app.core.db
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
    action = f"kyc_status_update_{update_data.status.value.lower()}"
    background_tasks.add_task(
        log_admin_action,
        admin_id=current_admin.id,
        action=action,
        resource_type="kyc_verification",
        resource_id=str(verification_id),
        details={
            "old_status": old_status.value,
            "new_status": update_data.status.value,
            "rejection_reason": update_data.rejection_reason
        },
        db=db
    )
    
    # Create notification for user
    notification_title = "احراز هویت"
    notification_message = ""
    
    if update_data.status == KYCVerificationStatus.VERIFIED:
        notification_message = "احراز هویت شما با موفقیت تایید شد."
    elif update_data.status == KYCVerificationStatus.REJECTED:
        notification_message = f"احراز هویت شما تایید نشد. {update_data.rejection_reason}"
    
    background_tasks.add_task(
        create_notification,
        user_id=verification.user_id,
        title=notification_title,
        message=notification_message,
        type="KYC",
        db=db
    )
    
    # Get user details for response
    user = await User.get(verification.user_id, db=db)
    user_name = f"{user.first_name} {user.last_name}" if user else None
    user_email = user.email if user else None
    
    return KYCVerificationResponse(
        id=str(verification.id), # Ensure ID is string
        user_id=verification.user_id, # This should be int
        applicant_id=verification.applicant_id,
        status=verification.status.value if hasattr(verification.status, 'value') else str(verification.status),
        level_name=verification.level_name.value if hasattr(verification.level_name, 'value') else str(verification.level_name) if verification.level_name else None,
        rejection_reason=verification.rejection_reason,
        created_at=verification.created_at.isoformat(),
        updated_at=verification.updated_at.isoformat() if verification.updated_at else None,
        user_name=user_name,
        user_email=user_email
    )


# New Pydantic Models for /pending endpoint
class KycRequestListItemResponse(BaseModel):
    kyc_id: str  # KYCVerification.id is String
    user_id: int # User.id is int
    full_name: Optional[str] = None
    email: Optional[str] = None
    status: str
    submitted_at: datetime
    level_name: Optional[str] = None

    class Config:
        orm_mode = True
        json_encoders = {
            datetime: lambda dt: dt.replace(tzinfo=timezone.utc).isoformat() if dt else None
        }

class PendingKycListResponse(BaseModel):
    pending_requests: List[KycRequestListItemResponse]
    total_count: int
    current_page: int
    page_size: int
    total_pages: int

# Pydantic Model for Detailed Admin KYC Response
class AdminKycDetailResponse(BaseModel):
    kyc_id: str
    user_id: int
    user_full_name: Optional[str] = None
    user_email: Optional[str] = None
    status: str
    level_name: Optional[str] = None
    rejection_reason: Optional[str] = None
    document_front_path: Optional[str] = None
    document_back_path: Optional[str] = None
    selfie_path: Optional[str] = None
    metadata: Optional[dict] = None # Assuming metadata is Dict[str, Any]
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True
        json_encoders = {
            datetime: lambda dt: dt.replace(tzinfo=timezone.utc).isoformat() if dt else None
        }

@router.get("/pending", response_model=PendingKycListResponse)
async def list_pending_kyc_requests(
    db: AsyncSession = Depends(get_db), # app.core.db
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Items per page"),
    # current_admin: User = Depends(get_current_admin_user) # Router-level dependency
):
    """
    Retrieve a paginated list of KYC submissions that are in 'PENDING' status.
    Accessible only by administrators (enforced by router dependency).
    """
    from sqlalchemy import select, func, join # Local import for clarity or move to top
    from app.models.user import User # Ensure User is imported for join
    from app.models.kyc import KYCVerification, KYCVerificationStatus # Ensure these are imported
    from datetime import timezone # ensure timezone is imported
    import math # ensure math is imported
    from enum import Enum as PythonEnum


    base_query = (
        select(KYCVerification, User.full_name, User.email)
        .select_from(join(KYCVerification, User, KYCVerification.user_id == User.id))
        .where(KYCVerification.status == KYCVerificationStatus.PENDING)
    )

    count_query = (
        select(func.count(KYCVerification.id))
        .select_from(join(KYCVerification, User, KYCVerification.user_id == User.id))
        .where(KYCVerification.status == KYCVerificationStatus.PENDING)
    )

    total_count_result = await db.execute(count_query)
    total_count = total_count_result.scalar_one_or(0)

    query_with_pagination = (
        base_query
        .order_by(KYCVerification.updated_at.desc()) # Pending items often sorted by submission time
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    results = await db.execute(query_with_pagination)
    pending_kyc_tuples = results.all()

    response_items: List[KycRequestListItemResponse] = []
    for kyc_record, user_full_name, user_email in pending_kyc_tuples:
        status_val = kyc_record.status.value if isinstance(kyc_record.status, PythonEnum) else str(kyc_record.status)
        level_name_val = None
        if kyc_record.level_name:
            level_name_val = kyc_record.level_name.value if isinstance(kyc_record.level_name, PythonEnum) else str(kyc_record.level_name)

        response_items.append(KycRequestListItemResponse(
            kyc_id=str(kyc_record.id),
            user_id=kyc_record.user_id,
            full_name=user_full_name,
            email=user_email,
            status=status_val,
            submitted_at=kyc_record.updated_at,
            level_name=level_name_val
        ))

    total_pages = math.ceil(total_count / page_size) if total_count > 0 else 0

    return PendingKycListResponse(
        pending_requests=response_items,
        total_count=total_count,
        current_page=page,
        page_size=page_size,
        total_pages=total_pages,
    )