"""
WebSocket service for real-time data streaming.
Provides endpoints for price updates, notifications, and order status.
"""
import asyncio
import json
import logging
import uuid
from typing import Optional, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.core.config import settings
from app.core.security import decode_jwt_token
from app.core.websocket import websocket_manager
from app.core.redis import RedisChannel, publish_message
from app.core.db import get_db
from app.services.auth import get_current_user, User
from app.services.notification_service import create_notification

# Configure logger
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/ws", tags=["WebSocket"])

# Security scheme for authenticated endpoints
security = HTTPBearer()


@router.websocket("/prices")
async def price_updates(websocket: WebSocket):
    """
    WebSocket endpoint for streaming real-time price updates.
    This is a public endpoint that doesn't require authentication.
    
    The client will receive regular updates with the current gold price 
    and other market data.
    """
    client_id = str(uuid.uuid4())
    channel = RedisChannel.PRICE_UPDATES
    
    # Accept the connection
    await websocket_manager.connect(websocket, client_id, channel)
    
    try:
        # Keep connection alive until client disconnects
        while True:
            # Wait for client message (ping or close)
            try:
                data = await websocket.receive_text()
                
                # Handle ping messages
                if data == "ping":
                    await websocket_manager.send_message({"type": "pong"}, websocket)
                
                # Sleep a bit to prevent CPU overuse
                await asyncio.sleep(0.1)
            except WebSocketDisconnect:
                break
    except Exception as e:
        logger.error(f"Error in price WebSocket: {str(e)}")
    finally:
        # Clean up the connection
        await websocket_manager.disconnect(websocket)


@router.websocket("/notifications")
async def user_notifications(
    websocket: WebSocket,
    token: str = Query(..., description="Authentication token")
):
    """
    WebSocket endpoint for user-specific notifications.
    Requires authentication via a token query parameter.
    
    The client will receive real-time notifications about account 
    activity, order status changes, and system messages.
    """
    # Validate token
    try:
        payload = decode_jwt_token(token)
        user_id = payload.get("sub")
        if not user_id:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    client_id = str(uuid.uuid4())
    channel = await RedisChannel.get_user_channel(user_id)
    
    # Accept the connection
    await websocket_manager.connect(websocket, client_id, channel, user_id=user_id)
    
    try:
        # Send test notification
        test_notification = {
            "type": "notification",
            "title": "Connected",
            "message": "You are now connected to the notification service",
            "level": "info",
            "timestamp": asyncio.get_event_loop().time()
        }
        await websocket_manager.send_message(test_notification, websocket)
        
        # Keep connection alive until client disconnects
        while True:
            try:
                data = await websocket.receive_text()
                
                # Handle ping messages
                if data == "ping":
                    await websocket_manager.send_message({"type": "pong"}, websocket)
                
                # Sleep a bit to prevent CPU overuse
                await asyncio.sleep(0.1)
            except WebSocketDisconnect:
                break
    except Exception as e:
        logger.error(f"Error in notifications WebSocket: {str(e)}")
    finally:
        # Clean up the connection
        await websocket_manager.disconnect(websocket)


@router.websocket("/orders")
async def orders_updates(
    websocket: WebSocket,
    token: str = Query(..., description="Authentication token")
):
    """
    WebSocket endpoint for real-time order updates.
    Requires authentication via a token query parameter.
    
    The client will receive updates about their orders, including
    status changes and execution details.
    """
    # Validate token
    try:
        payload = decode_jwt_token(token)
        user_id = payload.get("sub")
        if not user_id:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    client_id = str(uuid.uuid4())
    channel = RedisChannel.ORDER_UPDATES
    
    # Accept the connection
    await websocket_manager.connect(websocket, client_id, channel, user_id=user_id)
    
    try:
        # Keep connection alive until client disconnects
        while True:
            try:
                data = await websocket.receive_text()
                
                # Handle ping messages
                if data == "ping":
                    await websocket_manager.send_message({"type": "pong"}, websocket)
                
                # Sleep a bit to prevent CPU overuse
                await asyncio.sleep(0.1)
            except WebSocketDisconnect:
                break
    except Exception as e:
        logger.error(f"Error in orders WebSocket: {str(e)}")
    finally:
        # Clean up the connection
        await websocket_manager.disconnect(websocket)


@router.websocket("/system")
async def system_events(
    websocket: WebSocket,
    token: str = Query(..., description="Authentication token")
):
    """
    WebSocket endpoint for system-wide events.
    Requires authentication with admin privileges.
    
    Admins will receive real-time updates about system events,
    including user activities and potential issues.
    """
    # Validate token and check admin privileges
    try:
        payload = decode_jwt_token(token)
        user_id = payload.get("sub")
        is_admin = payload.get("is_admin", False)
        
        if not user_id or not is_admin:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    client_id = str(uuid.uuid4())
    channel = RedisChannel.SYSTEM_EVENTS
    
    # Accept the connection
    await websocket_manager.connect(websocket, client_id, channel, user_id=user_id)
    
    try:
        # Send connection message
        await websocket_manager.send_message({
            "type": "system",
            "event": "admin_connected",
            "admin_id": user_id,
            "timestamp": asyncio.get_event_loop().time()
        }, websocket)
        
        # Keep connection alive until client disconnects
        while True:
            try:
                data = await websocket.receive_text()
                
                # Handle ping messages
                if data == "ping":
                    await websocket_manager.send_message({"type": "pong"}, websocket)
                
                # Sleep a bit to prevent CPU overuse
                await asyncio.sleep(0.1)
            except WebSocketDisconnect:
                break
    except Exception as e:
        logger.error(f"Error in system WebSocket: {str(e)}")
    finally:
        # Clean up the connection
        await websocket_manager.disconnect(websocket)


# Helper functions for sending notifications
@router.post("/notify/user/{user_id}", status_code=status.HTTP_200_OK)
async def send_user_notification(
    user_id: str,
    notification: Dict[str, Any],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Persist and dispatch a notification for a specific user."""
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to send notifications"
        )

    record = await create_notification(
        db=db,
        user_id=user_id,
        title=notification.get("title", "Notification"),
        message=notification.get("message", ""),
        type=notification.get("type"),
        priority=notification.get("priority"),
        reference_id=notification.get("reference_id"),
        reference_type=notification.get("reference_type"),
        metadata=notification.get("metadata"),
        commit=True,
    )

    payload = {
        "id": str(record.id),
        "title": record.title,
        "message": record.content,
        "type": getattr(record.type, "value", record.type),
        "priority": getattr(record.priority, "value", record.priority),
        "timestamp": notification.get("timestamp") or record.created_at.isoformat(),
        "metadata": record.metadata,
    }

    channel = await RedisChannel.get_user_channel(user_id)
    await publish_message(channel, json.dumps(payload))

    return {"status": "notification sent", "notification_id": str(record.id)}


@router.post("/broadcast", status_code=status.HTTP_200_OK)
async def broadcast_message(
    message: Dict[str, Any],
    channel: str = Query(..., description="The channel to broadcast to"),
    current_user: User = Depends(get_current_user)
):
    """
    Broadcast a message to all clients subscribed to a channel.
    Requires authentication with admin privileges.
    
    Args:
        message: The message data to broadcast
        channel: The channel to broadcast to
    """
    # Check admin privileges
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to broadcast messages"
        )
    
    # Add timestamp if not present
    if "timestamp" not in message:
        message["timestamp"] = asyncio.get_event_loop().time()
    
    # Publish to Redis
    json_message = json.dumps(message)
    await publish_message(channel, json_message)
    
    return {"status": "message broadcast"} 