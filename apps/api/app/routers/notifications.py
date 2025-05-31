import math
from typing import List, Optional, Any
from datetime import datetime, timezone
import uuid # Not needed if notification ID is int

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field as PydanticField # Alias Field to avoid conflict with SQLModel Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, func

from app.models.user import User
from app.models.notification import Notification, NotificationType # Use existing Notification model
from app.services.auth import get_current_user
from app.database.session import get_db


# Pydantic Models for API responses
class NotificationResponse(BaseModel): # Renamed from subtask's NotificationResponse to avoid conflict if it was a SQLModel
    id: int # Changed from uuid.UUID to int based on model
    user_id: int
    type: NotificationType # Use the enum from the model
    title: str
    message: str # Mapping 'content' from model to 'message' for frontend
    read: bool = PydanticField(alias="isRead") # Alias for frontend consistency
    data: Optional[Dict[str, Any]] = None
    priority: str # Will be NotificationPriority enum, Pydantic handles serialization
    created_at: datetime
    # updated_at: datetime # Optional, depending on frontend needs

    class Config:
        orm_mode = True
        allow_population_by_field_name = True # To allow 'isRead' alias
        json_encoders = {
            datetime: lambda dt: dt.replace(tzinfo=timezone.utc).isoformat()
        }


class NotificationListResponseAPI(BaseModel): # Renamed from subtask's NotificationListResponse
    notifications: List[NotificationResponse]
    total_count: int
    current_page: int
    page_size: int
    total_pages: int


class SuccessResponseAPI(BaseModel): # Renamed from subtask's SuccessResponse
    success: bool
    message: Optional[str] = None


router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"],
    responses={404: {"description": "Not found"}}
)

@router.get("", response_model=NotificationListResponseAPI)
async def list_notifications(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Items per page"),
    read_status: Optional[bool] = Query(None, alias="read", description="Filter by read status (true/false)")
):
    """
    Retrieve a list of notifications for the authenticated user.
    Supports pagination and filtering by read status.
    """
    stmt = select(Notification).where(Notification.user_id == current_user.id)

    if read_status is not None:
        stmt = stmt.where(Notification.is_read == read_status) # Model uses is_read

    # Count total items matching filters
    count_stmt = select(func.count(Notification.id)).select_from(
        stmt.order_by(None).subquery(name="filtered_notifications_for_count")
    )
    total_count_result = await db.execute(count_stmt)
    total_count = total_count_result.scalar_one_or(0)

    # Apply ordering and pagination
    stmt = stmt.order_by(Notification.created_at.desc())
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)

    result = await db.execute(stmt)
    db_notifications = result.scalars().all()

    # Map DB models to Pydantic response models
    response_notifications = [
        NotificationResponse(
            id=n.id,
            user_id=n.user_id,
            type=n.type,
            title=n.title,
            message=n.content, # Map content to message
            isRead=n.is_read, # Use alias 'isRead'
            data=n.metadata,  # Map metadata to data
            priority=n.priority,
            created_at=n.created_at
        ) for n in db_notifications
    ]

    total_pages = math.ceil(total_count / page_size) if total_count > 0 else 0

    return NotificationListResponseAPI(
        notifications=response_notifications,
        total_count=total_count,
        current_page=page,
        page_size=page_size,
        total_pages=total_pages,
    )

@router.post("/{notification_id}/read", response_model=SuccessResponseAPI)
async def mark_one_notification_as_read(
    notification_id: int, # Changed from uuid.UUID to int
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Mark a specific notification as read for the authenticated user.
    """
    stmt = (
        update(Notification)
        .where(Notification.id == notification_id)
        .where(Notification.user_id == current_user.id)
        .where(Notification.is_read == False) # Model uses is_read
        .values(is_read=True, updated_at=datetime.now(timezone.utc))
    )
    result = await db.execute(stmt)

    if result.rowcount == 0:
        # Check if the notification exists and belongs to the user to give a more specific error
        check_stmt = select(Notification).where(Notification.id == notification_id, Notification.user_id == current_user.id)
        existing_notification = (await db.execute(check_stmt)).scalar_one_or_none()
        if not existing_notification:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
        # If it exists but rowcount is 0, it was already read
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Notification already marked as read.")

    await db.commit()
    return SuccessResponseAPI(success=True, message="Notification marked as read")

@router.post("/mark-all-read", response_model=SuccessResponseAPI)
async def mark_all_user_notifications_as_read(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Mark all unread notifications as read for the authenticated user.
    """
    stmt = (
        update(Notification)
        .where(Notification.user_id == current_user.id)
        .where(Notification.is_read == False) # Model uses is_read
        .values(is_read=True, updated_at=datetime.now(timezone.utc))
    )
    # We don't strictly need rowcount here unless we want to report "X notifications marked as read"
    await db.execute(stmt)
    await db.commit()

    return SuccessResponseAPI(success=True, message="All unread notifications marked as read")
