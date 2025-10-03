"""
Notification service using Redis Streams for real-time notifications
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException, Query, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import json
import uuid
import asyncio
import logging
from datetime import datetime
import redis.asyncio as redis
import jwt
from starlette.responses import StreamingResponse

from app.core.config import settings
from app.models import Notification
from app.core.rate_limit import rate_limit

# Setup logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(prefix="/notifications", tags=["notifications"])

# Redis connection pool
redis_pool = None

async def get_redis_pool():
    """Get or create Redis connection pool."""
    global redis_pool
    if redis_pool is None:
        redis_pool = redis.ConnectionPool.from_url(
            f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}",
            encoding="utf-8", 
            decode_responses=True
        )
    return redis_pool

async def get_redis_conn():
    """Get Redis connection from pool."""
    pool = await get_redis_pool()
    return redis.Redis(connection_pool=pool)

async def get_user_id_from_token(token: str) -> str:
    """Extract user_id from JWT token."""
    try:
        payload = jwt.decode(
            token, 
            settings.JWT_SECRET_KEY, 
            algorithms=[settings.JWT_ALGORITHM]
        )
        return payload.get("sub")
    except jwt.PyJWTError as e:
        logger.error(f"JWT validation error: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid token")

class NotificationCreate(BaseModel):
    """Schema for creating a notification."""
    title: str
    message: str
    type: str = Field(..., description="One of: info, success, warning, price, order")
    user_id: str
    action_url: Optional[str] = None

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
    notifications: List[NotificationResponse]
    total: int
    unread: int

@router.get("", response_model=NotificationsResponse)
async def get_notifications(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    limit: int = 10,
    offset: int = 0,
    unread_only: bool = False,
    _: None = Depends(rate_limit(max_requests=20, period=60))
):
    """
    Get notifications for the authenticated user.
    Can filter to show only unread notifications.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Query filters
    filters = {"user_id": user_id}
    if unread_only:
        filters["read"] = False
    
    # Get total count
    total = await Notification.filter(**filters).count()
    
    # Get unread count
    unread = await Notification.filter(user_id=user_id, read=False).count()
    
    # Get notifications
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

async def send_user_notification(
    user_id: str,
    title: str,
    message: str,
    type: str,
    action_url: Optional[str] = None
):
    """
    Creates a notification, saves it to the database, and publishes it to Redis.
    """
    # Create notification in database
    db_notification = await Notification.create(
        id=uuid.uuid4(),
        user_id=user_id,
        title=title,
        message=message,
        type=type,
        read=False,
        action_url=action_url
    )

    # Publish to Redis stream
    redis_conn = await get_redis_conn()
    stream_key = f"notifications:{user_id}"
    notification_data = {
        "id": str(db_notification.id),
        "title": title,
        "message": message,
        "type": type,
        "created_at": datetime.now().isoformat(),
        "action_url": action_url
    }

    await redis_conn.xadd(
        stream_key,
        {"data": json.dumps(notification_data)},
        maxlen=100  # Keep only the last 100 messages in the stream
    )
    
    return db_notification


@router.post("", status_code=201)
async def create_notification(
    notification: NotificationCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Create a new notification and publish to Redis Stream.
    This endpoint is typically called by internal services.
    """
    # Verify admin or service account token
    await get_user_id_from_token(credentials.credentials)

    db_notification = await send_user_notification(
        user_id=notification.user_id,
        title=notification.title,
        message=notification.message,
        type=notification.type,
        action_url=notification.action_url
    )

    return {"id": str(db_notification.id)}

@router.put("/{notification_id}/read")
async def mark_as_read(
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

@router.put("/read-all")
async def mark_all_as_read(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Mark all notifications as read for the user."""
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Update all unread notifications for the user
    updated_count = await Notification.filter(user_id=user_id, read=False).update(read=True)
    
    return {"success": True, "updated_count": updated_count}

@router.delete("/{notification_id}")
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

@router.websocket("/stream")
async def notifications_websocket(ws: WebSocket, token: str = Query(...)):
    """
    WebSocket endpoint for real-time notifications.
    Requires a valid JWT token as a query parameter.
    """
    await ws.accept()
    
    try:
        # Validate token and get user ID
        user_id = await get_user_id_from_token(token)
        
        # Connect to Redis
        redis_conn = await get_redis_conn()
        stream_key = f"notifications:{user_id}"
        
        # Get the last ID ($ means we only want new messages from now)
        last_id = "$"
        
        # Send initial unread count
        unread_count = await Notification.filter(user_id=user_id, read=False).count()
        await ws.send_json({"type": "unread_count", "count": unread_count})
        
        # Listen for new notifications
        while True:
            # Read from the stream
            # The block parameter means wait for the specified milliseconds for new messages
            streams = await redis_conn.xread(
                streams={stream_key: last_id},
                count=5,
                block=5000  # Wait for 5 seconds
            )
            
            if streams:
                # Process new messages
                for stream_name, messages in streams:
                    for message_id, fields in messages:
                        # Update the last ID
                        last_id = message_id
                        
                        # Extract and send the notification data
                        if b'data' in fields:
                            data = json.loads(fields[b'data'])
                            await ws.send_json({"type": "notification", "data": data})
            
            # Send heartbeat periodically to keep connection alive
            await ws.send_json({"type": "heartbeat"})
            
    except WebSocketDisconnect:
        logger.info(f"WebSocket client {user_id} disconnected")
    except HTTPException as e:
        logger.error(f"Authentication error: {str(e)}")
        await ws.close(code=4001, reason="Unauthorized")
    except Exception as e:
        logger.error(f"WebSocket error: {str(e)}")
        await ws.close(code=1011, reason="Server error")
    finally:
        # Clean up resources
        if 'redis_conn' in locals():
            await redis_conn.close()

@router.get("/sse")
async def sse_notifications(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """
    Server-Sent Events (SSE) endpoint for real-time notifications.
    Provides a stream of events when new notifications are available.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    async def event_generator():
        # Connect to Redis
        redis_conn = await get_redis_conn()
        stream_key = f"notifications:{user_id}"
        
        # Get the last ID ($ means we only want new messages from now)
        last_id = "$"
        
        # Send initial event with unread count
        unread_count = await Notification.filter(user_id=user_id, read=False).count()
        yield f"event: unread_count\ndata: {json.dumps({'count': unread_count})}\n\n"
        
        # Keep connection alive until client disconnects
        while True:
            if await request.is_disconnected():
                break
                
            try:
                # Read from the stream with a blocking call
                streams = await redis_conn.xread(
                    streams={stream_key: last_id},
                    count=1,
                    block=5000  # Wait for 5 seconds
                )
                
                if streams:  # New notifications
                    for stream_name, messages in streams:
                        for message_id, data in messages:
                            # Update last_id for next iteration
                            last_id = message_id
                            
                            # Extract notification data
                            notification_data = json.loads(data[b'data'])
                            
                            # Send notification event
                            yield f"event: notification\ndata: {json.dumps(notification_data)}\n\n"
                            
                            # Also send updated unread count
                            unread_count = await Notification.filter(user_id=user_id, read=False).count()
                            yield f"event: unread_count\ndata: {json.dumps({'count': unread_count})}\n\n"
                else:
                    # No new notifications, send a keep-alive comment
                    yield f": keepalive {datetime.now().isoformat()}\n\n"
            
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in SSE stream: {str(e)}")
                yield f"event: error\ndata: {json.dumps({'message': 'An error occurred'})}\n\n"
                await asyncio.sleep(1)  # Avoid tight loop in case of persistent errors
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"  # Disable buffering for Nginx
        }
    ) 