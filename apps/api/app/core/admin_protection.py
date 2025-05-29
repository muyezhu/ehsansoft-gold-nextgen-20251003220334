"""
Unified Admin Protection System for FastAPI routes.

This module centralizes all admin authorization checks to ensure consistent security
across all admin routes in the application. It provides dependencies that can be
used at the router level to enforce admin permissions.
"""

import logging
from typing import List, Dict, Any, Optional, Callable
from fastapi import Depends, HTTPException, status, Request
from sqlmodel import Session
from datetime import datetime

from app.core.database import db_session
from app.models.user import User
from app.dependencies.authenticated_user import get_current_active_user
from app.services.auth import validate_auth0_token

# Setup logger
logger = logging.getLogger(__name__)

# Common admin permissions
ADMIN_PERMISSIONS = [
    "admin:access",     # Basic admin access
    "admin:read",       # Read-only admin access
    "admin:write",      # Write admin access
    "admin:manage",     # Management capabilities
    "admin:delete",     # Deletion capabilities
]

# Admin-specific resource permissions
RESOURCE_PERMISSIONS = {
    "users": ["view_all_users", "manage_users", "delete_users"],
    "orders": ["view_all_orders", "manage_orders", "cancel_orders"],
    "kyc": ["review_kyc", "approve_kyc", "reject_kyc"],
    "settings": ["view_settings", "manage_settings"],
    "finance": ["view_finances", "manage_finances"],
}


async def admin_required(
    current_user: User = Depends(get_current_active_user),
    session: Session = Depends(db_session),
    request: Request = None,
) -> User:
    """
    Core dependency to check if the current user has admin privileges.
    This is the primary dependency to use for admin routes.
    
    Args:
        current_user: The authenticated active user
        session: Database session
        request: FastAPI request object (optional)
        
    Returns:
        User: The user if they have admin privileges
        
    Raises:
        HTTPException: If the user doesn't have admin privileges
    """
    # First check the is_admin flag on the user model
    if not current_user.is_admin:
        # Log the unauthorized access attempt
        client_ip = request.client.host if request and request.client else "unknown"
        logger.warning(
            f"Unauthorized admin access attempt by user {current_user.id} from IP {client_ip}",
            extra={
                "user_id": str(current_user.id),
                "email": current_user.email,
                "ip": client_ip,
                "endpoint": request.url.path if request else "unknown",
                "timestamp": datetime.utcnow().isoformat(),
            }
        )
        
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required"
        )
    
    # Log successful admin access
    if request:
        logger.info(
            f"Admin access to {request.url.path} by user {current_user.id}",
            extra={
                "user_id": str(current_user.id),
                "endpoint": request.url.path,
                "method": request.method,
            }
        )
    
    return current_user


def require_admin_permission(*required_permissions: str):
    """
    Factory function to create a dependency that checks for specific admin permissions.
    
    Args:
        *required_permissions: Variable list of permission strings required
        
    Returns:
        Callable: A dependency function that checks for admin status and specific permissions
    """
    async def check_admin_permissions(
        current_user: User = Depends(admin_required),
        session: Session = Depends(db_session),
    ) -> User:
        """
        Check if the admin user has all the required permissions.
        
        Args:
            current_user: The authenticated admin user
            session: Database session
            
        Returns:
            User: The user if they have all required permissions
            
        Raises:
            HTTPException: If the user lacks any required permission
        """
        # If no specific permissions required, admin check is sufficient
        if not required_permissions:
            return current_user
            
        # Get user permissions from database or token
        # This should be implemented according to your permission storage mechanism
        user_permissions = []
        
        # Check if current user has all required permissions
        missing_permissions = [p for p in required_permissions if p not in user_permissions]
        
        if missing_permissions:
            logger.warning(
                f"Admin user {current_user.id} lacks required permissions: {missing_permissions}",
                extra={
                    "user_id": str(current_user.id),
                    "missing_permissions": missing_permissions,
                }
            )
            
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Missing: {', '.join(missing_permissions)}"
            )
            
        return current_user
        
    return check_admin_permissions


def require_any_admin_permission(*required_permissions: str):
    """
    Factory function to create a dependency that checks if user has any of the specified permissions.
    
    Args:
        *required_permissions: Variable list of permission strings, any one of which is sufficient
        
    Returns:
        Callable: A dependency function that checks for admin status and any of the specified permissions
    """
    async def check_any_admin_permission(
        current_user: User = Depends(admin_required),
        session: Session = Depends(db_session),
    ) -> User:
        """
        Check if the admin user has any of the required permissions.
        
        Args:
            current_user: The authenticated admin user
            session: Database session
            
        Returns:
            User: The user if they have any of the required permissions
            
        Raises:
            HTTPException: If the user lacks all required permissions
        """
        # If no specific permissions required, admin check is sufficient
        if not required_permissions:
            return current_user
            
        # Get user permissions from database or token
        # This should be implemented according to your permission storage mechanism
        user_permissions = []
        
        # Check if current user has any of the required permissions
        has_any_permission = any(p in user_permissions for p in required_permissions)
        
        if not has_any_permission:
            logger.warning(
                f"Admin user {current_user.id} lacks any of required permissions: {required_permissions}",
                extra={
                    "user_id": str(current_user.id),
                    "required_permissions": required_permissions,
                }
            )
            
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Need at least one of: {', '.join(required_permissions)}"
            )
            
        return current_user
        
    return check_any_admin_permission


# Convenience dependencies for common admin tasks
AdminUser = Depends(admin_required)
UsersAdmin = Depends(require_admin_permission("admin:access", "view_all_users"))
OrdersAdmin = Depends(require_admin_permission("admin:access", "view_all_orders"))
KycAdmin = Depends(require_admin_permission("admin:access", "review_kyc"))
SettingsAdmin = Depends(require_admin_permission("admin:access", "manage_settings"))
FinanceAdmin = Depends(require_admin_permission("admin:access", "view_finances")) 