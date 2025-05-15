"""
Permission check middleware for RBAC enforcement.

This middleware provides decorators to protect API endpoints based on permissions.
"""

import logging
from typing import List, Callable, Set, Optional
from functools import wraps
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.models.user import User
from app.models.permissions import PermissionEnum, user_has_permission, get_user_permissions
from app.core.auth import get_current_user_from_token

# Setup logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer()


def has_permission(required_permission: PermissionEnum):
    """
    Decorator to check if the current user has a specific permission.
    
    Usage:
        @router.get("/users")
        @has_permission(PermissionEnum.VIEW_USERS)
        async def get_users(...):
            ...
    
    Args:
        required_permission: The permission required to access the endpoint
    
    Returns:
        Decorated function that checks permissions before executing
    """
    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, credentials: HTTPAuthorizationCredentials = Depends(security), **kwargs):
            # Get current user
            try:
                token = credentials.credentials
                user_id = await get_current_user_from_token(token)
                
                # Get the user with their roles and permissions
                user = await User.filter(id=user_id).prefetch_related("user_roles__role").first()
                
                if not user:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Invalid authentication credentials"
                    )
                
                # Check if user has the required permission
                if not user_has_permission(user, required_permission):
                    logger.warning(f"Permission denied: User {user.id} lacks permission {required_permission.value}")
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"Permission denied: {required_permission.value} required"
                    )
                
                # If permission check passed, execute the original function
                return await func(*args, **kwargs)
            except HTTPException:
                # Re-raise HTTP exceptions
                raise
            except Exception as e:
                logger.error(f"Error in permission check: {str(e)}")
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Internal server error during permission check"
                )
        
        return wrapper
    
    return decorator


def has_any_permission(required_permissions: List[PermissionEnum]):
    """
    Decorator to check if the current user has any of the specified permissions.
    
    Usage:
        @router.get("/users")
        @has_any_permission([PermissionEnum.VIEW_USERS, PermissionEnum.ADMIN])
        async def get_users(...):
            ...
    
    Args:
        required_permissions: List of permissions, any of which grants access
    
    Returns:
        Decorated function that checks permissions before executing
    """
    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, credentials: HTTPAuthorizationCredentials = Depends(security), **kwargs):
            # Get current user
            try:
                token = credentials.credentials
                user_id = await get_current_user_from_token(token)
                
                # Get the user with their roles and permissions
                user = await User.filter(id=user_id).prefetch_related("user_roles__role").first()
                
                if not user:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Invalid authentication credentials"
                    )
                
                # Check if user has any of the required permissions
                has_permission = False
                for permission in required_permissions:
                    if user_has_permission(user, permission):
                        has_permission = True
                        break
                
                if not has_permission:
                    permission_values = [p.value for p in required_permissions]
                    logger.warning(f"Permission denied: User {user.id} lacks any of permissions {permission_values}")
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"Permission denied: One of {permission_values} required"
                    )
                
                # If permission check passed, execute the original function
                return await func(*args, **kwargs)
            except HTTPException:
                # Re-raise HTTP exceptions
                raise
            except Exception as e:
                logger.error(f"Error in permission check: {str(e)}")
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Internal server error during permission check"
                )
        
        return wrapper
    
    return decorator


def has_all_permissions(required_permissions: List[PermissionEnum]):
    """
    Decorator to check if the current user has all of the specified permissions.
    
    Usage:
        @router.get("/users")
        @has_all_permissions([PermissionEnum.VIEW_USERS, PermissionEnum.EDIT_USER])
        async def get_users(...):
            ...
    
    Args:
        required_permissions: List of permissions, all of which are required for access
    
    Returns:
        Decorated function that checks permissions before executing
    """
    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, credentials: HTTPAuthorizationCredentials = Depends(security), **kwargs):
            # Get current user
            try:
                token = credentials.credentials
                user_id = await get_current_user_from_token(token)
                
                # Get the user with their roles and permissions
                user = await User.filter(id=user_id).prefetch_related("user_roles__role").first()
                
                if not user:
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Invalid authentication credentials"
                    )
                
                # Check if user has all of the required permissions
                missing_permissions = []
                for permission in required_permissions:
                    if not user_has_permission(user, permission):
                        missing_permissions.append(permission.value)
                
                if missing_permissions:
                    logger.warning(f"Permission denied: User {user.id} lacks permissions {missing_permissions}")
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"Permission denied: Missing required permissions: {missing_permissions}"
                    )
                
                # If permission check passed, execute the original function
                return await func(*args, **kwargs)
            except HTTPException:
                # Re-raise HTTP exceptions
                raise
            except Exception as e:
                logger.error(f"Error in permission check: {str(e)}")
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Internal server error during permission check"
                )
        
        return wrapper
    
    return decorator


# Additional utility function to get user with roles
async def get_user_with_permissions(token: str) -> Optional[User]:
    """
    Get a user with their role and permission information.
    
    Args:
        token: Auth token
        
    Returns:
        User: User with roles loaded
    """
    try:
        user_id = await get_current_user_from_token(token)
        user = await User.filter(id=user_id).prefetch_related("user_roles__role").first()
        return user
    except Exception as e:
        logger.error(f"Error getting user with permissions: {str(e)}")
        return None 