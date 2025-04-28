"""
Admin authentication and authorization for the API.

This module provides dependencies and utilities specifically for admin routes.
It ensures consistent admin role checking across the application.
"""
from fastapi import Depends, HTTPException, status, Security
from typing import List, Optional, Dict, Any

from app.auth.auth0 import get_current_user, get_token_data
from app.models import User


def check_admin_permission(token_data: Dict[str, Any]) -> bool:
    """
    Check if the token has admin permissions.
    
    Args:
        token_data: The decoded JWT token data
        
    Returns:
        bool: True if the user has admin permissions
    """
    # Check permissions array for admin-specific permissions
    permissions = token_data.get("permissions", [])
    admin_permissions = [
        "admin:access",
        "admin:read",
        "admin:write",
        "admin:create",
        "admin:delete"
    ]
    
    for admin_perm in admin_permissions:
        if admin_perm in permissions:
            return True
    
    # Check roles array for admin role
    roles = token_data.get("roles", [])
    if "admin" in roles:
        return True
        
    # Check app_metadata for admin role
    app_metadata = token_data.get("app_metadata", {})
    user_roles = app_metadata.get("roles", [])
    if "admin" in user_roles:
        return True
        
    return False


async def require_admin(token_data: Dict = Depends(get_token_data)) -> Dict:
    """
    Dependency that requires admin permissions.
    
    This can be used as a dependency at the router level to ensure all
    endpoints require admin privileges.
    
    Args:
        token_data: The decoded JWT token data
        
    Returns:
        Dict: The token data if admin permission check passes
        
    Raises:
        HTTPException: If the user doesn't have admin permissions
    """
    if not check_admin_permission(token_data):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return token_data


async def get_current_admin_user(
    token_data: Dict = Depends(get_token_data),
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Get the current user and verify they have admin privileges.
    
    Use this dependency for admin-only endpoints that need the user model.
    
    Args:
        token_data: The decoded JWT token data
        current_user: The authenticated user
        
    Returns:
        User: The user if they have admin privileges
        
    Raises:
        HTTPException: If the user isn't an admin
    """
    if not check_admin_permission(token_data) and not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return current_user


def admin_permission(*required_permissions: str):
    """
    Dependency factory that checks for admin permission and specific permissions.
    
    Args:
        *required_permissions: List of specific permissions required
        
    Returns:
        A dependency that verifies both admin permissions and specific permissions
    """
    
    async def _check_permissions(token_data: Dict = Depends(require_admin)) -> Dict:
        if not required_permissions:
            return token_data
            
        permissions = token_data.get("permissions", [])
        missing_permissions = [p for p in required_permissions if p not in permissions]
        
        if missing_permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Missing required permissions: {', '.join(missing_permissions)}",
                headers={"WWW-Authenticate": "Bearer"},
            )
            
        return token_data
    
    return _check_permissions 