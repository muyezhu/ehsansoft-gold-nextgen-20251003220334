from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.services.permissions import PermissionService
from app.auth.dependencies import get_current_active_user, has_permission
from app.models.user import User


router = APIRouter()


class PermissionResponse(BaseModel):
    id: int
    name: str
    description: str
    resource_type: str
    permission_type: str


class RolePermissionResponse(BaseModel):
    id: int
    name: str
    description: str
    is_system_role: bool
    permissions: List[PermissionResponse]


class RoleCreateRequest(BaseModel):
    name: str
    description: str
    permissions: List[str]


class RoleUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    permissions: Optional[List[str]] = None


class UserRoleAssignRequest(BaseModel):
    user_id: str
    role_name: str


@router.get("/roles", response_model=List[RolePermissionResponse])
async def get_all_roles(
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("system:read"))
):
    """Get all roles with their permissions."""
    roles = await permission_service.get_all_roles()
    
    # We need to manually construct the response with permissions
    response = []
    for role in roles:
        permissions = []
        for perm_link in role.permissions:
            perm = PermissionResponse(
                id=perm_link.id,
                name=perm_link.name,
                description=perm_link.description,
                resource_type=perm_link.resource_type.value,
                permission_type=perm_link.permission_type.value
            )
            permissions.append(perm)
        
        role_response = RolePermissionResponse(
            id=role.id,
            name=role.name,
            description=role.description,
            is_system_role=role.is_system_role,
            permissions=permissions
        )
        response.append(role_response)
    
    return response


@router.get("/roles/{role_id}", response_model=RolePermissionResponse)
async def get_role_by_id(
    role_id: int,
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("system:read"))
):
    """Get a specific role by ID."""
    role = await permission_service.get_role_by_id(role_id)
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Role with ID {role_id} not found"
        )
    
    permissions = []
    for perm_link in role.permissions:
        perm = PermissionResponse(
            id=perm_link.id,
            name=perm_link.name,
            description=perm_link.description,
            resource_type=perm_link.resource_type.value,
            permission_type=perm_link.permission_type.value
        )
        permissions.append(perm)
    
    return RolePermissionResponse(
        id=role.id,
        name=role.name,
        description=role.description,
        is_system_role=role.is_system_role,
        permissions=permissions
    )


@router.post("/roles", response_model=RolePermissionResponse, status_code=status.HTTP_201_CREATED)
async def create_role(
    request: RoleCreateRequest,
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("system:write"))
):
    """Create a new role."""
    role = await permission_service.create_role(
        name=request.name,
        description=request.description,
        permissions=request.permissions
    )
    
    permissions = []
    for perm_link in role.permissions:
        perm = PermissionResponse(
            id=perm_link.id,
            name=perm_link.name,
            description=perm_link.description,
            resource_type=perm_link.resource_type.value,
            permission_type=perm_link.permission_type.value
        )
        permissions.append(perm)
    
    return RolePermissionResponse(
        id=role.id,
        name=role.name,
        description=role.description,
        is_system_role=role.is_system_role,
        permissions=permissions
    )


@router.put("/roles/{role_id}", response_model=RolePermissionResponse)
async def update_role(
    role_id: int,
    request: RoleUpdateRequest,
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("system:write"))
):
    """Update a role."""
    # Convert the request to a dict for the service
    update_data = request.dict(exclude_unset=True)
    
    role = await permission_service.update_role(role_id, update_data)
    
    permissions = []
    for perm_link in role.permissions:
        perm = PermissionResponse(
            id=perm_link.id,
            name=perm_link.name,
            description=perm_link.description,
            resource_type=perm_link.resource_type.value,
            permission_type=perm_link.permission_type.value
        )
        permissions.append(perm)
    
    return RolePermissionResponse(
        id=role.id,
        name=role.name,
        description=role.description,
        is_system_role=role.is_system_role,
        permissions=permissions
    )


@router.delete("/roles/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_role(
    role_id: int,
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("system:admin"))
):
    """Delete a role."""
    await permission_service.delete_role(role_id)
    return None


@router.get("/permissions", response_model=List[PermissionResponse])
async def get_all_permissions(
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("system:read"))
):
    """Get all available permissions."""
    permissions = await permission_service.get_all_permissions()
    
    return [
        PermissionResponse(
            id=perm.id,
            name=perm.name,
            description=perm.description,
            resource_type=perm.resource_type.value,
            permission_type=perm.permission_type.value
        )
        for perm in permissions
    ]


@router.post("/users/roles", status_code=status.HTTP_204_NO_CONTENT)
async def assign_role_to_user(
    request: UserRoleAssignRequest,
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("user:admin"))
):
    """Assign a role to a user."""
    await permission_service.assign_role_to_user(request.user_id, request.role_name)
    return None


@router.delete("/users/{user_id}/roles/{role_name}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_role_from_user(
    user_id: str,
    role_name: str,
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("user:admin"))
):
    """Remove a role from a user."""
    await permission_service.remove_role_from_user(user_id, role_name)
    return None


@router.get("/users/{user_id}/roles", response_model=List[RolePermissionResponse])
async def get_user_roles(
    user_id: str,
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("user:read"))
):
    """Get all roles assigned to a user."""
    roles = await permission_service.get_user_roles(user_id)
    
    # We need to manually construct the response with permissions
    response = []
    for role in roles:
        permissions = []
        for perm_link in role.permissions:
            perm = PermissionResponse(
                id=perm_link.id,
                name=perm_link.name,
                description=perm_link.description,
                resource_type=perm_link.resource_type.value,
                permission_type=perm_link.permission_type.value
            )
            permissions.append(perm)
        
        role_response = RolePermissionResponse(
            id=role.id,
            name=role.name,
            description=role.description,
            is_system_role=role.is_system_role,
            permissions=permissions
        )
        response.append(role_response)
    
    return response


@router.get("/users/{user_id}/permissions")
async def get_user_permissions(
    user_id: str,
    permission_service: PermissionService = Depends(),
    _: User = Depends(has_permission("user:read"))
):
    """Get all permissions assigned to a user through their roles."""
    permissions = await permission_service.get_user_permissions(user_id)
    return {"permissions": list(permissions)} 