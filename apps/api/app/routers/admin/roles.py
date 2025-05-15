"""
Admin role management API routes.

This module provides endpoints for creating, reading, updating, and deleting roles,
as well as assigning roles to users.
"""

import logging
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status, Path, Query, Request
from pydantic import BaseModel, Field, validator
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete, desc, func, and_, or_
from sqlalchemy.orm import selectinload
from datetime import datetime

from app.models.permissions import PermissionEnum, Role, UserRole, user_has_permission
from app.middleware.permission_check import has_permission, has_any_permission
from app.core.database import get_db
from app.models.user import User
from app.auth.admin import get_current_admin_user, admin_permission
from app.utils.admin_audit import AdminAuditLogger
from app.validation import (
    APIError, ErrorCode, validate_entity_exists, validate_request, validate_id_format
)

# Setup logging
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(
    prefix="/admin/roles",
    tags=["admin", "roles"],
    dependencies=[Depends(admin_permission("admin:roles"))],
    responses={
        401: {"description": "Unauthorized"},
        403: {"description": "Permission denied"},
        422: {"description": "Validation Error"},
        500: {"description": "Internal Server Error"}
    }
)


# Request and response models
class PermissionList(BaseModel):
    """List of permissions for role management"""
    permissions: List[str] = Field(..., description="List of permission values")
    

class RoleCreate(BaseModel):
    """Request model for role creation"""
    name: str = Field(..., min_length=3, max_length=100, description="Role name")
    description: Optional[str] = Field(None, description="Role description")
    permissions: List[str] = Field(..., description="List of permission values")
    
    @validator('permissions')
    def validate_permissions(cls, v):
        """Validate that all permissions are valid"""
        valid_permissions = [p.value for p in PermissionEnum]
        invalid_permissions = [p for p in v if p not in valid_permissions]
        if invalid_permissions:
            raise ValueError(f"Invalid permissions: {invalid_permissions}")
        return v
    

class RoleUpdate(BaseModel):
    """Request model for role update"""
    name: Optional[str] = Field(None, min_length=3, max_length=100, description="Role name")
    description: Optional[str] = Field(None, description="Role description")
    permissions: Optional[List[str]] = Field(None, description="List of permission values")
    
    @validator('permissions')
    def validate_permissions(cls, v):
        """Validate that all permissions are valid"""
        if v is None:
            return v
        valid_permissions = [p.value for p in PermissionEnum]
        invalid_permissions = [p for p in v if p not in valid_permissions]
        if invalid_permissions:
            raise ValueError(f"Invalid permissions: {invalid_permissions}")
        return v
    

class RoleResponse(BaseModel):
    """Response model for role data"""
    id: int
    name: str
    description: Optional[str] = None
    permissions: List[str]
    is_system_role: bool
    created_at: str
    updated_at: Optional[str] = None
    assigned_users_count: Optional[int] = None
    

class PaginatedRoles(BaseModel):
    """Paginated list of roles"""
    items: List[RoleResponse]
    total: int
    page: int
    per_page: int
    total_pages: int
    has_next: bool
    has_prev: bool


class UserRoleCreate(BaseModel):
    """Request model for assigning a role to a user"""
    user_id: int = Field(..., gt=0, description="User ID")
    role_id: int = Field(..., gt=0, description="Role ID")
    

class UserRoleResponse(BaseModel):
    """Response model for user role data"""
    id: int
    user_id: int
    role_id: int
    user: dict
    role: dict
    assigned_by: Optional[int] = None
    assigned_at: str


class UserRoleFilterParams(BaseModel):
    """Filter parameters for user roles"""
    user_id: Optional[int] = None
    role_id: Optional[int] = None
    assigned_by: Optional[int] = None
    assigned_after: Optional[datetime] = None
    assigned_before: Optional[datetime] = None


# Endpoints
@router.get("/permissions", response_model=List[dict])
async def get_all_permissions(
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="permissions"))
):
    """
    Get all available permissions in the system.
    
    Returns a list of all permission values defined in the PermissionEnum.
    Requires the admin:roles permission.
    """
    try:
        permissions = []
        for permission in PermissionEnum:
            permissions.append({
                "name": permission.name,
                "value": permission.value,
                "description": permission.value.replace("_", " ").title(),
                "category": permission.value.split(":")[0] if ":" in permission.value else "general"
            })
        
        # Group permissions by category for better organization
        categories = {}
        for permission in permissions:
            category = permission["category"]
            if category not in categories:
                categories[category] = []
            categories[category].append(permission)
        
        # Log audit
        await audit["log_audit"](
            details={"categories_count": len(categories), "permissions_count": len(permissions)}
        )
        
        return permissions
    except Exception as e:
        # Log the error
        logger.error(f"Error getting permissions: {str(e)}")
        await audit["log_audit"](
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=APIError(
                code=ErrorCode.INTERNAL_ERROR,
                message="Error retrieving permissions",
                details={"error": str(e)}
            ).dict()
        )


@router.get("", response_model=PaginatedRoles)
async def get_roles(
    search: Optional[str] = Query(None, description="Search term for role name or description"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    sort_by: str = Query("name", description="Field to sort by (name, created_at, updated_at)"),
    sort_dir: str = Query("asc", description="Sort direction (asc or desc)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="roles"))
):
    """
    Get all roles in the system with pagination and filtering.
    
    Returns a paginated list of all roles with their permissions.
    Requires the admin:roles permission.
    """
    try:
        # Validate sort parameters
        valid_sort_fields = ["name", "created_at", "updated_at"]
        if sort_by not in valid_sort_fields:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.INVALID_INPUT,
                    message=f"Invalid sort_by field. Must be one of: {', '.join(valid_sort_fields)}",
                ).dict()
            )
        
        if sort_dir not in ["asc", "desc"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.INVALID_INPUT,
                    message="Invalid sort_dir. Must be 'asc' or 'desc'",
                ).dict()
            )
        
        # Create base query with join to fetch assigned users count
        query = select(Role, func.count(UserRole.id).label("user_count")).outerjoin(
            UserRole, Role.id == UserRole.role_id
        ).group_by(Role.id)
        
        # Apply search filter if provided
        if search:
            query = query.where(
                or_(
                    Role.name.ilike(f"%{search}%"),
                    Role.description.ilike(f"%{search}%")
                )
            )
        
        # Get total count for pagination
        count_query = select(func.count(Role.id.distinct()))
        if search:
            count_query = count_query.where(
                or_(
                    Role.name.ilike(f"%{search}%"),
                    Role.description.ilike(f"%{search}%")
                )
            )
        
        count_result = await db.execute(count_query)
        total_count = count_result.scalar_one()
        
        # Apply pagination
        offset = (page - 1) * per_page
        
        # Apply sorting
        sort_column = getattr(Role, sort_by)
        if sort_dir == "desc":
            sort_column = desc(sort_column)
        
        query = query.order_by(sort_column).offset(offset).limit(per_page)
        
        # Execute query
        result = await db.execute(query)
        roles_with_count = result.all()
        
        # Build response
        roles_response = []
        for role, user_count in roles_with_count:
            roles_response.append({
                "id": role.id,
                "name": role.name,
                "description": role.description,
                "permissions": role.permissions,
                "is_system_role": role.is_system_role,
                "created_at": role.created_at.isoformat() if role.created_at else None,
                "updated_at": role.updated_at.isoformat() if role.updated_at else None,
                "assigned_users_count": user_count
            })
        
        # Calculate pagination info
        total_pages = (total_count + per_page - 1) // per_page if total_count > 0 else 0
        has_next = page < total_pages
        has_prev = page > 1
        
        # Log audit
        await audit["log_audit"](
            details={
                "search": search,
                "page": page,
                "per_page": per_page,
                "sort_by": sort_by,
                "sort_dir": sort_dir,
                "total_count": total_count
            }
        )
        
        return PaginatedRoles(
            items=roles_response,
            total=total_count,
            page=page,
            per_page=per_page,
            total_pages=total_pages,
            has_next=has_next,
            has_prev=has_prev
        )
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting roles: {str(e)}")
        await audit["log_audit"](
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=APIError(
                code=ErrorCode.INTERNAL_ERROR,
                message="Error retrieving roles",
                details={"error": str(e)}
            ).dict()
        )


@router.get("/{role_id}", response_model=RoleResponse)
async def get_role(
    role_id: int = Path(..., gt=0, description="Role ID to retrieve"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="VIEW", resource_type="role"))
):
    """
    Get a specific role by ID.
    
    Returns detailed information about a role.
    Requires the admin:roles permission.
    """
    try:
        # Validate role_id
        validate_id_format(role_id, "role_id")
        
        # Get role with user count
        query = select(Role, func.count(UserRole.id).label("user_count")).outerjoin(
            UserRole, Role.id == UserRole.role_id
        ).where(Role.id == role_id).group_by(Role.id)
        
        result = await db.execute(query)
        role_data = result.first()
        
        if not role_data:
            await audit["log_audit"](
                resource_id=str(role_id),
                success=False,
                details={"error": "Role not found"}
            )
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=APIError(
                    code=ErrorCode.NOT_FOUND,
                    message=f"Role with ID {role_id} not found"
                ).dict()
            )
        
        role, user_count = role_data
        
        # Log audit
        await audit["log_audit"](
            resource_id=str(role_id),
            details={
                "name": role.name,
                "is_system_role": role.is_system_role,
                "permissions_count": len(role.permissions)
            }
        )
        
        return {
            "id": role.id,
            "name": role.name,
            "description": role.description,
            "permissions": role.permissions,
            "is_system_role": role.is_system_role,
            "created_at": role.created_at.isoformat() if role.created_at else None,
            "updated_at": role.updated_at.isoformat() if role.updated_at else None,
            "assigned_users_count": user_count
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting role: {str(e)}")
        await audit["log_audit"](
            resource_id=str(role_id),
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=APIError(
                code=ErrorCode.INTERNAL_ERROR,
                message="Error retrieving role",
                details={"error": str(e)}
            ).dict()
        )


@router.post("", response_model=RoleResponse, status_code=status.HTTP_201_CREATED)
async def create_role(
    request: RoleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="CREATE", resource_type="role"))
):
    """
    Create a new role.
    
    Creates a new role with the specified name, description, and permissions.
    Requires the admin:roles permission.
    """
    try:
        # Check if role with this name already exists
        result = await db.execute(select(Role).where(Role.name == request.name))
        existing_role = result.scalars().first()
        
        if existing_role:
            await audit["log_audit"](
                success=False,
                details={
                    "error": f"Role with name '{request.name}' already exists",
                    "existing_role_id": existing_role.id
                }
            )
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=APIError(
                    code=ErrorCode.ALREADY_EXISTS,
                    message=f"Role with name '{request.name}' already exists",
                    details={"existing_id": existing_role.id}
                ).dict()
            )
        
        # Create new role
        role = Role(
            name=request.name,
            description=request.description,
            permissions=request.permissions,
            is_system_role=False
        )
        
        db.add(role)
        await db.commit()
        await db.refresh(role)
        
        # Log audit
        await audit["log_audit"](
            resource_id=str(role.id),
            details={
                "name": role.name,
                "permissions": role.permissions
            }
        )
        
        return {
            "id": role.id,
            "name": role.name,
            "description": role.description,
            "permissions": role.permissions,
            "is_system_role": role.is_system_role,
            "created_at": role.created_at.isoformat() if role.created_at else None,
            "updated_at": role.updated_at.isoformat() if role.updated_at else None,
            "assigned_users_count": 0
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating role: {str(e)}")
        await audit["log_audit"](
            success=False,
            details={"error": str(e), "request": request.dict()}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=APIError(
                code=ErrorCode.INTERNAL_ERROR,
                message="Error creating role",
                details={"error": str(e)}
            ).dict()
        )


@router.put("/{role_id}", response_model=RoleResponse)
async def update_role(
    role_id: int = Path(..., gt=0, description="Role ID to update"),
    request: RoleUpdate = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="UPDATE", resource_type="role"))
):
    """
    Update an existing role.
    
    Updates a role's name, description, and/or permissions.
    Requires the admin:roles permission.
    System roles (is_system_role=True) cannot have their permissions removed.
    """
    try:
        # Validate role_id
        validate_id_format(role_id, "role_id")
        
        # Validate request
        if not request:
            await audit["log_audit"](
                resource_id=str(role_id),
                success=False,
                details={"error": "Update data is required"}
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.INVALID_INPUT,
                    message="Update data is required"
                ).dict()
            )
        
        # Get the role
        result = await db.execute(select(Role).where(Role.id == role_id))
        role = result.scalars().first()
        
        # Validate role exists
        validate_entity_exists(role, role_id, "Role")
        
        # Check if system role and permissions are being modified
        if role.is_system_role and request.permissions is not None:
            # For system roles, we only allow adding permissions, not removing them
            missing_required_permissions = [p for p in role.permissions if p not in request.permissions]
            
            if missing_required_permissions:
                await audit["log_audit"](
                    resource_id=str(role_id),
                    success=False,
                    details={
                        "error": "Cannot remove permissions from system role",
                        "missing_permissions": missing_required_permissions
                    }
                )
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=APIError(
                        code=ErrorCode.INVALID_INPUT,
                        message="Cannot remove permissions from system role",
                        details={
                            "message": "System roles require specific permissions that cannot be removed",
                            "missing_permissions": missing_required_permissions
                        }
                    ).dict()
                )
        
        # Check if another role with the same name exists (if name is being updated)
        if request.name and request.name != role.name:
            name_check = await db.execute(
                select(Role).where(and_(Role.name == request.name, Role.id != role_id))
            )
            existing_role = name_check.scalars().first()
            
            if existing_role:
                await audit["log_audit"](
                    resource_id=str(role_id),
                    success=False,
                    details={
                        "error": f"Role with name '{request.name}' already exists",
                        "existing_role_id": existing_role.id
                    }
                )
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=APIError(
                        code=ErrorCode.ALREADY_EXISTS,
                        message=f"Role with name '{request.name}' already exists",
                        details={"existing_id": existing_role.id}
                    ).dict()
                )
        
        # Update role fields
        update_data = {}
        
        if request.name is not None:
            update_data["name"] = request.name
            
        if request.description is not None:
            update_data["description"] = request.description
            
        if request.permissions is not None:
            update_data["permissions"] = request.permissions
            
        # Only update if there are changes
        if update_data:
            update_data["updated_at"] = datetime.utcnow()
            
            # Execute update
            await db.execute(
                update(Role)
                .where(Role.id == role_id)
                .values(**update_data)
            )
            
            await db.commit()
            
            # Refresh role object
            await db.refresh(role)
        
        # Get updated user count
        count_query = select(func.count(UserRole.id)).where(UserRole.role_id == role_id)
        count_result = await db.execute(count_query)
        user_count = count_result.scalar_one()
        
        # Log audit
        await audit["log_audit"](
            resource_id=str(role_id),
            details={
                "update_data": update_data,
                "is_system_role": role.is_system_role
            }
        )
        
        return {
            "id": role.id,
            "name": role.name,
            "description": role.description,
            "permissions": role.permissions,
            "is_system_role": role.is_system_role,
            "created_at": role.created_at.isoformat() if role.created_at else None,
            "updated_at": role.updated_at.isoformat() if role.updated_at else None,
            "assigned_users_count": user_count
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error updating role: {str(e)}")
        await audit["log_audit"](
            resource_id=str(role_id),
            success=False,
            details={"error": str(e), "request": request.dict() if request else None}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=APIError(
                code=ErrorCode.INTERNAL_ERROR,
                message="Error updating role",
                details={"error": str(e)}
            ).dict()
        )


@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_role(
    role_id: int = Path(..., gt=0, description="Role ID to delete"),
    force: bool = Query(False, description="Force delete even if users are assigned"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="DELETE", resource_type="role"))
):
    """
    Delete a role.
    
    Deletes a role from the system. Cannot delete system roles or roles with users assigned
    unless force=true is specified.
    Requires the admin:roles permission.
    """
    try:
        # Validate role_id
        validate_id_format(role_id, "role_id")
        
        # Get the role with user count
        query = select(Role, func.count(UserRole.id).label("user_count")).outerjoin(
            UserRole, Role.id == UserRole.role_id
        ).where(Role.id == role_id).group_by(Role.id)
        
        result = await db.execute(query)
        role_data = result.first()
        
        if not role_data:
            await audit["log_audit"](
                resource_id=str(role_id),
                success=False,
                details={"error": "Role not found"}
            )
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=APIError(
                    code=ErrorCode.NOT_FOUND,
                    message=f"Role with ID {role_id} not found"
                ).dict()
            )
        
        role, user_count = role_data
        
        # Cannot delete system roles
        if role.is_system_role:
            await audit["log_audit"](
                resource_id=str(role_id),
                success=False,
                details={"error": "Cannot delete system role"}
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.INVALID_INPUT,
                    message="Cannot delete system role",
                    details={"role_id": role_id, "role_name": role.name}
                ).dict()
            )
        
        # Check if users are assigned to this role
        if user_count > 0 and not force:
            await audit["log_audit"](
                resource_id=str(role_id),
                success=False,
                details={
                    "error": "Role has users assigned, use force=true to delete anyway",
                    "user_count": user_count
                }
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.CONFLICT,
                    message="Role has users assigned",
                    details={
                        "message": "Cannot delete role with assigned users, use force=true to delete anyway",
                        "assigned_users": user_count
                    }
                ).dict()
            )
        
        # If force=true, delete all user role assignments first
        if user_count > 0 and force:
            await db.execute(delete(UserRole).where(UserRole.role_id == role_id))
        
        # Delete the role
        await db.execute(delete(Role).where(Role.id == role_id))
        await db.commit()
        
        # Log audit
        await audit["log_audit"](
            resource_id=str(role_id),
            details={
                "role_name": role.name,
                "force_delete": force,
                "user_assignments_removed": user_count if force else 0
            }
        )
        
        return None
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error deleting role: {str(e)}")
        await audit["log_audit"](
            resource_id=str(role_id),
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=APIError(
                code=ErrorCode.INTERNAL_ERROR,
                message="Error deleting role",
                details={"error": str(e)}
            ).dict()
        )


@router.get("/users/{user_id}", response_model=List[RoleResponse])
async def get_user_roles(
    user_id: int = Path(..., gt=0, description="User ID to get roles for"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="user_roles"))
):
    """
    Get all roles assigned to a user.
    
    Returns a list of roles that have been assigned to the specified user.
    Requires the admin:roles permission.
    """
    try:
        # Validate user_id
        validate_id_format(user_id, "user_id")
        
        # Check if user exists
        user_result = await db.execute(select(User).where(User.id == user_id))
        user = user_result.scalars().first()
        
        validate_entity_exists(user, user_id, "User")
        
        # Get all roles assigned to the user
        query = select(Role).join(UserRole, Role.id == UserRole.role_id).where(UserRole.user_id == user_id)
        
        result = await db.execute(query)
        roles = result.scalars().all()
        
        # Build response
        roles_response = []
        for role in roles:
            roles_response.append({
                "id": role.id,
                "name": role.name,
                "description": role.description,
                "permissions": role.permissions,
                "is_system_role": role.is_system_role,
                "created_at": role.created_at.isoformat() if role.created_at else None,
                "updated_at": role.updated_at.isoformat() if role.updated_at else None,
                "assigned_users_count": None  # Not relevant for this endpoint
            })
        
        # Log audit
        await audit["log_audit"](
            resource_id=str(user_id),
            details={
                "user_email": getattr(user, "email", None),
                "roles_count": len(roles_response)
            }
        )
        
        return roles_response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting user roles: {str(e)}")
        await audit["log_audit"](
            resource_id=str(user_id),
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=APIError(
                code=ErrorCode.INTERNAL_ERROR,
                message="Error retrieving user roles",
                details={"error": str(e)}
            ).dict()
        )


@router.post("/assign", response_model=UserRoleResponse, status_code=status.HTTP_201_CREATED)
async def assign_role_to_user(
    request: UserRoleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="ASSIGN", resource_type="user_role"))
):
    """
    Assign a role to a user.
    
    Creates a new user-role assignment, giving the specified user the permissions
    associated with the role.
    Requires the admin:roles permission.
    """
    try:
        # Validate user exists
        user_result = await db.execute(select(User).where(User.id == request.user_id))
        user = user_result.scalars().first()
        
        validate_entity_exists(user, request.user_id, "User")
        
        # Validate role exists
        role_result = await db.execute(select(Role).where(Role.id == request.role_id))
        role = role_result.scalars().first()
        
        validate_entity_exists(role, request.role_id, "Role")
        
        # Check if user already has this role
        existing_result = await db.execute(
            select(UserRole).where(
                and_(
                    UserRole.user_id == request.user_id,
                    UserRole.role_id == request.role_id
                )
            )
        )
        existing_assignment = existing_result.scalars().first()
        
        if existing_assignment:
            await audit["log_audit"](
                success=False,
                details={
                    "error": "User already has this role",
                    "user_id": request.user_id,
                    "role_id": request.role_id,
                    "existing_assignment_id": existing_assignment.id
                }
            )
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=APIError(
                    code=ErrorCode.ALREADY_EXISTS,
                    message="User already has this role",
                    details={
                        "user_id": request.user_id,
                        "role_id": request.role_id,
                        "assignment_id": existing_assignment.id
                    }
                ).dict()
            )
        
        # Create new user role assignment
        user_role = UserRole(
            user_id=request.user_id,
            role_id=request.role_id,
            assigned_by=current_user.id,
            assigned_at=datetime.utcnow()
        )
        
        db.add(user_role)
        await db.commit()
        await db.refresh(user_role)
        
        # Build response with user and role details
        response = {
            "id": user_role.id,
            "user_id": user_role.user_id,
            "role_id": user_role.role_id,
            "assigned_by": user_role.assigned_by,
            "assigned_at": user_role.assigned_at.isoformat() if user_role.assigned_at else None,
            "user": {
                "id": user.id,
                "email": getattr(user, "email", None),
                "name": getattr(user, "name", None) or getattr(user, "full_name", None)
            },
            "role": {
                "id": role.id,
                "name": role.name,
                "is_system_role": role.is_system_role
            }
        }
        
        # Log audit
        await audit["log_audit"](
            resource_id=str(user_role.id),
            details={
                "user_id": user_role.user_id,
                "role_id": user_role.role_id,
                "role_name": role.name,
                "user_email": getattr(user, "email", None)
            }
        )
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error assigning role to user: {str(e)}")
        await audit["log_audit"](
            success=False,
            details={"error": str(e), "request": request.dict()}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=APIError(
                code=ErrorCode.INTERNAL_ERROR,
                message="Error assigning role to user",
                details={"error": str(e)}
            ).dict()
        )


@router.delete("/unassign/{user_role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unassign_role_from_user(
    user_role_id: int = Path(..., gt=0, description="User role assignment ID to delete"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="UNASSIGN", resource_type="user_role"))
):
    """
    Remove a role from a user.
    
    Deletes a user-role assignment, removing the permissions associated with
    the role from the user.
    Requires the admin:roles permission.
    """
    try:
        # Validate user_role_id
        validate_id_format(user_role_id, "user_role_id")
        
        # Get the user role with related user and role
        query = select(UserRole).options(
            selectinload(UserRole.user),
            selectinload(UserRole.role)
        ).where(UserRole.id == user_role_id)
        
        result = await db.execute(query)
        user_role = result.scalars().first()
        
        if not user_role:
            await audit["log_audit"](
                resource_id=str(user_role_id),
                success=False,
                details={"error": "User role assignment not found"}
            )
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=APIError(
                    code=ErrorCode.NOT_FOUND,
                    message=f"User role assignment with ID {user_role_id} not found"
                ).dict()
            )
        
        # Store data for audit log before deleting
        user_id = user_role.user_id
        role_id = user_role.role_id
        role_name = user_role.role.name if user_role.role else None
        user_email = user_role.user.email if user_role.user else None
        
        # Delete the user role assignment
        await db.execute(delete(UserRole).where(UserRole.id == user_role_id))
        await db.commit()
        
        # Log audit
        await audit["log_audit"](
            resource_id=str(user_role_id),
            details={
                "user_id": user_id,
                "role_id": role_id,
                "role_name": role_name,
                "user_email": user_email
            }
        )
        
        return None
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error unassigning role from user: {str(e)}")
        await audit["log_audit"](
            resource_id=str(user_role_id),
            success=False,
            details={"error": str(e)}
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=APIError(
                code=ErrorCode.INTERNAL_ERROR,
                message="Error unassigning role from user",
                details={"error": str(e)}
            ).dict()
        ) 