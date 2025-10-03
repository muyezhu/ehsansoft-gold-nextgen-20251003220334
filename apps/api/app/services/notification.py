"""
Notification service for creating and managing user notifications.

This module provides functions to create and send notifications to users,
storing them in the database and optionally pushing them via WebSocket.
"""
import json
import uuid
import logging
from datetime import datetime
from typing import Dict, Any, Optional
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.notification import Notification, NotificationType, NotificationPriority
from app.models.user import User
from app.core.redis import get_redis_client
import redis.asyncio as redis

logger = logging.getLogger(__name__)


async def get_redis_conn():
    """Get Redis connection (compatibility function for existing code)."""
    return await get_redis_client()


async def send_notification(
    user_id: str,
    title: str,
    message: str,
    type: str = "info",
    priority: str = "medium",
    reference_id: Optional[str] = None,
    reference_type: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None,
    action_url: Optional[str] = None,
    data: Optional[Dict[str, Any]] = None,
    db: Optional[AsyncSession] = None
) -> Optional[Notification]:
    """
    Send a notification to a user by creating it in the database and optionally pushing via WebSocket.
    
    Args:
        user_id: ID of the user to notify
        title: Notification title
        message: Notification message/content
        type: Type of notification (system, transaction, security, marketing, kyc, price_alert, admin, news)
        priority: Priority level (low, medium, high, urgent)
        reference_id: Optional ID of related entity
        reference_type: Optional type of related entity
        metadata: Optional additional data
        action_url: Optional URL for action
        data: Optional data dict (legacy parameter, will be added to metadata)
        db: Optional database session (if not provided, one will be created)
        
    Returns:
        Created Notification object or None if error
    """
    try:
        # Handle database session
        session_created = False
        if db is None:
            from app.core.db import get_async_db
            async with get_async_db() as new_db:
                session_created = True
                db = new_db
                return await _create_notification(
                    db, user_id, title, message, type, priority,
                    reference_id, reference_type, metadata, action_url, data
                )
        else:
            return await _create_notification(
                db, user_id, title, message, type, priority,
                reference_id, reference_type, metadata, action_url, data
            )
    except Exception as e:
        logger.error(f"Error sending notification to user {user_id}: {str(e)}")
        return None


async def _create_notification(
    db: AsyncSession,
    user_id: str,
    title: str,
    message: str,
    type: str,
    priority: str,
    reference_id: Optional[str],
    reference_type: Optional[str],
    metadata: Optional[Dict[str, Any]],
    action_url: Optional[str],
    data: Optional[Dict[str, Any]]
) -> Optional[Notification]:
    """Internal function to create notification with provided session."""
    try:
        # Convert user_id to integer if it's a string
        try:
            user_id_int = int(user_id)
        except (ValueError, TypeError):
            logger.error(f"Invalid user_id: {user_id}")
            return None
        
        # Validate and convert notification type
        notification_type = type
        if type == "info":
            notification_type = NotificationType.SYSTEM
        elif type == "success":
            notification_type = NotificationType.TRANSACTION
        elif type == "warning" or type == "error":
            notification_type = NotificationType.SECURITY
        elif type == "KYC" or type == "kyc":
            notification_type = NotificationType.KYC
        elif type == "order":
            notification_type = NotificationType.TRANSACTION
        elif type == "price":
            notification_type = NotificationType.PRICE_ALERT
        elif type not in [t.value for t in NotificationType]:
            notification_type = NotificationType.SYSTEM
        
        # Validate and convert priority
        notification_priority = priority
        if priority not in [p.value for p in NotificationPriority]:
            notification_priority = NotificationPriority.MEDIUM
        
        # Merge data into metadata if provided
        combined_metadata = metadata or {}
        if data:
            combined_metadata.update(data)
        if action_url:
            combined_metadata["action_url"] = action_url
        
        # Create notification in database
        notification = Notification(
            user_id=user_id_int,
            title=title,
            content=message,  # Note: model uses 'content' not 'message'
            type=notification_type,
            priority=notification_priority,
            reference_id=reference_id,
            reference_type=reference_type,
            metadata=combined_metadata if combined_metadata else None,
            is_read=False,
            is_archived=False
        )
        
        db.add(notification)
        await db.commit()
        await db.refresh(notification)
        
        logger.info(f"Created notification {notification.id} for user {user_id}")
        
        # Publish to Redis for real-time updates (optional)
        await publish_notification_to_redis(
            user_id=str(user_id_int),
            notification_id=notification.id,
            title=title,
            message=message,
            type=type,
            metadata=combined_metadata
        )
        
        return notification
        
    except Exception as e:
        logger.error(f"Error creating notification for user {user_id}: {str(e)}")
        if hasattr(db, 'rollback'):
            await db.rollback()
        return None


async def publish_notification_to_redis(
    user_id: str,
    notification_id: int,
    title: str,
    message: str,
    type: str,
    metadata: Optional[Dict[str, Any]] = None
) -> bool:
    """
    Publish notification to Redis for real-time WebSocket delivery.
    
    Args:
        user_id: User ID
        notification_id: Notification ID
        title: Notification title
        message: Notification message
        type: Notification type
        metadata: Optional metadata
        
    Returns:
        True if published successfully, False otherwise
    """
    try:
        redis_client = await get_redis_client()
        
        # Prepare notification data for Redis
        notification_data = {
            "id": str(notification_id),
            "title": title,
            "message": message,
            "type": type,
            "created_at": datetime.utcnow().isoformat(),
            "metadata": metadata
        }
        
        # Publish to user's notification channel
        channel = f"notifications:{user_id}"
        await redis_client.publish(channel, json.dumps(notification_data))
        
        # Also add to Redis stream for durability
        stream_key = f"notification_stream:{user_id}"
        await redis_client.xadd(
            stream_key,
            {"data": json.dumps(notification_data)},
            maxlen=100  # Keep last 100 notifications in stream
        )
        
        logger.debug(f"Published notification {notification_id} to Redis for user {user_id}")
        return True
        
    except Exception as e:
        logger.error(f"Error publishing notification to Redis: {str(e)}")
        return False


async def create_notification(
    user_id: str,
    title: str,
    message: str,
    type: str = "info",
    priority: str = "medium",
    reference_id: Optional[str] = None,
    reference_type: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None,
    action_url: Optional[str] = None,
    db: Optional[AsyncSession] = None
) -> Optional[Notification]:
    """
    Create a notification (alias for send_notification for backwards compatibility).
    
    This function is called from admin/kyc.py and other places.
    """
    return await send_notification(
        user_id=user_id,
        title=title,
        message=message,
        type=type,
        priority=priority,
        reference_id=reference_id,
        reference_type=reference_type,
        metadata=metadata,
        action_url=action_url,
        db=db
    )


async def mark_notification_read(
    notification_id: int,
    user_id: int,
    db: AsyncSession
) -> bool:
    """
    Mark a notification as read.
    
    Args:
        notification_id: ID of the notification
        user_id: ID of the user (for verification)
        db: Database session
        
    Returns:
        True if marked successfully, False otherwise
    """
    try:
        # Get the notification
        result = await db.execute(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == user_id
            )
        )
        notification = result.scalar_one_or_none()
        
        if not notification:
            logger.error(f"Notification {notification_id} not found for user {user_id}")
            return False
        
        # Mark as read
        notification.is_read = True
        notification.updated_at = datetime.utcnow()
        
        await db.commit()
        logger.info(f"Marked notification {notification_id} as read")
        return True
        
    except Exception as e:
        logger.error(f"Error marking notification as read: {str(e)}")
        await db.rollback()
        return False


async def archive_notification(
    notification_id: int,
    user_id: int,
    db: AsyncSession
) -> bool:
    """
    Archive a notification.
    
    Args:
        notification_id: ID of the notification
        user_id: ID of the user (for verification)
        db: Database session
        
    Returns:
        True if archived successfully, False otherwise
    """
    try:
        # Get the notification
        result = await db.execute(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == user_id
            )
        )
        notification = result.scalar_one_or_none()
        
        if not notification:
            logger.error(f"Notification {notification_id} not found for user {user_id}")
            return False
        
        # Archive it
        notification.is_archived = True
        notification.updated_at = datetime.utcnow()
        
        await db.commit()
        logger.info(f"Archived notification {notification_id}")
        return True
        
    except Exception as e:
        logger.error(f"Error archiving notification: {str(e)}")
        await db.rollback()
        return False


# Synchronous version for non-async contexts (if needed)
def send_notification_sync(
    user_id: str,
    title: str,
    message: str,
    type: str = "info",
    priority: str = "medium",
    reference_id: Optional[str] = None,
    reference_type: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None,
    action_url: Optional[str] = None,
    db: Optional[Session] = None
) -> Optional[Notification]:
    """
    Synchronous version of send_notification for non-async contexts.
    
    Note: This is a fallback for legacy code. Prefer async version when possible.
    """
    try:
        # Convert user_id to integer if it's a string
        try:
            user_id_int = int(user_id)
        except (ValueError, TypeError):
            logger.error(f"Invalid user_id: {user_id}")
            return None
        
        # Handle database session
        session_created = False
        if db is None:
            from app.core.db import SessionLocal
            db = SessionLocal()
            session_created = True
        
        # Validate and convert notification type
        notification_type = type
        if type == "info":
            notification_type = NotificationType.SYSTEM
        elif type == "success":
            notification_type = NotificationType.TRANSACTION
        elif type == "warning" or type == "error":
            notification_type = NotificationType.SECURITY
        elif type == "KYC" or type == "kyc":
            notification_type = NotificationType.KYC
        elif type == "order":
            notification_type = NotificationType.TRANSACTION
        elif type == "price":
            notification_type = NotificationType.PRICE_ALERT
        elif type not in [t.value for t in NotificationType]:
            notification_type = NotificationType.SYSTEM
        
        # Validate and convert priority
        notification_priority = priority
        if priority not in [p.value for p in NotificationPriority]:
            notification_priority = NotificationPriority.MEDIUM
        
        # Merge metadata
        combined_metadata = metadata or {}
        if action_url:
            combined_metadata["action_url"] = action_url
        
        # Create notification in database
        notification = Notification(
            user_id=user_id_int,
            title=title,
            content=message,
            type=notification_type,
            priority=notification_priority,
            reference_id=reference_id,
            reference_type=reference_type,
            metadata=combined_metadata if combined_metadata else None,
            is_read=False,
            is_archived=False
        )
        
        db.add(notification)
        db.commit()
        db.refresh(notification)
        
        logger.info(f"Created notification {notification.id} for user {user_id} (sync)")
        
        if session_created:
            db.close()
        
        return notification
        
    except Exception as e:
        logger.error(f"Error creating notification for user {user_id}: {str(e)}")
        if db:
            db.rollback()
            if session_created:
                db.close()
        return None