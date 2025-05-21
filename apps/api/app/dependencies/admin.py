"""
Admin dependencies for securing admin API routes.

This module provides dependency functions to enforce admin role and permission
requirements on API routes, especially those under the /admin namespace.
"""

from typing import Optional, Callable, List
from fastapi import Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.auth.jwt import get_current_user, get_current_active_user
from app.models.permissions import PermissionEnum, user_has_permission, get_user_permissions


async def require_admin_role(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    Dependency to check if the current user has the admin role.
    
    Args:
        current_user: The authenticated user from the token
        db: Database session
        
    Returns:
        User: The current user if they have the admin role
        
    Raises:
        HTTPException: If the user doesn't have the admin role
    """
    # Check if user has admin role by checking for admin specific permissions
    user_permissions = await get_user_permissions(current_user, db)
    admin_indicators = [
        "view_admin_dashboard",
        "manage_settings",
        "view_all_users"
    ]
    
    has_admin = any(perm in user_permissions for perm in admin_indicators)
    
    if not has_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions. Admin role required."
        )
    
    return current_user


def require_permission(permission: str):
    """
    Factory function that creates a dependency to check for a specific permission.
    
    Args:
        permission: The permission string required
        
    Returns:
        Callable: A dependency function that checks for the given permission
    """
    
    async def _check_permission(
        current_user: User = Depends(require_admin_role),
        db: AsyncSession = Depends(get_db)
    ) -> User:
        """
        Check if the user has the specified permission.
        
        Args:
            current_user: The authenticated admin user
            db: Database session
            
        Returns:
            User: The current user if they have the permission
            
        Raises:
            HTTPException: If the user doesn't have the permission
        """
        user_permissions = await get_user_permissions(current_user, db)
        
        if permission not in user_permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. '{permission}' required."
            )
        
        return current_user
    
    return _check_permission


def require_any_permission(permissions: List[str]):
    """
    Factory function that creates a dependency to check for any of a list of permissions.
    
    Args:
        permissions: List of permission strings, any one of which is sufficient
        
    Returns:
        Callable: A dependency function that checks for any of the given permissions
    """
    
    async def _check_any_permission(
        current_user: User = Depends(require_admin_role),
        db: AsyncSession = Depends(get_db)
    ) -> User:
        """
        Check if the user has any of the specified permissions.
        
        Args:
            current_user: The authenticated admin user
            db: Database session
            
        Returns:
            User: The current user if they have any of the permissions
            
        Raises:
            HTTPException: If the user doesn't have any of the permissions
        """
        user_permissions = await get_user_permissions(current_user, db)
        
        if not any(perm in user_permissions for perm in permissions):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. One of {permissions} required."
            )
        
        return current_user
    
    return _check_any_permission


# Specific dependencies for common admin operations
require_user_admin = require_permission("edit_user")
require_role_admin = require_permission("edit_role")
require_content_admin = require_permission("edit_content")
require_settings_admin = require_permission("manage_settings")
require_kyc_admin = require_permission("approve_kyc")

# Higher-level admin dependency for super admin operations
require_super_admin = require_any_permission(["super_admin", "manage_settings"]) 