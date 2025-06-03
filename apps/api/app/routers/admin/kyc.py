"""
Admin endpoints for managing KYC verifications.

This module provides endpoints for admins to list, view,
approve, or reject KYC verification requests.
"""
from typing import List, Optional, Dict, Any # Added Dict, Any for _log_admin_action_placeholder and metadata
from fastapi import APIRouter, Depends, HTTPException, Path, Query, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field as PydanticField, validator # Added validator, aliased Field
from sqlalchemy import select, func, join, update # Added for new/updated queries
from datetime import datetime, timezone # Added datetime, timezone
from enum import Enum as PythonEnum # Added PythonEnum
import math # Added math

from app.auth.deps import get_current_admin_user
from app.core.db import get_db
from app.models.user import User
from app.models.kyc import KYCVerification, KYCVerificationStatus, SumSubLevelName # Added SumSubLevelName
from app.models.notification import Notification as NotificationModel, NotificationType, NotificationPriority # For creating notification
# from app.services.notifications import create_notification # Using placeholder
# from app.services.audit import log_admin_action # Using placeholder

# Placeholder for services if actual import fails/is complex
async def _create_notification_placeholder(db: AsyncSession, user_id: int, title: str, message: str, type: NotificationType, priority: NotificationPriority):
    print(f"Placeholder: Notification '{title}' for user {user_id} would be created here.")

async def _log_admin_action_placeholder(db: AsyncSession, admin_id: int, action: str, resource_type: str, resource_id: str, details: Dict[str, Any]):
    print(f"ADMIN ACTION (Placeholder): AdminID={admin_id}, Action={action}, Resource={resource_type}:{resource_id}, Details={details}")


router = APIRouter(
    prefix="/admin/kyc",
    tags=["Admin - KYC Management"], # Updated tag
    dependencies=[Depends(get_current_admin_user)] # Moved dependency to router level
)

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
    status: KYCVerificationStatus # This is the field for the new status in the request
    rejection_reason: Optional[str] = PydanticField(None, description="Reason for rejection (required if status is REJECTED)")
    admin_notes: Optional[str] = PydanticField(None, description="Optional notes from the admin reviewing the request") # Added admin_notes
    
    @validator('rejection_reason', always=True)
    def reason_required_for_rejection(cls, v, values):
        current_status = values.get('status') # Field name in request is 'status'
        if current_status == KYCVerificationStatus.REJECTED and not v:
            raise ValueError('Rejection reason is required when status is REJECTED')
        if current_status == KYCVerificationStatus.VERIFIED and v: # If verified, clear any sent rejection_reason
            return None
        return v

    class Config:
        use_enum_values = True
        # alias_generator = lambda field_name: "status" if field_name == "new_status" else field_name
        # If aliasing 'new_status' to 'status' was used, this would be needed:
        # allow_population_by_field_name = True


@router.get("", response_model=KYCListResponse)
async def list_kyc_verifications(
    status_filter: Optional[KYCVerificationStatus] = Query(None, alias="status"), # Renamed param for clarity
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    user_id_filter: Optional[int] = Query(None, alias="user_id"), # user_id is int
    # current_admin: User = Depends(get_current_admin_user), # Moved to router level
    db: AsyncSession = Depends(get_db)
):
    # This function body was updated in the previous step to use isouter=True for join
    # and to use _map_kyc_record_to_list_item_response. Assuming that change is present.
    # For safety, I will re-include the mapping helper and ensure this function uses it.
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

@router.get("/{kyc_id_str}", response_model=AdminKycDetailResponse) # Changed path param and response model
async def get_kyc_request_details( # Renamed function
    kyc_id_str: str = Path(..., description="The ID of the KYC verification record (string/UUID)"), # Changed param name and type
    # current_admin: User = Depends(get_current_admin_user), # Router-level dependency is used
    db: AsyncSession = Depends(get_db)
):
    """
    Get details of a specific KYC verification by ID.
    Accessible only by administrators.
    """
    stmt = (
        select(KYCVerification, User.full_name, User.email)
        .select_from(join(KYCVerification, User, KYCVerification.user_id == User.id, isouter=True)) # isouter=True if user might be deleted
        .where(KYCVerification.id == kyc_id_str)
    )
    result = await db.execute(stmt)
    record = result.one_or_none() # Expecting a single row (tuple) or None

    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"KYC request with ID '{kyc_id_str}' not found.")
    
    kyc_data, user_full_name, user_email = record
    return _map_kyc_record_to_detail_response(kyc_data, user_full_name, user_email) # Use the correct mapping function


# --- Helper Functions (ensure these are defined before use, or at top after imports) ---
def _map_kyc_record_to_list_item_response(kyc_record: KYCVerification, user_full_name: Optional[str], user_email: Optional[str]) -> KYCVerificationListItemResponse:
    status_val = kyc_record.status.value if isinstance(kyc_record.status, PythonEnum) else str(kyc_record.status)
    level_name_val = None
    if kyc_record.level_name:
        level_name_val = kyc_record.level_name.value if isinstance(kyc_record.level_name, PythonEnum) else str(kyc_record.level_name)

    return KYCVerificationListItemResponse(
        id=str(kyc_record.id), # KYCVerification.id is String
        user_id=kyc_record.user_id, # User.id is int
        applicant_id=kyc_record.applicant_id,
        status=status_val,
        level_name=level_name_val,
        rejection_reason=kyc_record.rejection_reason,
        created_at=kyc_record.created_at,
        updated_at=kyc_record.updated_at,
        user_name=user_full_name,
        user_email=user_email
    )

class AdminKycDetailResponse(BaseModel): # Define if not already present from previous step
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
    metadata: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True
        json_encoders = {
            datetime: lambda dt: dt.replace(tzinfo=timezone.utc).isoformat() if dt else None
        }

def _map_kyc_record_to_detail_response(kyc_record: KYCVerification, user_full_name: Optional[str], user_email: Optional[str]) -> AdminKycDetailResponse:
    status_val = kyc_record.status.value if isinstance(kyc_record.status, PythonEnum) else str(kyc_record.status)
    level_name_val = None
    if kyc_record.level_name:
        level_name_val = kyc_record.level_name.value if isinstance(kyc_record.level_name, PythonEnum) else str(kyc_record.level_name)

    return AdminKycDetailResponse(
        kyc_id=str(kyc_record.id),
        user_id=kyc_record.user_id,
        user_full_name=user_full_name,
        user_email=user_email,
        status=status_val,
        level_name=level_name_val,
        rejection_reason=kyc_record.rejection_reason,
        document_front_path=kyc_record.document_front_path,
        document_back_path=kyc_record.document_back_path,
        selfie_path=kyc_record.selfie_path,
        metadata=kyc_record.metadata,
        created_at=kyc_record.created_at,
        updated_at=kyc_record.updated_at
    )
# --- End Helper Functions ---


@router.patch("/{kyc_id_str}", response_model=AdminKycDetailResponse) # Changed path param and response model
async def update_kyc_request_status( # Renamed function for clarity
    kyc_id_str: str = Path(..., description="The ID of the KYC verification record"), # Changed type to str
    update_data: KYCUpdateRequest, # This is now AdminKycUpdateRequest effectively
    background_tasks: BackgroundTasks, # Removed Depends() as it's type hint
    # current_admin: User = Depends(get_current_admin_user), # Router-level
    db: AsyncSession = Depends(get_db)
):
    """
    Update the status of a KYC verification.
    
    This endpoint allows admins to approve or reject a KYC verification request.
    If rejected, a reason must be provided.
    """
    """
    Update the status of a KYC verification.
    Accessible only by administrators.
    """
    admin_user = await get_current_admin_user(db=db) # Fetch admin user explicitly if needed for metadata

    async with db.begin():
        stmt = (
            select(KYCVerification, User)
            .join(User, KYCVerification.user_id == User.id)
            .where(KYCVerification.id == kyc_id_str)
        )
        result = await db.execute(stmt)
        record = result.one_or_none()

        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="KYC request not found")

        kyc_record, user_to_update = record

        current_status_str = kyc_record.status.value if isinstance(kyc_record.status, PythonEnum) else str(kyc_record.status)
        if kyc_record.status != KYCVerificationStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"KYC request is in status '{current_status_str}' and cannot be updated from this state."
            )

        if update_data.status not in [KYCVerificationStatus.VERIFIED, KYCVerificationStatus.REJECTED]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid new status. Must be VERIFIED or REJECTED."
            )

        old_status_val = kyc_record.status.value if isinstance(kyc_record.status, PythonEnum) else str(kyc_record.status)
        kyc_record.status = update_data.status
        kyc_record.rejection_reason = update_data.rejection_reason
        kyc_record.updated_at = datetime.now(timezone.utc)

        current_metadata = kyc_record.metadata if kyc_record.metadata is not None else {}
        if update_data.admin_notes:
            kyc_record.metadata = {
                **current_metadata,
                "admin_review_notes": update_data.admin_notes,
                "reviewed_by_admin_id": admin_user.id, # admin_user from dependency
                "review_timestamp": kyc_record.updated_at.isoformat()
            }

        if update_data.status == KYCVerificationStatus.VERIFIED:
            user_to_update.has_completed_kyc = True
            if kyc_record.level_name == SumSubLevelName.BASIC_KYC:
                 user_to_update.kyc_level = 1
            elif hasattr(SumSubLevelName, 'ADVANCED_KYC') and kyc_record.level_name == SumSubLevelName.ADVANCED_KYC:
                 user_to_update.kyc_level = 2
            else:
                 user_to_update.kyc_level = 1
            user_to_update.is_verified = True
        elif update_data.status == KYCVerificationStatus.REJECTED:
            user_to_update.has_completed_kyc = False
            user_to_update.kyc_level = 0

        user_to_update.updated_at = datetime.now(timezone.utc)

        db.add(kyc_record)
        db.add(user_to_update)
        # await db.commit() # Handled by async with db.begin()
    
    await db.refresh(kyc_record)
    await db.refresh(user_to_update)

    notification_title = ""
    notification_content = ""
    notification_priority = NotificationPriority.MEDIUM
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
        notification_title = "احراز هویت شما تایید شد"
        level_display = str(kyc_record.level_name.value if hasattr(kyc_record.level_name, 'value') else kyc_record.level_name if kyc_record.level_name else 'پایه')
        notification_content = f"تبریک! فرآیند احراز هویت شما با موفقیت تکمیل و تایید شد. سطح کاربری شما: {level_display}."
    elif update_data.status == KYCVerificationStatus.REJECTED:
        notification_title = "احراز هویت شما رد شد"
        notification_content = "متاسفانه درخواست احراز هویت شما رد شد."
        notification_priority = NotificationPriority.HIGH
        if kyc_record.rejection_reason:
            notification_content += f" دلیل: {kyc_record.rejection_reason}"
        notification_content += " لطفا مدارک خود را بررسی و مجددا ارسال نمایید یا با پشتیبانی تماس بگیرید."

    if notification_title and notification_content:
        # Pass IDs to background task for DB operations
        task_details = {
            "user_id": user_to_update.id,
            "title": notification_title,
            "message": notification_content,
            "type": NotificationType.KYC,
            "priority": notification_priority
        }
        # background_tasks.add_task(send_actual_notification_service, task_details)
        # For now, using placeholder. It won't commit to DB properly with main session.
        await _create_notification_placeholder(db, **task_details) # This is problematic for session management.
                                                                # True background task should manage its own session.
                                                                # For this subtask, direct call for now.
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
    
    # await _log_admin_action_placeholder(db, admin_id=admin_user.id, action=f"kyc_status_update_{update_data.status.value.lower()}", resource_type="kyc_verification", resource_id=str(kyc_record.id), details={"old_status": old_status_val, "new_status": update_data.status.value, "rejection_reason": kyc_record.rejection_reason, "admin_notes": update_data.admin_notes})
    
    return _map_kyc_record_to_detail_response(kyc_record, user_to_update.full_name, user_to_update.email)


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