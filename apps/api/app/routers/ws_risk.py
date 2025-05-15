"""
WebSocket endpoint for risk monitoring.

This module provides real-time risk alerts to admin clients.
"""
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect, Query, status, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.sse_manager import SSEManager

router = APIRouter(prefix="/ws")
risk_manager = SSEManager()

# Risk alert types and severities
class AlertType:
    LARGE_WITHDRAWAL = "large_withdrawal"
    PRICE_FEED_GAP = "price_feed_gap"
    FAILED_TRANSACTION = "failed_transaction"
    SUSPICIOUS_ACTIVITY = "suspicious_activity"

class AlertSeverity:
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class AlertStatus:
    NEW = "new"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"

# Pydantic models for risk alerts
class AlertDetails(BaseModel):
    userId: Optional[str] = None
    userName: Optional[str] = None
    amount: Optional[float] = None
    currency: Optional[str] = None
    transactionId: Optional[str] = None
    duration: Optional[int] = None

class RiskAlert(BaseModel):
    id: str
    type: str
    severity: str
    timestamp: datetime
    message: str
    details: AlertDetails
    status: str

@router.websocket("/risk")
async def websocket_risk(
    websocket: WebSocket,
    db: AsyncSession = Depends(get_db)
):
    """
    WebSocket endpoint for risk monitoring.
    Provides real-time updates on risk events to admin users.
    """
    # Accept the connection first
    await websocket.accept()
    
    # Get user from cookie/token in header
    user = None
    try:
        token = websocket.cookies.get("token") or websocket.query_params.get("token")
        if token:
            from app.core.security import decode_jwt
            payload = decode_jwt(token)
            if payload and "sub" in payload:
                user_id = payload["sub"]
                # Query user from database to validate and get role
                stmt = select(User).where(User.id == user_id)
                result = await db.execute(stmt)
                user = result.scalars().first()
    except Exception as e:
        print(f"Error authenticating WebSocket user: {e}")
    
    # Only allow admins to connect
    if not user or user.role != "ADMIN":
        await websocket.send_json({
            "type": "error",
            "message": "Unauthorized: Admin access required"
        })
        await websocket.close()
        return
    
    # Register client
    client_id = f"risk_{user.id}_{datetime.utcnow().timestamp()}"
    risk_manager.add_client("risk", client_id, websocket)
    
    try:
        # Send welcome message
        await websocket.send_json({
            "type": "connection_established",
            "message": "Risk monitoring connected",
            "timestamp": datetime.utcnow().isoformat()
        })
        
        # Handle incoming messages (e.g., acknowledge alerts)
        while True:
            data = await websocket.receive_json()
            
            if data.get("type") == "ping":
                await websocket.send_json({"type": "pong", "timestamp": datetime.utcnow().isoformat()})
            
            elif data.get("type") == "acknowledge":
                # Handle acknowledge message
                alert_id = data.get("alertId")
                if alert_id:
                    # Update alert status in database (would be implemented in production)
                    # Broadcast update to all connected admins
                    await risk_manager.broadcast_to_channel("risk", {
                        "type": "alert_updated",
                        "alertId": alert_id,
                        "status": AlertStatus.ACKNOWLEDGED,
                        "updatedBy": user.id,
                        "timestamp": datetime.utcnow().isoformat()
                    })
            
            elif data.get("type") == "resolve":
                # Handle resolve message
                alert_id = data.get("alertId")
                if alert_id:
                    # Update alert status in database (would be implemented in production)
                    # Broadcast update to all connected admins
                    await risk_manager.broadcast_to_channel("risk", {
                        "type": "alert_updated",
                        "alertId": alert_id,
                        "status": AlertStatus.RESOLVED,
                        "updatedBy": user.id,
                        "timestamp": datetime.utcnow().isoformat()
                    })
    
    except WebSocketDisconnect:
        # Client disconnected
        risk_manager.remove_client("risk", client_id)
    except Exception as e:
        # Handle any errors
        print(f"Error in risk WebSocket: {e}")
        try:
            await websocket.send_json({
                "type": "error",
                "message": "Internal server error",
                "timestamp": datetime.utcnow().isoformat()
            })
        except:
            pass
        risk_manager.remove_client("risk", client_id)

@router.get("/stats/risk")
async def get_risk_connection_stats(
    current_user: User = Depends(get_current_user)
):
    """
    Get statistics about risk WebSocket connections.
    Admin only endpoint.
    """
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access risk stats"
        )
    
    return {
        "connections": risk_manager.get_connection_count("risk"),
        "last_broadcast": risk_manager.get_last_broadcast_time("risk")
    } 