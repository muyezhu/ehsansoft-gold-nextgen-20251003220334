from typing import List, Optional, Dict, Any, Set
from fastapi import Depends, HTTPException, status
from sqlmodel import Session, select

from app.db.session import get_session
from app.models.permissions import (
    Permission, Role, RolePermissionLink, UserRoleLink,
    INITIAL_PERMISSIONS, SYSTEM_ROLES, ResourceType, PermissionType
)
from app.models.user import User


class PermissionService:
    def __init__(self, session: Session = Depends(get_session)):
        self.session = session
    
    async def initialize_permissions(self) -> None:
        """Initialize the permission system with default roles and permissions."""
        # Create initial permissions if they don't exist
        for permission_data in INITIAL_PERMISSIONS:
            existing_permission = self.session.exec(
                select(Permission).where(Permission.name == permission_data["name"])
            ).first()
            
            if not existing_permission:
                permission = Permission(**permission_data)
                self.session.add(permission)
        
        self.session.commit()
        
        # Fetch all permissions for role assignment
        all_permissions = self.session.exec(select(Permission)).all()
        permissions_by_name = {p.name: p for p in all_permissions}
        
        # Create system roles
        for role_name, role_data in SYSTEM_ROLES.items():
            existing_role = self.session.exec(
                select(Role).where(Role.name == role_name)
            ).first()
            
            if not existing_role:
                role = Role(
                    name=role_name,
                    description=role_data["description"],
                    is_system_role=True
                )
                self.session.add(role)
                self.session.commit()
                
                # For SUPER_ADMIN, add all permissions
                if role_name == "SUPER_ADMIN":
                    for permission in all_permissions:
                        link = RolePermissionLink(role_id=role.id, permission_id=permission.id)
                        self.session.add(link)
                
                # For ADMIN, add all permissions except system:admin
                elif role_name == "ADMIN":
                    for permission in all_permissions:
                        if not (permission.resource_type == ResourceType.SYSTEM and 
                                permission.permission_type == PermissionType.ADMIN):
                            link = RolePermissionLink(role_id=role.id, permission_id=permission.id)
                            self.session.add(link)
                
                # For other roles, add specified permissions
                else:
                    for resource_type, permission_type in role_data["permissions"]:
                        permission_name = f"{resource_type}:{permission_type}"
                        if permission_name in permissions_by_name:
                            link = RolePermissionLink(
                                role_id=role.id, 
                                permission_id=permissions_by_name[permission_name].id
                            )
                            self.session.add(link)
        
        self.session.commit()
    
    async def get_user_permissions(self, user_id: str) -> Set[str]:
        """Get all permission names assigned to a user through their roles."""
        # Query to get all permissions for a user through their roles
        query = (
            select(Permission.name)
            .join(RolePermissionLink, Permission.id == RolePermissionLink.permission_id)
            .join(Role, Role.id == RolePermissionLink.role_id)
            .join(UserRoleLink, Role.id == UserRoleLink.role_id)
            .where(UserRoleLink.user_id == user_id)
        )
        
        results = self.session.exec(query).all()
        return set(results)
    
    async def get_user_roles(self, user_id: str) -> List[Role]:
        """Get all roles assigned to a user."""
        query = (
            select(Role)
            .join(UserRoleLink, Role.id == UserRoleLink.role_id)
            .where(UserRoleLink.user_id == user_id)
        )
        
        return self.session.exec(query).all()
    
    async def has_permission(self, user_id: str, permission_name: str) -> bool:
        """Check if a user has a specific permission."""
        user_permissions = await self.get_user_permissions(user_id)
        return permission_name in user_permissions
    
    async def assign_role_to_user(self, user_id: str, role_name: str) -> None:
        """Assign a role to a user."""
        # Get the role
        role = self.session.exec(
            select(Role).where(Role.name == role_name)
        ).first()
        
        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Role with name {role_name} not found"
            )
        
        # Check if the user already has this role
        existing_link = self.session.exec(
            select(UserRoleLink).where(
                UserRoleLink.user_id == user_id,
                UserRoleLink.role_id == role.id
            )
        ).first()
        
        if not existing_link:
            # Create the link
            link = UserRoleLink(user_id=user_id, role_id=role.id)
            self.session.add(link)
            self.session.commit()
    
    async def remove_role_from_user(self, user_id: str, role_name: str) -> None:
        """Remove a role from a user."""
        # Get the role
        role = self.session.exec(
            select(Role).where(Role.name == role_name)
        ).first()
        
        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Role with name {role_name} not found"
            )
        
        # Find the link
        link = self.session.exec(
            select(UserRoleLink).where(
                UserRoleLink.user_id == user_id,
                UserRoleLink.role_id == role.id
            )
        ).first()
        
        if link:
            self.session.delete(link)
            self.session.commit()
    
    async def create_role(self, name: str, description: str, permissions: List[str]) -> Role:
        """Create a new role with specified permissions."""
        # Check if role already exists
        existing_role = self.session.exec(
            select(Role).where(Role.name == name)
        ).first()
        
        if existing_role:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Role with name {name} already exists"
            )
        
        # Create the role
        role = Role(name=name, description=description)
        self.session.add(role)
        self.session.commit()
        self.session.refresh(role)
        
        # Assign permissions
        for permission_name in permissions:
            permission = self.session.exec(
                select(Permission).where(Permission.name == permission_name)
            ).first()
            
            if permission:
                link = RolePermissionLink(role_id=role.id, permission_id=permission.id)
                self.session.add(link)
        
        self.session.commit()
        return role
    
    async def update_role(self, role_id: int, data: Dict[str, Any]) -> Role:
        """Update a role's details and permissions."""
        # Get the role
        role = self.session.exec(
            select(Role).where(Role.id == role_id)
        ).first()
        
        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Role with ID {role_id} not found"
            )
        
        # Update basic fields
        if "name" in data:
            role.name = data["name"]
        if "description" in data:
            role.description = data["description"]
        
        self.session.commit()
        
        # Update permissions if provided
        if "permissions" in data:
            # First, remove all existing permissions
            self.session.exec(
                select(RolePermissionLink).where(RolePermissionLink.role_id == role.id)
            ).delete()
            
            # Then add the new ones
            for permission_name in data["permissions"]:
                permission = self.session.exec(
                    select(Permission).where(Permission.name == permission_name)
                ).first()
                
                if permission:
                    link = RolePermissionLink(role_id=role.id, permission_id=permission.id)
                    self.session.add(link)
        
        self.session.commit()
        self.session.refresh(role)
        return role
    
    async def delete_role(self, role_id: int) -> None:
        """Delete a role if it's not a system role."""
        # Get the role
        role = self.session.exec(
            select(Role).where(Role.id == role_id)
        ).first()
        
        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Role with ID {role_id} not found"
            )
        
        # Don't allow deletion of system roles
        if role.is_system_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="System roles cannot be deleted"
            )
        
        # Delete the role
        self.session.delete(role)
        self.session.commit()
    
    async def get_all_roles(self) -> List[Role]:
        """Get all roles in the system."""
        return self.session.exec(select(Role)).all()
    
    async def get_all_permissions(self) -> List[Permission]:
        """Get all permissions in the system."""
        return self.session.exec(select(Permission)).all()
    
    async def get_role_by_id(self, role_id: int) -> Optional[Role]:
        """Get a role by ID."""
        return self.session.exec(
            select(Role).where(Role.id == role_id)
        ).first()
    
    async def get_role_by_name(self, role_name: str) -> Optional[Role]:
        """Get a role by name."""
        return self.session.exec(
            select(Role).where(Role.name == role_name)
        ).first()
    
    async def get_permission_by_name(self, permission_name: str) -> Optional[Permission]:
        """Get a permission by name."""
        return self.session.exec(
            select(Permission).where(Permission.name == permission_name)
        ).first() 