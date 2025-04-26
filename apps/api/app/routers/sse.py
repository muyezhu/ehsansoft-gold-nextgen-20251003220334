"""
Server-Sent Events (SSE) router for real-time updates.
Provides endpoints for subscribing to SSE channels, including the admin order feed.
"""
import logging
from typing import Dict, Any, Optional
from fastapi import APIRouter, Depends, Request, HTTPException, status, Query
from starlette.responses import StreamingResponse

from app.models.user import User
from app.services.auth import get_current_user
from app.services.sse import sse_manager

# Configure logger
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(
    prefix="/sse",
    tags=["sse"],
    responses={
        401: {"description": "Unauthorized"},
        403: {"description": "Forbidden"}
    }
)


@router.get("/admin/orders")
async def admin_order_feed(
    request: Request,
    client_id: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user)
):
    """
    Subscribe to the real-time order feed for administrators.
    Returns a Server-Sent Events (SSE) stream with order events.
    
    Events:
    - `order_created`: Sent when a new order is created
    - `order_updated`: Sent when an order status changes
    - `order_completed`: Sent when an order is completed
    """
    # Check if user is an admin
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access admin order feed"
        )
    
    channel = "admin:orders"
    return await sse_manager.subscribe(request, channel, client_id)


@router.get("/stats")
async def sse_stats(
    channel: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user)
):
    """
    Get statistics about active SSE connections.
    Requires admin privileges.
    
    Args:
        channel: Optional channel to filter by
        
    Returns:
        Connection statistics for the specified channel or all channels
    """
    # Check if user is an admin
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access SSE stats"
        )
    
    connection_counts = sse_manager.get_connection_count(channel)
    total_connections = sum(connection_counts.values())
    
    return {
        "total_connections": total_connections,
        "channels": connection_counts
    } 