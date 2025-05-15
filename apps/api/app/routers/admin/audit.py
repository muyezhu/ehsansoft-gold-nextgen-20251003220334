from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select, desc, or_, and_, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.user import User
from app.auth.admin import get_current_admin_user, admin_permission
from app.utils.admin_audit import AdminAuditLogger


# API response models
class UserInfo(BaseModel):
    id: str
    name: Optional[str] = None
    email: Optional[str] = None


class AuditLogResponse(BaseModel):
    id: str
    timestamp: datetime
    user_id: Optional[str] = None
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    description: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    event_metadata: Optional[Dict[str, Any]] = None
    previous_hash: Optional[str] = None
    hash: str
    user: Optional[UserInfo] = None

    class Config:
        orm_mode = True


class PaginationInfo(BaseModel):
    total: int
    limit: int
    offset: int
    page: int
    total_pages: int


class AuditLogListResponse(BaseModel):
    logs: List[AuditLogResponse]
    pagination: PaginationInfo


# Create router with admin dependency
router = APIRouter(
    prefix="/admin/audit",
    tags=["admin", "audit"],
    dependencies=[Depends(admin_permission("admin:audit"))],  # Require audit permission
    responses={
        403: {"description": "Permission denied"},
        401: {"description": "Unauthorized"}
    },
)


@router.get("", response_model=AuditLogListResponse)
async def get_audit_logs(
    limit: int = Query(20, ge=1, le=100, description="Number of logs to return per page"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    page: int = Query(1, ge=1, description="Page number (overrides offset if provided)"),
    search: Optional[str] = Query(None, description="Search term for filtering logs"),
    resource_type: Optional[str] = Query(None, description="Filter by resource type"),
    action: Optional[str] = Query(None, description="Filter by action type"),
    user_id: Optional[str] = Query(None, description="Filter by user ID"),
    start_date: Optional[datetime] = Query(None, description="Filter logs after this date"),
    end_date: Optional[datetime] = Query(None, description="Filter logs before this date"),
    sort_by: str = Query("timestamp", description="Field to sort by"),
    sort_order: str = Query("desc", description="Sort order (asc or desc)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="audit_logs"))
):
    """
    Retrieve audit logs with filtering and pagination.
    
    This endpoint allows administrators to view the audit trail of system actions
    with comprehensive filtering options.
    """
    try:
        # Calculate offset from page if provided
        if page > 1:
            offset = (page - 1) * limit

        # Build base query
        query = select(AuditLog)
        count_query = select(func.count()).select_from(AuditLog)
        
        # Apply filters
        filters = []
        
        if search:
            filters.append(
                or_(
                    AuditLog.action.ilike(f"%{search}%"),
                    AuditLog.resource_type.ilike(f"%{search}%"),
                    AuditLog.resource_id.ilike(f"%{search}%"),
                    AuditLog.description.ilike(f"%{search}%"),
                    AuditLog.ip_address.ilike(f"%{search}%")
                )
            )
        
        if resource_type:
            filters.append(AuditLog.resource_type == resource_type)
            
        if action:
            filters.append(AuditLog.action == action)
            
        if user_id:
            filters.append(AuditLog.user_id == user_id)
            
        if start_date:
            filters.append(AuditLog.timestamp >= start_date)
            
        if end_date:
            filters.append(AuditLog.timestamp <= end_date)
        
        # Apply filters to both queries
        if filters:
            filter_condition = and_(*filters)
            query = query.where(filter_condition)
            count_query = count_query.where(filter_condition)
        
        # Apply sorting
        if sort_order.lower() == "asc":
            query = query.order_by(getattr(AuditLog, sort_by))
        else:
            query = query.order_by(desc(getattr(AuditLog, sort_by)))
        
        # Get total count
        total_result = await db.execute(count_query)
        total = total_result.scalar_one()
        
        # Apply pagination
        query = query.offset(offset).limit(limit)
        
        # Execute query
        result = await db.execute(query)
        logs = result.scalars().all()
        
        # Get user information for each log
        user_ids = [log.user_id for log in logs if log.user_id]
        users = {}
        
        if user_ids:
            user_query = select(User).where(User.id.in_(user_ids))
            user_result = await db.execute(user_query)
            users = {user.id: user for user in user_result.scalars().all()}
        
        # Build response with user information
        log_responses = []
        for log in logs:
            log_dict = {
                "id": log.id,
                "timestamp": log.timestamp,
                "user_id": log.user_id,
                "action": log.action,
                "resource_type": log.resource_type,
                "resource_id": log.resource_id,
                "description": log.description,
                "ip_address": log.ip_address,
                "user_agent": log.user_agent,
                "event_metadata": log.event_metadata,
                "previous_hash": log.previous_hash,
                "hash": log.hash,
                "user": None
            }
            
            # Add user information if available
            if log.user_id and log.user_id in users:
                user = users[log.user_id]
                log_dict["user"] = {
                    "id": user.id,
                    "name": getattr(user, "name", None) or getattr(user, "full_name", None),
                    "email": user.email
                }
                
            log_responses.append(log_dict)
        
        # Calculate pagination info
        total_pages = (total + limit - 1) // limit  # Ceiling division
        
        # Log the audit action
        await audit["log_audit"](
            details={
                "filters": {
                    "search": search,
                    "resource_type": resource_type,
                    "action": action,
                    "user_id": user_id,
                    "start_date": start_date.isoformat() if start_date else None,
                    "end_date": end_date.isoformat() if end_date else None,
                },
                "pagination": {
                    "limit": limit,
                    "offset": offset,
                    "total": total
                }
            }
        )
        
        # Return response
        return {
            "logs": log_responses,
            "pagination": {
                "total": total,
                "limit": limit,
                "offset": offset,
                "page": page,
                "total_pages": total_pages
            }
        }
        
    except Exception as e:
        # Log the error
        await audit["log_audit"](
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve audit logs: {str(e)}"
        )


@router.get("/verify-chain", response_model=dict)
async def verify_audit_log_chain(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="VERIFY", resource_type="audit_log_chain"))
):
    """
    Verify the integrity of the audit log chain.
    
    This endpoint checks that the hash chain is intact, ensuring that
    the audit logs have not been tampered with.
    """
    try:
        # Get all logs ordered by timestamp
        query = select(AuditLog).order_by(AuditLog.timestamp)
        result = await db.execute(query)
        logs = result.scalars().all()
        
        if not logs:
            await audit["log_audit"](
                details={"result": "No logs to verify"},
                success=True
            )
            return {"valid": True, "message": "No logs to verify"}
        
        # Verify the chain
        is_valid = True
        error_log_id = None
        
        for i, log in enumerate(logs[1:], 1):
            previous_log = logs[i-1]
            
            # Check that the previous_hash matches the hash of the previous log
            if log.previous_hash != previous_log.hash:
                is_valid = False
                error_log_id = log.id
                break
        
        # Log the verification result
        await audit["log_audit"](
            details={
                "result": "valid" if is_valid else "invalid",
                "error_log_id": error_log_id,
                "logs_checked": len(logs)
            },
            success=True
        )
        
        if is_valid:
            return {
                "valid": True,
                "message": f"Audit log chain verified successfully ({len(logs)} logs)"
            }
        else:
            return {
                "valid": False,
                "message": f"Audit log chain verification failed at log ID: {error_log_id}",
                "error_log_id": error_log_id
            }
            
    except Exception as e:
        # Log the error
        await audit["log_audit"](
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to verify audit log chain: {str(e)}"
        ) 