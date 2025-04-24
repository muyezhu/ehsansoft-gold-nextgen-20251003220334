from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from pydantic import BaseModel
import logging

from app.services.notifications import get_user_id_from_token
from app.models import Notification

# Setup logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(prefix='/customer/notifications')

class NotificationResponse(BaseModel):
    """Schema for notification response."""
    id: str
    title: str
    message: str
    type: str
    read: bool
    created_at: str
    action_url: Optional[str] = None

class NotificationsResponse(BaseModel):
    """Schema for multiple notifications."""
    notifications: list[NotificationResponse]
    total: int
    unread: int

@router.get('/', response_model=NotificationsResponse)
async def get_notifications(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    limit: int = Query(10, ge=1, le=100),
    offset: int = Query(0, ge=0),
    unread_only: bool = Query(False)
):
    """
    Get notifications for the authenticated user.
    Can filter to show only unread notifications.
    """
    try:
        user_id = await get_user_id_from_token(credentials.credentials)
        
        # Query filters
        filters = {"user_id": user_id}
        if unread_only:
            filters["read"] = False
        
        # Get total count
        total = await Notification.filter(**filters).count()
        
        # Get unread count
        unread = await Notification.filter(user_id=user_id, read=False).count()
        
        # Get notifications with pagination
        notifications = await Notification.filter(**filters).order_by("-created_at").offset(offset).limit(limit).all()
        
        result = [
            NotificationResponse(
                id=str(notification.id),
                title=notification.title,
                message=notification.message,
                type=notification.type,
                read=notification.read,
                created_at=notification.created_at.isoformat(),
                action_url=notification.action_url
            )
            for notification in notifications
        ]
        
        return NotificationsResponse(
            notifications=result,
            total=total,
            unread=unread
        )
    except Exception as e:
        logger.error(f"Error fetching notifications: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch notifications: {str(e)}")

@router.put('/{notification_id}/read')
async def mark_notification_read(
    notification_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Mark a notification as read."""
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Find notification
    notification = await Notification.filter(id=notification_id, user_id=user_id).first()
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    # Mark as read
    notification.read = True
    await notification.save()
    
    return {"success": True}

@router.put('/read-all')
async def mark_all_read(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Mark all notifications as read for the user."""
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Update all unread notifications for the user
    updated_count = await Notification.filter(user_id=user_id, read=False).update(read=True)
    
    return {"success": True, "updated_count": updated_count}

@router.delete('/{notification_id}')
async def delete_notification(
    notification_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Delete a notification."""
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Find and delete notification
    deleted_count = await Notification.filter(id=notification_id, user_id=user_id).delete()
    if deleted_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    return {"success": True}
