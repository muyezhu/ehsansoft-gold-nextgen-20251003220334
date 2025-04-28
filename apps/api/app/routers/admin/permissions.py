from typing import List, Optional, Dict
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from datetime import datetime
from uuid import UUID, uuid4

from app.db.session import get_db
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User
from app.models.permission import UserPermission, Permission, Role, UserRole
from app.auth.admin import get_current_admin_user, admin_permission
from app.utils.admin_audit import AdminAuditLogger


# Define API models
class PermissionCreate(BaseModel):
    name: str = Field(..., description="Permission name", example="user:read")
    description: str = Field(..., description="Permission description")


class PermissionResponse(BaseModel):
    id: UUID
    name: str
    description: str
    created_at: datetime
    updated_at: datetime
    
    class Config:
        orm_mode = True


class RoleCreate(BaseModel):
    name: str = Field(..., description="Role name", example="editor")
    description: str = Field(..., description="Role description")
    permissions: List[UUID] = Field(default_factory=list, description="List of permission IDs")


class RoleResponse(BaseModel):
    id: UUID
    name: str
    description: str
    permissions: List[PermissionResponse]
    created_at: datetime
    updated_at: datetime
    
    class Config:
        orm_mode = True


class UserPermissionResponse(BaseModel):
    user_id: UUID
    permissions: List[PermissionResponse]
    roles: List[RoleResponse]
    
    class Config:
        orm_mode = True


# Create router with admin dependency
router = APIRouter(
    prefix="/admin/permissions",
    tags=["admin", "permissions"],
    dependencies=[Depends(admin_permission("admin:access"))],  # All routes require admin access
    responses={403: {"description": "Permission denied"}},
)


# Permission endpoints
@router.get("/permissions", response_model=List[PermissionResponse])
async def list_permissions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="permissions"))
):
    """List all available permissions in the system."""
    permissions = await db.execute(Permission.select())
    permissions_list = permissions.scalars().all()
    
    await audit["log_audit"]()
    
    return permissions_list


@router.post("/permissions", response_model=PermissionResponse, status_code=status.HTTP_201_CREATED)
async def create_permission(
    permission: PermissionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="CREATE", resource_type="permission"))
):
    """Create a new permission."""
    # Check if permission with same name already exists
    existing = await db.execute(Permission.select().where(Permission.name == permission.name))
    if existing.scalars().first():
        await audit["log_audit"](
            success=False,
            details={"error": f"Permission '{permission.name}' already exists", "data": permission.dict()}
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Permission '{permission.name}' already exists",
        )
    
    # Create new permission
    new_permission = Permission(
        id=uuid4(),
        name=permission.name,
        description=permission.description,
    )
    db.add(new_permission)
    await db.commit()
    await db.refresh(new_permission)
    
    await audit["log_audit"](
        resource_id=str(new_permission.id),
        details={"name": permission.name}
    )
    
    return new_permission


@router.get("/permissions/{permission_id}", response_model=PermissionResponse)
async def get_permission(
    permission_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="VIEW", resource_type="permission"))
):
    """Get a specific permission by ID."""
    permission = await db.get(Permission, permission_id)
    
    if not permission:
        await audit["log_audit"](
            resource_id=str(permission_id),
            success=False,
            details={"error": "Permission not found"}
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Permission not found",
        )
    
    await audit["log_audit"](resource_id=str(permission_id))
    
    return permission


@router.get("/roles", response_model=List[RoleResponse])
async def get_all_roles(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="roles"))
):
    """Get all roles with their permissions."""
    roles = await db.execute(Role.select())
    roles_list = roles.scalars().all()
    
    await audit["log_audit"]()
    
    response = []
    for role in roles_list:
        permissions = []
        for perm_link in role.permissions:
            perm = PermissionResponse(
                id=perm_link.id,
                name=perm_link.name,
                description=perm_link.description,
                created_at=perm_link.created_at,
                updated_at=perm_link.updated_at
            )
            permissions.append(perm)
        
        role_response = RoleResponse(
            id=role.id,
            name=role.name,
            description=role.description,
            permissions=permissions,
            created_at=role.created_at,
            updated_at=role.updated_at
        )
        response.append(role_response)
    
    return response


@router.get("/roles/{role_id}", response_model=RoleResponse)
async def get_role_by_id(
    role_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="VIEW", resource_type="role"))
):
    """Get a specific role by ID."""
    role = await db.get(Role, role_id)
    
    if not role:
        await audit["log_audit"](
            resource_id=str(role_id),
            success=False,
            details={"error": "Role not found"}
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found",
        )
    
    await audit["log_audit"](resource_id=str(role_id))
    
    permissions = []
    for perm_link in role.permissions:
        perm = PermissionResponse(
            id=perm_link.id,
            name=perm_link.name,
            description=perm_link.description,
            created_at=perm_link.created_at,
            updated_at=perm_link.updated_at
        )
        permissions.append(perm)
    
    return RoleResponse(
        id=role.id,
        name=role.name,
        description=role.description,
        permissions=permissions,
        created_at=role.created_at,
        updated_at=role.updated_at
    )


@router.post("/roles", response_model=RoleResponse, status_code=status.HTTP_201_CREATED)
async def create_role(
    role: RoleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="CREATE", resource_type="role"))
):
    """Create a new role."""
    # Check if role with same name already exists
    existing = await db.execute(Role.select().where(Role.name == role.name))
    if existing.scalars().first():
        await audit["log_audit"](
            success=False,
            details={"error": f"Role '{role.name}' already exists", "data": role.dict()}
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Role '{role.name}' already exists",
        )
    
    # Create new role
    new_role = Role(
        id=uuid4(),
        name=role.name,
        description=role.description,
    )
    db.add(new_role)
    await db.commit()
    await db.refresh(new_role)
    
    # Assign permissions
    for perm_id in role.permissions:
        perm = await db.get(Permission, perm_id)
        if perm:
            new_role.permissions.append(UserPermission(
                id=uuid4(),
                user_id=new_role.id,
                permission_id=perm.id,
                permission=perm
            ))
    
    await db.commit()
    await db.refresh(new_role)
    
    await audit["log_audit"](
        resource_id=str(new_role.id),
        details={"name": role.name}
    )
    
    return new_role


@router.put("/roles/{role_id}", response_model=RoleResponse)
async def update_role(
    role_id: UUID,
    role: RoleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="UPDATE", resource_type="role"))
):
    """Update a role."""
    # Check if role exists
    existing_role = await db.get(Role, role_id)
    
    if not existing_role:
        await audit["log_audit"](
            resource_id=str(role_id),
            success=False,
            details={"error": "Role not found"}
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found",
        )
    
    # Update role
    existing_role.name = role.name
    existing_role.description = role.description
    
    # Update permissions
    existing_role.permissions.clear()
    for perm_id in role.permissions:
        perm = await db.get(Permission, perm_id)
        if perm:
            existing_role.permissions.append(UserPermission(
                id=uuid4(),
                user_id=existing_role.id,
                permission_id=perm.id,
                permission=perm
            ))
    
    await db.commit()
    await db.refresh(existing_role)
    
    await audit["log_audit"](
        resource_id=str(role_id),
        details={"name": role.name}
    )
    
    return existing_role


@router.delete("/roles/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_role(
    role_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="DELETE", resource_type="role"))
):
    """Delete a role."""
    role = await db.get(Role, role_id)
    
    if not role:
        await audit["log_audit"](
            resource_id=str(role_id),
            success=False,
            details={"error": "Role not found"}
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found",
        )
    
    await audit["log_audit"](resource_id=str(role_id))
    
    await db.delete(role)
    await db.commit()
    return None


@router.get("/users/{user_id}/roles", response_model=List[RoleResponse])
async def get_user_roles(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="user_roles"))
):
    """Get all roles assigned to a user."""
    roles = await db.execute(UserRole.select().where(UserRole.user_id == user_id))
    roles_list = roles.scalars().all()
    
    await audit["log_audit"]()
    
    response = []
    for role in roles_list:
        permissions = []
        for perm_link in role.permissions:
            perm = PermissionResponse(
                id=perm_link.permission.id,
                name=perm_link.permission.name,
                description=perm_link.permission.description,
                created_at=perm_link.created_at,
                updated_at=perm_link.updated_at
            )
            permissions.append(perm)
        
        role_response = RoleResponse(
            id=role.role.id,
            name=role.role.name,
            description=role.role.description,
            permissions=permissions,
            created_at=role.created_at,
            updated_at=role.updated_at
        )
        response.append(role_response)
    
    return response


@router.get("/users/{user_id}/permissions", response_model=UserPermissionResponse)
async def get_user_permissions(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
    audit: dict = Depends(AdminAuditLogger(action="LIST", resource_type="user_permissions"))
):
    """Get all permissions assigned to a user through their roles."""
    permissions = await db.execute(UserPermission.select().where(UserPermission.user_id == user_id))
    permissions_list = permissions.scalars().all()
    
    await audit["log_audit"]()
    
    response = UserPermissionResponse(
        user_id=user_id,
        permissions=[],
        roles=[]
    )
    
    for perm in permissions_list:
        perm_response = PermissionResponse(
            id=perm.permission.id,
            name=perm.permission.name,
            description=perm.permission.description,
            created_at=perm.created_at,
            updated_at=perm.updated_at
        )
        response.permissions.append(perm_response)
    
    roles = await db.execute(UserRole.select().where(UserRole.user_id == user_id))
    roles_list = roles.scalars().all()
    
    for role in roles_list:
        role_response = RoleResponse(
            id=role.role.id,
            name=role.role.name,
            description=role.role.description,
            permissions=[],
            created_at=role.created_at,
            updated_at=role.updated_at
        )
        response.roles.append(role_response)
    
    return response 