"""
Permissions and role-based access control (RBAC) models.

This module defines the permission and role system for user authorization.
"""
from enum import Enum
from typing import List, Optional, Dict, Any, Set
from datetime import datetime
from sqlmodel import Field, Relationship, SQLModel, Column, Field, ForeignKey
from sqlalchemy import String, Boolean, Text, DateTime, JSON, Enum as SQLAEnum
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.sql import func

from app.core.database import db_session


class PermissionType(str, Enum):
    """Types of permissions available in the system."""
    READ = "read"
    WRITE = "write"
    DELETE = "delete"
    ADMIN = "admin"
    APPROVE = "approve"
    REJECT = "reject"
    EXECUTE = "execute"


class ResourceType(str, Enum):
    """Types of resources in the system that can have permissions."""
    USER = "user"
    ROLE = "role"
    ORDER = "order"
    WALLET = "wallet"
    TRANSACTION = "transaction"
    CONTENT = "content"
    KYC = "kyc"
    SYSTEM = "system"
    ANALYTICS = "analytics"
    SETTING = "setting"
    PRICE = "price"
    REPORT = "report"
    AUDIT = "audit"
    RISK = "risk"
    NOTIFICATION = "notification"


class Permission(SQLModel, table=True):
    """Permission model defining specific actions on resources."""
    __tablename__ = "permissions"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True, unique=True)
    description: str
    resource_type: ResourceType = Field(sa_column=Column(SQLAEnum(ResourceType)))
    permission_type: PermissionType = Field(sa_column=Column(SQLAEnum(PermissionType)))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    roles: List["Role"] = Relationship(back_populates="permissions", link_model="RolePermissionLink")


class Role(SQLModel, table=True):
    """Role model defining a collection of permissions."""
    __tablename__ = "roles"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True, unique=True)
    description: str = Field(sa_column=Column(Text, nullable=True))
    permissions_array: List[str] = Field(
        default=[],
        sa_column=Column(ARRAY(String), nullable=False, default=[]),
        description="Array of permission codes"
    )
    is_system_role: bool = Field(default=False, description="Indicates if this is a predefined system role")
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime(timezone=True), server_default=func.now())
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime(timezone=True), onupdate=func.now())
    )
    
    # Relationships
    permissions: List["Permission"] = Relationship(back_populates="roles", link_model="RolePermissionLink")
    users: List["User"] = Relationship(back_populates="roles", link_model="UserRoleLink")
    user_roles: List["UserRole"] = Relationship(back_populates="role")
    
    def has_permission(self, permission: "PermissionEnum") -> bool:
        """Check if this role has a specific permission."""
        return permission.value in self.permissions_array
    
    def add_permission(self, permission: "PermissionEnum") -> None:
        """Add a permission to this role."""
        if permission.value not in self.permissions_array:
            self.permissions_array.append(permission.value)
    
    def remove_permission(self, permission: "PermissionEnum") -> None:
        """Remove a permission from this role."""
        if permission.value in self.permissions_array:
            self.permissions_array.remove(permission.value)
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert role to dictionary."""
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "permissions": self.permissions_array,
            "is_system_role": self.is_system_role,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class RolePermissionLink(SQLModel, table=True):
    """Link table for the many-to-many relationship between roles and permissions."""
    __tablename__ = "role_permission_links"

    role_id: Optional[int] = Field(
        default=None, foreign_key="roles.id", primary_key=True
    )
    permission_id: Optional[int] = Field(
        default=None, foreign_key="permissions.id", primary_key=True
    )
    created_at: datetime = Field(default_factory=datetime.utcnow)


class UserRoleLink(SQLModel, table=True):
    """Link table for the many-to-many relationship between users and roles."""
    __tablename__ = "user_role_links"

    user_id: Optional[int] = Field(
        default=None, foreign_key="users.id", primary_key=True
    )
    role_id: Optional[int] = Field(
        default=None, foreign_key="roles.id", primary_key=True
    )
    created_at: datetime = Field(default_factory=datetime.utcnow)


class UserRole(SQLModel, table=True):
    """UserRole model for the many-to-many relationship between users and roles"""
    __tablename__ = "user_roles"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", nullable=False)
    role_id: int = Field(foreign_key="roles.id", nullable=False)
    assigned_by: Optional[int] = Field(
        default=None, 
        foreign_key="users.id", 
        nullable=True,
        description="Admin who assigned the role"
    )
    assigned_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime(timezone=True), server_default=func.now())
    )
    
    # Relationships
    role: Optional["Role"] = Relationship(back_populates="user_roles")
    user: Optional["User"] = Relationship(
        sa_relationship_kwargs={"foreign_keys": "[UserRole.user_id]"}
    )
    assigner: Optional["User"] = Relationship(
        sa_relationship_kwargs={"foreign_keys": "[UserRole.assigned_by]", "backref": "assigned_roles"}
    )
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert user role to dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "role_id": self.role_id,
            "role_name": self.role.name if self.role else None,
            "assigned_by": self.assigned_by,
            "assigned_at": self.assigned_at.isoformat() if self.assigned_at else None
        }


# Define a function to generate permission codes
def permission_code(resource: ResourceType, action: PermissionType) -> str:
    """Generate a standardized permission code string."""
    return f"{resource.value}:{action.value}"


# Predefined system roles with their permissions
SYSTEM_ROLES = {
    "SUPER_ADMIN": {
        "description": "Full access to all features and data",
        "is_system_role": True,
        "permissions": []  # Will be populated with all permissions
    },
    "ADMIN": {
        "description": "Administrative access to most platform features",
        "is_system_role": True,
        "permissions": []  # Will be populated with most permissions except system critical ones
    },
    "SUPPORT": {
        "description": "Customer support role with limited administrative access",
        "is_system_role": True,
        "permissions": [
            # User management
            permission_code(ResourceType.USER, PermissionType.READ),
            permission_code(ResourceType.KYC, PermissionType.READ),
            # Order management
            permission_code(ResourceType.ORDER, PermissionType.READ),
            # Content management
            permission_code(ResourceType.CONTENT, PermissionType.READ),
            permission_code(ResourceType.CONTENT, PermissionType.WRITE),
            # Wallet management (view only)
            permission_code(ResourceType.WALLET, PermissionType.READ),
            # Transaction management (view only)
            permission_code(ResourceType.TRANSACTION, PermissionType.READ),
        ]
    },
    "CONTENT_EDITOR": {
        "description": "Can create and edit content",
        "is_system_role": True,
        "permissions": [
            permission_code(ResourceType.CONTENT, PermissionType.READ),
            permission_code(ResourceType.CONTENT, PermissionType.WRITE),
            permission_code(ResourceType.CONTENT, PermissionType.DELETE),
        ]
    },
    "ANALYST": {
        "description": "Can view analytics and reports",
        "is_system_role": True,
        "permissions": [
            permission_code(ResourceType.ANALYTICS, PermissionType.READ),
            permission_code(ResourceType.USER, PermissionType.READ),
            permission_code(ResourceType.ORDER, PermissionType.READ),
            permission_code(ResourceType.TRANSACTION, PermissionType.READ),
            permission_code(ResourceType.REPORT, PermissionType.READ),
        ]
    },
    "USER": {
        "description": "Regular user with no administrative privileges",
        "is_system_role": True,
        "permissions": []
    }
}


# Generate all permission combinations to pre-populate
def generate_all_permission_combinations():
    """Generate all valid resource and permission type combinations."""
    combinations = []
    
    # Standard permission patterns that apply to most resources
    standard_patterns = {
        PermissionType.READ: "View {resource} details",
        PermissionType.WRITE: "Create and modify {resource}s",
        PermissionType.DELETE: "Delete {resource}s",
        PermissionType.ADMIN: "Full administrative access to {resource}s",
    }
    
    # Generate standard permissions for all resources
    for resource in ResourceType:
        for action, description_template in standard_patterns.items():
            # Skip certain combinations that don't make sense
            if (resource == ResourceType.SYSTEM and action == PermissionType.DELETE):
                continue
                
            description = description_template.format(resource=resource.value)
            combinations.append((resource.value, action.value, description))
    
    # Add special permission combinations
    special_combinations = [
        # KYC specific
        (ResourceType.KYC.value, PermissionType.APPROVE.value, "Approve KYC verifications"),
        (ResourceType.KYC.value, PermissionType.REJECT.value, "Reject KYC verifications"),
        
        # Wallet specific
        (ResourceType.WALLET.value, PermissionType.EXECUTE.value, "Execute transactions on wallets"),
        
        # Risk specific
        (ResourceType.RISK.value, PermissionType.APPROVE.value, "Approve flagged transactions"),
        (ResourceType.RISK.value, PermissionType.REJECT.value, "Reject flagged transactions"),
    ]
    
    combinations.extend(special_combinations)
    return combinations


class PermissionEnum(Enum):
    # User Management
    VIEW_USERS = permission_code(ResourceType.USER, PermissionType.READ)
    CREATE_USER = permission_code(ResourceType.USER, PermissionType.WRITE)
    EDIT_USER = permission_code(ResourceType.USER, PermissionType.WRITE)
    DELETE_USER = permission_code(ResourceType.USER, PermissionType.DELETE)
    ADMIN_USERS = permission_code(ResourceType.USER, PermissionType.ADMIN)
    
    # Role Management
    VIEW_ROLES = permission_code(ResourceType.ROLE, PermissionType.READ)
    CREATE_ROLE = permission_code(ResourceType.ROLE, PermissionType.WRITE)
    EDIT_ROLE = permission_code(ResourceType.ROLE, PermissionType.WRITE)
    DELETE_ROLE = permission_code(ResourceType.ROLE, PermissionType.DELETE)
    ADMIN_ROLES = permission_code(ResourceType.ROLE, PermissionType.ADMIN)
    
    # Order Management
    VIEW_ORDERS = permission_code(ResourceType.ORDER, PermissionType.READ)
    CREATE_ORDER = permission_code(ResourceType.ORDER, PermissionType.WRITE)
    EDIT_ORDER = permission_code(ResourceType.ORDER, PermissionType.WRITE)
    CANCEL_ORDER = permission_code(ResourceType.ORDER, PermissionType.DELETE)
    ADMIN_ORDERS = permission_code(ResourceType.ORDER, PermissionType.ADMIN)
    
    # Wallet Management
    VIEW_WALLET = permission_code(ResourceType.WALLET, PermissionType.READ)
    MODIFY_WALLET = permission_code(ResourceType.WALLET, PermissionType.WRITE)
    ADMIN_WALLET = permission_code(ResourceType.WALLET, PermissionType.ADMIN)
    EXECUTE_WALLET_TXN = permission_code(ResourceType.WALLET, PermissionType.EXECUTE)
    
    # Transaction Management
    VIEW_TRANSACTIONS = permission_code(ResourceType.TRANSACTION, PermissionType.READ)
    CREATE_TRANSACTION = permission_code(ResourceType.TRANSACTION, PermissionType.WRITE)
    ADMIN_TRANSACTIONS = permission_code(ResourceType.TRANSACTION, PermissionType.ADMIN)
    
    # KYC Management
    VIEW_KYC = permission_code(ResourceType.KYC, PermissionType.READ)
    EDIT_KYC = permission_code(ResourceType.KYC, PermissionType.WRITE)
    APPROVE_KYC = permission_code(ResourceType.KYC, PermissionType.APPROVE)
    REJECT_KYC = permission_code(ResourceType.KYC, PermissionType.REJECT)
    ADMIN_KYC = permission_code(ResourceType.KYC, PermissionType.ADMIN)
    
    # Content Management
    VIEW_CONTENT = permission_code(ResourceType.CONTENT, PermissionType.READ)
    CREATE_CONTENT = permission_code(ResourceType.CONTENT, PermissionType.WRITE)
    EDIT_CONTENT = permission_code(ResourceType.CONTENT, PermissionType.WRITE)
    DELETE_CONTENT = permission_code(ResourceType.CONTENT, PermissionType.DELETE)
    ADMIN_CONTENT = permission_code(ResourceType.CONTENT, PermissionType.ADMIN)
    
    # System Management
    VIEW_SYSTEM = permission_code(ResourceType.SYSTEM, PermissionType.READ)
    MODIFY_SYSTEM = permission_code(ResourceType.SYSTEM, PermissionType.WRITE)
    ADMIN_SYSTEM = permission_code(ResourceType.SYSTEM, PermissionType.ADMIN)
    
    # Analytics
    VIEW_ANALYTICS = permission_code(ResourceType.ANALYTICS, PermissionType.READ)
    ADMIN_ANALYTICS = permission_code(ResourceType.ANALYTICS, PermissionType.ADMIN)
    
    # Settings
    VIEW_SETTINGS = permission_code(ResourceType.SETTING, PermissionType.READ)
    MODIFY_SETTINGS = permission_code(ResourceType.SETTING, PermissionType.WRITE)
    
    # Prices
    VIEW_PRICES = permission_code(ResourceType.PRICE, PermissionType.READ)
    MODIFY_PRICES = permission_code(ResourceType.PRICE, PermissionType.WRITE)
    
    # Reports
    VIEW_REPORTS = permission_code(ResourceType.REPORT, PermissionType.READ)
    CREATE_REPORTS = permission_code(ResourceType.REPORT, PermissionType.WRITE)
    
    # Audit
    VIEW_AUDIT_LOGS = permission_code(ResourceType.AUDIT, PermissionType.READ)
    
    # Risk Management
    VIEW_RISK = permission_code(ResourceType.RISK, PermissionType.READ)
    APPROVE_RISK = permission_code(ResourceType.RISK, PermissionType.APPROVE)
    REJECT_RISK = permission_code(ResourceType.RISK, PermissionType.REJECT)
    ADMIN_RISK = permission_code(ResourceType.RISK, PermissionType.ADMIN)
    
    # Notifications
    VIEW_NOTIFICATIONS = permission_code(ResourceType.NOTIFICATION, PermissionType.READ)
    SEND_NOTIFICATIONS = permission_code(ResourceType.NOTIFICATION, PermissionType.WRITE)


async def user_has_permission(user, permission: PermissionEnum) -> bool:
    """
    Check if a user has a specific permission through any of their roles.
    
    Args:
        user: The user object to check permissions for.
        permission: The permission to check.
        
    Returns:
        bool: True if the user has the permission, False otherwise.
    """
    if user.is_superuser:
        return True
        
    # Check if user has any roles that have this permission
    user_roles = user.user_roles if hasattr(user, "user_roles") else []
    
    for user_role in user_roles:
        if user_role.role.has_permission(permission):
            return True
            
    return False


async def get_user_permissions(user, db) -> Set[str]:
    """
    Get all permissions for a user from their roles.
    
    Args:
        user: The user object to get permissions for.
        db: Database session.
        
    Returns:
        Set[str]: Set of permission codes the user has.
    """
    if user.is_superuser:
        # Superusers have all permissions
        return {perm.value for perm in PermissionEnum}
        
    all_permissions = set()
    user_roles = user.user_roles if hasattr(user, "user_roles") else []
    
    for user_role in user_roles:
        role = user_role.role
        all_permissions.update(role.permissions_array)
            
    return all_permissions


async def initialize_permissions_and_roles(db_session):
    """
    Initialize the system with predefined permissions and roles.
    
    Args:
        db_session: Database session.
    """
    # Generate all permission combinations
    all_combinations = generate_all_permission_combinations()
    all_permissions = {}
    
    # Create permissions if they don't exist
    for resource, action, description in all_combinations:
        perm_name = f"{resource}:{action}"
        
        # Check if permission already exists
        permission = await db_session.execute(f"SELECT id FROM permissions WHERE name = '{perm_name}'")
        permission = permission.scalar_one_or_none()
        
        if not permission:
            # Create new permission
            new_permission = Permission(
                name=perm_name,
                description=description,
                resource_type=resource,
                permission_type=action
            )
            db_session.add(new_permission)
            await db_session.flush()
            all_permissions[perm_name] = new_permission
    
    # Create system roles if they don't exist
    for role_name, role_data in SYSTEM_ROLES.items():
        # Check if role already exists
        role = await db_session.execute(f"SELECT id FROM roles WHERE name = '{role_name}'")
        role = role.scalar_one_or_none()
        
        if not role:
            # Create role
            new_role = Role(
                name=role_name,
                description=role_data["description"],
                is_system_role=role_data["is_system_role"],
                permissions_array=role_data["permissions"]
            )
            
            # For SUPER_ADMIN, add all permissions
            if role_name == "SUPER_ADMIN":
                new_role.permissions_array = [perm.value for perm in PermissionEnum]
            
            # For ADMIN, add all permissions except critical system ones
            elif role_name == "ADMIN":
                admin_permissions = [perm.value for perm in PermissionEnum 
                                   if perm != PermissionEnum.ADMIN_SYSTEM]
                new_role.permissions_array = admin_permissions
            
            db_session.add(new_role)
    
    await db_session.commit()


def register_permission_init(app):
    """
    Register the permission initialization function to run on app startup.
    
    Args:
        app: The FastAPI application.
    """
    @app.on_event("startup")
    async def initialize_permissions():
        """Initialize permissions and roles on app startup."""
        async with db_session() as session:
            await initialize_permissions_and_roles(session) 