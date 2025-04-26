"""
Authentication-related dependencies for FastAPI.

This module provides dependency functions for use in FastAPI routes to handle
authentication, authorization, and user permission checks.
"""
from typing import Callable
from fastapi import Depends, HTTPException, status
from app.services.permissions import PermissionService
from app.auth.auth0 import get_current_user
from app.models.user import User


def has_permission(permission_name: str):
    """
    Create a dependency that checks if the current user has a specific permission.
    
    This is a factory function that creates and returns a dependency callable.
    The returned callable checks if the authenticated user has the specified 
    permission based on their roles in the system.
    
    Args:
        permission_name: The name of the permission to check for (e.g., "user:read")
        
    Returns:
        A callable dependency that can be used with FastAPI Depends
    """
    
    async def _permission_check(
        current_user: User = Depends(get_current_user),
        permission_service: PermissionService = Depends()
    ) -> User:
        # Get user ID from the authenticated user
        user_id = str(current_user.id)
        
        # Check if the user has the required permission
        has_required_permission = await permission_service.has_permission(
            user_id, permission_name
        )
        
        if not has_required_permission:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission denied: {permission_name} required",
            )
        
        # Return the user if permission check passes
        return current_user
    
    return _permission_check


def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    """
    Dependency to get the current active user.
    
    Args:
        current_user: The authenticated user
        
    Returns:
        The user if active, otherwise raises an exception
    """
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled",
        )
    return current_user


def get_current_admin_user(current_user: User = Depends(get_current_active_user)) -> User:
    """
    Dependency to get the current admin user.
    
    Args:
        current_user: The authenticated active user
        
    Returns:
        The user if admin, otherwise raises an exception
    """
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return current_user 