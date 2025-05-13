"""
Security services for MFA and other security features
"""
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Dict, Optional, List, Any
import logging
from sqlmodel import select, or_
from datetime import datetime, timedelta
import ipinfo
import pycountry
import os

from app.auth.auth0 import (
    get_token_data, 
    get_user_id_from_token, 
    get_user_from_token,
    enable_mfa,
    get_user_mfa_status,
    remove_mfa_enrollment
)
from app.core.rate_limit import rate_limit
from app.models import User
from app.models.audit import AuditLog, AuditActionType
from app.services.notifications import create_notification
from app.db.session import get_db

# Setup logging
logger = logging.getLogger(__name__)

# Setup IP info
ipinfo_handler = ipinfo.getHandler(os.getenv("IPINFO_TOKEN"))

# Security scheme
security = HTTPBearer()
router = APIRouter(prefix="/security", tags=["security"])

# Security-related models
class MFAStatus(BaseModel):
    """User's MFA status."""
    is_enrolled: bool
    methods: List[str] = []
    
class MFAEnrollmentResponse(BaseModel):
    """Response for MFA enrollment initiation."""
    ticket: str
    qr_code_url: str
    
class MFARequest(BaseModel):
    """Request to enable/disable MFA."""
    action: str  # "enable" or "disable"
    enrollment_id: Optional[str] = None  # Required for disable

class SecurityActivityItem(BaseModel):
    """Security activity item for a user."""
    type: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    location: Optional[str] = None
    timestamp: datetime
    details: Optional[Dict[str, Any]] = None


@router.get("/mfa/status", response_model=MFAStatus)
async def get_mfa_status(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Get a user's MFA enrollment status.
    """
    token_data = await get_token_data(credentials)
    user_id = get_user_id_from_token(token_data)
    
    try:
        # Get MFA status from Auth0
        status = await get_user_mfa_status(user_id)
        
        return MFAStatus(
            is_enrolled=status["is_enrolled"],
            methods=status["methods"] if status["is_enrolled"] else []
        )
    except Exception as e:
        logger.error(f"Error fetching MFA status: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not fetch MFA status"
        )


@router.post("/mfa", response_model=MFAEnrollmentResponse)
async def manage_mfa(
    request: MFARequest,
    background_tasks: BackgroundTasks,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=5, period=60))
):
    """
    Enable or disable MFA for a user.
    
    If enabling, starts the enrollment process and returns a QR code URL.
    If disabling, removes the specified enrollment.
    """
    token_data = await get_token_data(credentials)
    user_id = get_user_id_from_token(token_data)
    user = await get_user_from_token(token_data)
    
    if request.action == "enable":
        try:
            # Start MFA enrollment
            enrollment = await enable_mfa(user_id)
            
            # Create a notification about the MFA enrollment
            background_tasks.add_task(
                create_notification,
                user_id=str(user.id),
                title="فعال‌سازی احراز هویت دو مرحله‌ای",
                message="فرآیند فعال‌سازی احراز هویت دو مرحله‌ای آغاز شد. لطفا کد QR را با برنامه احراز هویت مانند Google Authenticator اسکن کنید.",
                type="info",
                action_url="/security/mfa"
            )
            
            return MFAEnrollmentResponse(
                ticket=enrollment["ticket"],
                qr_code_url=enrollment["qr_code_uri"]
            )
        except Exception as e:
            logger.error(f"Error enabling MFA: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Could not enable MFA"
            )
            
    elif request.action == "disable":
        if not request.enrollment_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="enrollment_id is required to disable MFA"
            )
            
        try:
            # Remove MFA enrollment
            await remove_mfa_enrollment(user_id, request.enrollment_id)
            
            # Create a notification about the MFA removal
            background_tasks.add_task(
                create_notification,
                user_id=str(user.id),
                title="غیرفعال‌سازی احراز هویت دو مرحله‌ای",
                message="احراز هویت دو مرحله‌ای با موفقیت غیرفعال شد. امنیت حساب شما کاهش یافته است.",
                type="warning",
                action_url="/security/mfa"
            )
            
            # Return empty enrollment (client will handle this as success)
            return MFAEnrollmentResponse(
                ticket="",
                qr_code_url=""
            )
        except Exception as e:
            logger.error(f"Error disabling MFA: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Could not disable MFA"
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid action. Must be 'enable' or 'disable'"
        )


@router.get("/activity", response_model=List[SecurityActivityItem])
async def get_security_activity(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db = Depends(get_db),
    limit: int = 10,
    offset: int = 0,
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Get security-related activity for the user, such as login history,
    password changes, and MFA events.
    
    Fetches real data from the audit log table.
    """
    token_data = await get_token_data(credentials)
    user_id = get_user_id_from_token(token_data)
    
    # Define security-related action types
    security_actions = [
        AuditActionType.LOGIN, 
        AuditActionType.LOGOUT,
        AuditActionType.FAILED_LOGIN,
        AuditActionType.PASSWORD_CHANGE,
        AuditActionType.EMAIL_CHANGE,
        AuditActionType.PERMISSION_CHANGE
    ]
    
    try:
        # Query audit logs for this user with security-related actions
        query = (
            select(AuditLog)
            .where(
                AuditLog.user_id == user_id,
                AuditLog.action.in_(security_actions)
            )
            .order_by(AuditLog.timestamp.desc())
            .offset(offset)
            .limit(limit)
        )
        
        results = await db.execute(query)
        audit_logs = results.all()
        
        # Transform audit logs to security activity items
        activity_items = []
        for log in audit_logs:
            location = None
            if log.ip_address:
                try:
                    # Get location info from IP
                    ip_details = ipinfo_handler.getDetails(log.ip_address)
                    if ip_details.country and ip_details.city:
                        country_name = pycountry.countries.get(alpha_2=ip_details.country).name
                        location = f"{ip_details.city}, {country_name}"
                except Exception as e:
                    logger.warning(f"Error getting location for IP {log.ip_address}: {str(e)}")
            
            activity_items.append(
                SecurityActivityItem(
                    type=log.action.value,
                    ip_address=log.ip_address,
                    user_agent=log.user_agent,
                    location=location,
                    timestamp=log.timestamp,
                    details=log.event_metadata
                )
            )
        
        return activity_items
        
    except Exception as e:
        logger.error(f"Error fetching security activity: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not fetch security activity"
        ) 