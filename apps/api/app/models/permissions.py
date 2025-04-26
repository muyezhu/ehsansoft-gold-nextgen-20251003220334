from enum import Enum
from typing import List, Optional
from sqlmodel import Field, Relationship, SQLModel
from datetime import datetime


class PermissionType(str, Enum):
    """Types of permissions available in the system."""
    READ = "read"
    WRITE = "write"
    DELETE = "delete"
    ADMIN = "admin"


class ResourceType(str, Enum):
    """Types of resources that can have permissions."""
    USER = "user"
    ORDER = "order"
    WALLET = "wallet"
    CONTENT = "content"
    ANALYTICS = "analytics"
    SYSTEM = "system"
    KYC = "kyc"


class Permission(SQLModel, table=True):
    """Permission model defining specific actions on resources."""
    __tablename__ = "permissions"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True, unique=True)
    description: str
    resource_type: ResourceType
    permission_type: PermissionType
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    roles: List["Role"] = Relationship(back_populates="permissions", link_model="RolePermissionLink")


class Role(SQLModel, table=True):
    """Role model defining a collection of permissions."""
    __tablename__ = "roles"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True, unique=True)
    description: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    is_system_role: bool = Field(default=False)  # Indicates if this is a predefined system role
    
    # Relationships
    permissions: List["Permission"] = Relationship(back_populates="roles", link_model="RolePermissionLink")
    users: List["User"] = Relationship(back_populates="roles", link_model="UserRoleLink")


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

    user_id: Optional[str] = Field(
        default=None, foreign_key="users.id", primary_key=True
    )
    role_id: Optional[int] = Field(
        default=None, foreign_key="roles.id", primary_key=True
    )
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: Optional[datetime] = Field(default=None)  # For temporary role assignments


# Predefined system roles
SYSTEM_ROLES = {
    "SUPER_ADMIN": {
        "description": "Full access to all features and data",
        "permissions": []  # Will be populated with all permissions
    },
    "ADMIN": {
        "description": "Administrative access to most platform features",
        "permissions": []  # Will be populated with most permissions except system
    },
    "SUPPORT": {
        "description": "Customer support role with limited administrative access",
        "permissions": [
            # User management
            ("user", "read"),
            ("kyc", "read"),
            # Order management
            ("order", "read"),
            # Content management
            ("content", "read"),
            ("content", "write"),
        ]
    },
    "CONTENT_EDITOR": {
        "description": "Can create and edit content",
        "permissions": [
            ("content", "read"),
            ("content", "write"),
        ]
    },
    "ANALYST": {
        "description": "Can view analytics and reports",
        "permissions": [
            ("analytics", "read"),
            ("user", "read"),
            ("order", "read"),
        ]
    },
    "USER": {
        "description": "Regular user with no administrative privileges",
        "permissions": []
    }
}


# Initial permissions to create
INITIAL_PERMISSIONS = [
    # User permissions
    {"name": "user:read", "description": "View user information", "resource_type": ResourceType.USER, "permission_type": PermissionType.READ},
    {"name": "user:write", "description": "Create or edit user information", "resource_type": ResourceType.USER, "permission_type": PermissionType.WRITE},
    {"name": "user:delete", "description": "Delete user accounts", "resource_type": ResourceType.USER, "permission_type": PermissionType.DELETE},
    {"name": "user:admin", "description": "Full access to user management", "resource_type": ResourceType.USER, "permission_type": PermissionType.ADMIN},
    
    # Order permissions
    {"name": "order:read", "description": "View orders", "resource_type": ResourceType.ORDER, "permission_type": PermissionType.READ},
    {"name": "order:write", "description": "Create or edit orders", "resource_type": ResourceType.ORDER, "permission_type": PermissionType.WRITE},
    {"name": "order:delete", "description": "Delete orders", "resource_type": ResourceType.ORDER, "permission_type": PermissionType.DELETE},
    {"name": "order:admin", "description": "Full access to order management", "resource_type": ResourceType.ORDER, "permission_type": PermissionType.ADMIN},
    
    # Wallet permissions
    {"name": "wallet:read", "description": "View wallet information", "resource_type": ResourceType.WALLET, "permission_type": PermissionType.READ},
    {"name": "wallet:write", "description": "Modify wallet balances", "resource_type": ResourceType.WALLET, "permission_type": PermissionType.WRITE},
    {"name": "wallet:admin", "description": "Full access to wallet management", "resource_type": ResourceType.WALLET, "permission_type": PermissionType.ADMIN},
    
    # Content permissions
    {"name": "content:read", "description": "View content", "resource_type": ResourceType.CONTENT, "permission_type": PermissionType.READ},
    {"name": "content:write", "description": "Create or edit content", "resource_type": ResourceType.CONTENT, "permission_type": PermissionType.WRITE},
    {"name": "content:delete", "description": "Delete content", "resource_type": ResourceType.CONTENT, "permission_type": PermissionType.DELETE},
    {"name": "content:admin", "description": "Full access to content management", "resource_type": ResourceType.CONTENT, "permission_type": PermissionType.ADMIN},
    
    # Analytics permissions
    {"name": "analytics:read", "description": "View analytics", "resource_type": ResourceType.ANALYTICS, "permission_type": PermissionType.READ},
    {"name": "analytics:admin", "description": "Full access to analytics", "resource_type": ResourceType.ANALYTICS, "permission_type": PermissionType.ADMIN},
    
    # System permissions
    {"name": "system:read", "description": "View system settings", "resource_type": ResourceType.SYSTEM, "permission_type": PermissionType.READ},
    {"name": "system:write", "description": "Modify system settings", "resource_type": ResourceType.SYSTEM, "permission_type": PermissionType.WRITE},
    {"name": "system:admin", "description": "Full access to system settings", "resource_type": ResourceType.SYSTEM, "permission_type": PermissionType.ADMIN},
    
    # KYC permissions
    {"name": "kyc:read", "description": "View KYC information", "resource_type": ResourceType.KYC, "permission_type": PermissionType.READ},
    {"name": "kyc:write", "description": "Process KYC verifications", "resource_type": ResourceType.KYC, "permission_type": PermissionType.WRITE},
    {"name": "kyc:admin", "description": "Full access to KYC management", "resource_type": ResourceType.KYC, "permission_type": PermissionType.ADMIN},
] 