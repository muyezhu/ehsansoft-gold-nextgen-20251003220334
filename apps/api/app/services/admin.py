"""
Admin service endpoints for platform management
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Response, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import Dict, Any, Optional, List, Literal
import json
import logging
import asyncio
from datetime import datetime, timedelta
import uuid

from app.core.config import settings
from app.models.user import User
from app.auth.dependencies import get_current_admin_user
from app.core.redis import get_redis_client
from app.database import get_session

# Setup logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()
router = APIRouter(prefix="/admin", tags=["admin"])

# Trading control models
class TradingStatusResponse(BaseModel):
    is_paused: bool
    paused_at: Optional[str] = None
    paused_by: Optional[str] = None
    reason: Optional[str] = None
    auto_resume_at: Optional[str] = None
    restriction_level: Optional[str] = "full"  # "full", "amount_limited", "read_only"
    max_order_amount: Optional[float] = None

class TradingStatusUpdate(BaseModel):
    is_paused: bool
    reason: Optional[str] = None
    auto_resume_at: Optional[str] = None
    restriction_level: Optional[str] = "full"
    max_order_amount: Optional[float] = None

class TradingPauseAuditLog(BaseModel):
    id: str
    action: str  # "paused" or "resumed"
    timestamp: str
    admin_id: str
    admin_email: Optional[str] = None
    reason: Optional[str] = None
    restriction_level: Optional[str] = None
    auto_resume_at: Optional[str] = None

class TradingAuditLogResponse(BaseModel):
    logs: List[TradingPauseAuditLog]
    total: int

# Redis keys
TRADING_STATUS_KEY = "platform:trading:status"
TRADING_AUDIT_LOG_KEY = "platform:trading:audit_log"

# Background task to automatically resume trading
async def auto_resume_trading_task():
    """Background task that checks for and applies auto-resume of trading"""
    while True:
        try:
            # Sleep first to avoid immediate checking
            await asyncio.sleep(60)  # Check every minute
            
            # Get Redis client
            redis_client = await get_redis_client()
            
            # Get current trading status
            status_data = await redis_client.get(TRADING_STATUS_KEY)
            if not status_data:
                continue
                
            status = json.loads(status_data)
            
            # Check if trading is paused and has auto-resume set
            if status.get("is_paused", False) and status.get("auto_resume_at"):
                auto_resume_at = datetime.fromisoformat(status["auto_resume_at"])
                
                # If it's time to auto-resume
                if datetime.now() >= auto_resume_at:
                    logger.info(f"Auto-resuming trading at {datetime.now().isoformat()}")
                    
                    # Update status to resumed
                    status["is_paused"] = False
                    status["auto_resume_at"] = None
                    
                    # Save to Redis
                    await redis_client.set(
                        TRADING_STATUS_KEY,
                        json.dumps(status)
                    )
                    
                    # Log the auto-resume event
                    audit_log = {
                        "id": str(uuid.uuid4()),
                        "action": "resumed",
                        "timestamp": datetime.now().isoformat(),
                        "admin_id": "system",
                        "admin_email": "system@melligold.com",
                        "reason": "Auto-resumed based on scheduled time",
                        "restriction_level": None,
                        "auto_resume_at": None
                    }
                    
                    await redis_client.lpush(
                        TRADING_AUDIT_LOG_KEY,
                        json.dumps(audit_log)
                    )
                    
                    # Ensure the audit log doesn't grow too large
                    await redis_client.ltrim(TRADING_AUDIT_LOG_KEY, 0, 999)  # Keep last 1000 entries
                    
                    # Publish notification event (administrators will be notified)
                    notification_channel = "notifications:admin"
                    notification_data = {
                        "type": "trading_resumed",
                        "title": "Trading Automatically Resumed",
                        "message": "Trading has been automatically resumed based on the scheduled time.",
                        "timestamp": datetime.now().isoformat(),
                    }
                    
                    await redis_client.publish(
                        notification_channel,
                        json.dumps(notification_data)
                    )
        except Exception as e:
            logger.error(f"Error in auto-resume trading task: {str(e)}")
            # Keep the task running even if there's an error
            await asyncio.sleep(60)

@router.get("/trading/status", response_model=TradingStatusResponse)
async def get_trading_status(
    current_admin: User = Depends(get_current_admin_user)
):
    """
    Get the current trading status (paused/active).
    Only accessible by admin users.
    """
    redis_client = await get_redis_client()
    
    # Get trading status from Redis
    status_data = await redis_client.get(TRADING_STATUS_KEY)
    
    if not status_data:
        # Default status if not set
        return TradingStatusResponse(is_paused=False)
    
    # Parse status data
    status = json.loads(status_data)
    
    return TradingStatusResponse(**status)

@router.post("/trading/status", response_model=TradingStatusResponse)
async def update_trading_status(
    status_update: TradingStatusUpdate,
    background_tasks: BackgroundTasks,
    current_admin: User = Depends(get_current_admin_user)
):
    """
    Update the trading status (pause/resume trading).
    Only accessible by admin users.
    """
    redis_client = await get_redis_client()
    
    # Prepare status data
    status_data = {
        "is_paused": status_update.is_paused,
        "reason": status_update.reason,
        "restriction_level": status_update.restriction_level,
        "max_order_amount": status_update.max_order_amount,
        "auto_resume_at": status_update.auto_resume_at,
    }
    
    # Create audit log entry
    action = "paused" if status_update.is_paused else "resumed"
    
    audit_log = {
        "id": str(uuid.uuid4()),
        "action": action,
        "timestamp": datetime.now().isoformat(),
        "admin_id": current_admin.id,
        "admin_email": current_admin.email,
        "reason": status_update.reason,
        "restriction_level": status_update.restriction_level,
        "auto_resume_at": status_update.auto_resume_at,
    }
    
    if status_update.is_paused:
        status_data["paused_at"] = datetime.now().isoformat()
        status_data["paused_by"] = current_admin.id
        
        # Log when trading is paused
        log_message = (
            f"Trading {action} by admin {current_admin.id} at {status_data['paused_at']}. "
            f"Reason: {status_update.reason or 'No reason provided'}. "
            f"Restriction level: {status_update.restriction_level}. "
        )
        
        if status_update.auto_resume_at:
            log_message += f"Auto-resume scheduled for: {status_update.auto_resume_at}"
            
        logger.warning(log_message)
        
        # Send administrative alert
        background_tasks.add_task(send_admin_alert, "Trading Paused", log_message)
    else:
        # Log when trading is resumed
        logger.info(
            f"Trading resumed by admin {current_admin.id} at {datetime.now().isoformat()}"
        )
        
        # Clear auto-resume if trading is manually resumed
        status_data["auto_resume_at"] = None
        
        # Send administrative alert
        background_tasks.add_task(send_admin_alert, "Trading Resumed", 
                                  f"Trading has been resumed by admin {current_admin.email}")
    
    # Save status to Redis
    await redis_client.set(
        TRADING_STATUS_KEY,
        json.dumps(status_data)
    )
    
    # Add to audit log
    await redis_client.lpush(
        TRADING_AUDIT_LOG_KEY,
        json.dumps(audit_log)
    )
    
    # Ensure the audit log doesn't grow too large
    await redis_client.ltrim(TRADING_AUDIT_LOG_KEY, 0, 999)  # Keep last 1000 entries
    
    return TradingStatusResponse(**status_data)

@router.get("/trading/audit-log", response_model=TradingAuditLogResponse)
async def get_trading_audit_log(
    limit: int = 50,
    offset: int = 0,
    action_filter: Optional[str] = None,  # "paused" or "resumed"
    current_admin: User = Depends(get_current_admin_user)
):
    """
    Get the audit log of trading pause/resume events.
    Only accessible by admin users.
    """
    redis_client = await get_redis_client()
    
    # Get total count of audit log entries
    total = await redis_client.llen(TRADING_AUDIT_LOG_KEY)
    
    # Get audit log entries with pagination
    log_entries = await redis_client.lrange(TRADING_AUDIT_LOG_KEY, offset, offset + limit - 1)
    
    # Parse log entries
    logs = []
    for entry in log_entries:
        log_data = json.loads(entry)
        
        # Apply action filter if specified
        if action_filter and log_data.get("action") != action_filter:
            continue
            
        logs.append(TradingPauseAuditLog(**log_data))
    
    return TradingAuditLogResponse(logs=logs, total=total)

async def send_admin_alert(title: str, message: str):
    """Send alert to administrators about trading status changes"""
    try:
        # Get Redis client
        redis_client = await get_redis_client()
        
        # Publish notification event (administrators will be notified)
        notification_channel = "notifications:admin"
        notification_data = {
            "type": "trading_status_change",
            "title": title,
            "message": message,
            "timestamp": datetime.now().isoformat(),
        }
        
        await redis_client.publish(
            notification_channel,
            json.dumps(notification_data)
        )
        
        # In a real implementation, this would also send emails/SMS
        # to designated administrators
        
        logger.info(f"Admin alert sent: {title}")
    except Exception as e:
        logger.error(f"Error sending admin alert: {str(e)}")

# Start the auto-resume task when the service starts
@router.on_event("startup")
async def start_auto_resume_task():
    asyncio.create_task(auto_resume_trading_task()) 