"""
Admin audit logging utilities.

This module provides functions to log administrative actions for audit and compliance.
All admin actions are logged with timestamp, user ID, action performed, and relevant details.
"""
import json
import uuid
import datetime
from typing import Optional, Dict, Any, Union
from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.audit import AuditLog


async def log_admin_action(
    db: AsyncSession,
    user_id: str,
    action: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None,
    request_path: Optional[str] = None,
    success: bool = True,
) -> None:
    """
    Log an administrative action to the audit log.
    
    Args:
        db: Database session
        user_id: ID of the admin user performing the action
        action: Type of action performed (e.g., "create", "update", "delete")
        resource_type: Type of resource affected (e.g., "user", "order", "setting")
        resource_id: Optional ID of the specific resource affected
        details: Additional details about the action
        ip_address: IP address of the admin user
        request_path: Path of the API request
        success: Whether the action succeeded
    """
    timestamp = datetime.datetime.utcnow()
    
    # Format details as JSON string if provided
    json_details = None
    if details:
        json_details = json.dumps(details)
    
    # Create a new audit log entry
    audit_log = AuditLog(
        id=str(uuid.uuid4()),
        timestamp=timestamp,
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=json_details,
        ip_address=ip_address,
        path=request_path,
        success=success
    )
    
    # Add to database and commit
    db.add(audit_log)
    await db.commit()


class AdminAuditLogger:
    """
    Dependency class for admin audit logging.
    
    Use this class as a dependency in API endpoints to automatically log admin actions.
    """
    
    def __init__(
        self,
        action: str,
        resource_type: str,
        get_resource_id = None
    ):
        """
        Initialize the audit logger.
        
        Args:
            action: Type of action being performed
            resource_type: Type of resource being affected
            get_resource_id: Optional function to extract resource ID from response
        """
        self.action = action
        self.resource_type = resource_type
        self.get_resource_id = get_resource_id
    
    async def __call__(
        self,
        request: Request,
        db: AsyncSession = Depends(get_db)
    ) -> Dict[str, Any]:
        """
        Create a dependency that logs admin actions.
        
        Args:
            request: The incoming request
            db: Database session
            
        Returns:
            Dict with log_audit function to call after action is performed
        """
        # Extract user ID from request if available
        user_id = None
        if hasattr(request.state, "user") and request.state.user:
            user_id = request.state.user.id
        
        # Get client IP address
        ip_address = request.client.host if request.client else None
        
        # Return function to call after action is complete
        async def log_audit(
            resource_id: Optional[str] = None,
            details: Optional[Dict[str, Any]] = None,
            success: bool = True,
            response: Any = None
        ) -> None:
            # If get_resource_id is provided and no resource_id is passed, try to extract it
            final_resource_id = resource_id
            if self.get_resource_id and response and not final_resource_id:
                try:
                    final_resource_id = self.get_resource_id(response)
                except:
                    # If extraction fails, continue with None
                    pass
            
            await log_admin_action(
                db=db,
                user_id=user_id,
                action=self.action,
                resource_type=self.resource_type,
                resource_id=final_resource_id,
                details=details,
                ip_address=ip_address,
                request_path=str(request.url),
                success=success
            )
        
        return {"log_audit": log_audit} 