from enum import Enum
from typing import List, Optional, Dict, Any, Set
from sqlmodel import Field, Relationship, SQLModel
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Table, Text, DateTime, JSON, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.sql import func

from app.core.database import Base


class PermissionType(str, Enum):
    """Types of permissions available in the system."""
    READ = "read"
    WRITE = "write"
    DELETE = "delete"
    ADMIN = "admin"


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

    user_id: Optional[int] = Field(
        default=None, foreign_key="users.id", primary_key=True
    )
    role_id: Optional[int] = Field(
        default=None, foreign_key="roles.id", primary_key=True
    )
    created_at: datetime = Field(default_factory=datetime.utcnow)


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


# Permission combinations to pre-populate
PERMISSION_COMBINATIONS = [
    # User resource permissions
    ("user", "read", "View user details"),
    ("user", "write", "Create and modify users"),
    ("user", "delete", "Delete users"),
    ("user", "admin", "Manage user accounts"),
    
    # Role resource permissions
    ("role", "read", "View roles"),
    ("role", "write", "Create and modify roles"),
    ("role", "delete", "Delete roles"),
    ("role", "admin", "Manage role system"),
    
    # Order resource permissions
    ("order", "read", "View orders"),
    ("order", "write", "Create and modify orders"),
    ("order", "delete", "Cancel or delete orders"),
    ("order", "admin", "Manage all orders"),
    
    # Wallet resource permissions
    ("wallet", "read", "View wallet details"),
    ("wallet", "write", "Modify wallet balances"),
    ("wallet", "admin", "Manage all wallets"),
    
    # Transaction resource permissions
    ("transaction", "read", "View transactions"),
    ("transaction", "write", "Create transactions"),
    ("transaction", "admin", "Manage all transactions"),
    
    # Content resource permissions
    ("content", "read", "View content"),
    ("content", "write", "Create and modify content"),
    ("content", "delete", "Delete content"),
    ("content", "admin", "Manage all content"),
    
    # KYC resource permissions
    ("kyc", "read", "View KYC information"),
    ("kyc", "write", "Process KYC verifications"),
    ("kyc", "admin", "Manage KYC system"),
    
    # System resource permissions
    ("system", "read", "View system settings"),
    ("system", "write", "Modify system settings"),
    ("system", "admin", "Full system administration"),
    
    # Analytics resource permissions
    ("analytics", "read", "View analytics data"),
    ("analytics", "admin", "Manage analytics system"),
]


# Permission Enum defining all possible permissions in the system
class PermissionEnum(Enum):
    # User Management
    VIEW_USERS = "view_users"
    CREATE_USER = "create_user"
    EDIT_USER = "edit_user"
    DELETE_USER = "delete_user"
    
    # Role Management
    VIEW_ROLES = "view_roles"
    CREATE_ROLE = "create_role"
    EDIT_ROLE = "edit_role"
    DELETE_ROLE = "delete_role"
    ASSIGN_ROLE = "assign_role"
    
    # Order Management
    VIEW_ORDERS = "view_orders"
    CREATE_ORDER = "create_order" 
    EDIT_ORDER = "edit_order"
    CANCEL_ORDER = "cancel_order"
    VIEW_ALL_ORDERS = "view_all_orders"  # Admin permission to see all users' orders
    
    # Wallet Management
    VIEW_WALLET = "view_wallet"
    DEPOSIT_FUNDS = "deposit_funds"
    WITHDRAW_FUNDS = "withdraw_funds"
    TRANSFER_FUNDS = "transfer_funds"
    
    # Transaction Management
    VIEW_TRANSACTIONS = "view_transactions"
    VIEW_ALL_TRANSACTIONS = "view_all_transactions"  # Admin permission
    
    # KYC Management
    VIEW_KYC = "view_kyc"
    APPROVE_KYC = "approve_kyc"
    REJECT_KYC = "reject_kyc"
    
    # Content Management
    VIEW_CONTENT = "view_content"
    CREATE_CONTENT = "create_content"
    EDIT_CONTENT = "edit_content"
    DELETE_CONTENT = "delete_content"
    PUBLISH_CONTENT = "publish_content"
    
    # Admin Dashboard
    VIEW_ADMIN_DASHBOARD = "view_admin_dashboard"
    VIEW_METRICS = "view_metrics"
    VIEW_SYSTEM_LOGS = "view_system_logs"
    MANAGE_SETTINGS = "manage_settings"
    
    # Price Management
    VIEW_PRICES = "view_prices"
    EDIT_PRICES = "edit_prices"
    
    # Audit
    VIEW_AUDIT_LOGS = "view_audit_logs"


# Role model
class Role(Base):
    """Role model for RBAC system"""
    __tablename__ = "roles"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    permissions = Column(ARRAY(String), nullable=False, default=[])
    is_system_role = Column(Boolean, default=False)  # System roles cannot be deleted
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user_roles = relationship("UserRole", back_populates="role", cascade="all, delete-orphan")
    
    def has_permission(self, permission: PermissionEnum) -> bool:
        """Check if this role has a specific permission"""
        return permission.value in self.permissions
    
    def add_permission(self, permission: PermissionEnum) -> None:
        """Add a permission to this role"""
        if permission.value not in self.permissions:
            self.permissions.append(permission.value)
    
    def remove_permission(self, permission: PermissionEnum) -> None:
        """Remove a permission from this role"""
        if permission.value in self.permissions:
            self.permissions.remove(permission.value)
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert role to dictionary representation"""
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "permissions": self.permissions,
            "is_system_role": self.is_system_role,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }


# UserRole model
class UserRole(Base):
    """UserRole model for the many-to-many relationship between users and roles"""
    __tablename__ = "user_roles"
    
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    role_id = Column(Integer, ForeignKey("roles.id"), primary_key=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    role = relationship("Role", back_populates="user_roles")
    user = relationship("User", back_populates="user_roles")


# Update the User model to include the relationship
from app.models.user import User
User.user_roles = relationship("UserRole", foreign_keys=[UserRole.user_id], back_populates="user")


# Helper function to check if a user has a permission
def user_has_permission(user: User, permission: PermissionEnum) -> bool:
    """
    Check if a user has a specific permission through any of their assigned roles
    
    Args:
        user: The user to check
        permission: The permission to check for
        
    Returns:
        bool: True if the user has the permission, False otherwise
    """
    # Super users have all permissions
    if hasattr(user, 'is_superuser') and user.is_superuser:
        return True
        
    for user_role in user.user_roles:
        if user_role.role.has_permission(permission):
            return True
    return False


# Helper function to get all permissions for a user
def get_user_permissions(user: User) -> Set[str]:
    """
    Get all permissions assigned to a user through their roles
    
    Args:
        user: The user to get permissions for
        
    Returns:
        Set[str]: Set of permission values
    """
    # Super users have all permissions
    if hasattr(user, 'is_superuser') and user.is_superuser:
        return {perm.value for perm in PermissionEnum}
        
    permissions = set()
    for user_role in user.user_roles:
        permissions.update(user_role.role.permissions)
    return permissions


# Function to initialize default permissions and roles in the database
async def initialize_permissions_and_roles(db_session):
    """
    Initialize the default permissions and roles in the database.
    This should be called during application startup.
    
    Args:
        db_session: Database session
    """
    from sqlalchemy.future import select
    
    # Create permissions
    for resource_type, permission_type, description in PERMISSION_COMBINATIONS:
        # Check if permission already exists
        permission_name = f"{resource_type}:{permission_type}"
        existing_permission = await db_session.execute(
            select(Permission).where(Permission.name == permission_name)
        )
        if existing_permission.scalars().first() is None:
            new_permission = Permission(
                name=permission_name,
                description=description,
                resource_type=resource_type,
                permission_type=permission_type,
            )
            db_session.add(new_permission)
    
    # Create system roles
    for role_name, role_data in SYSTEM_ROLES.items():
        # Check if role already exists
        existing_role = await db_session.execute(
            select(Role).where(Role.name == role_name)
        )
        if existing_role.scalars().first() is None:
            # Create role
            new_role = Role(
                name=role_name,
                description=role_data["description"],
                is_system_role=True,
            )
            db_session.add(new_role)
            await db_session.commit()  # Commit to get ID
            
            # Add permissions for role
            if role_name == "SUPER_ADMIN":
                # Super admin gets all permissions
                all_permissions = await db_session.execute(select(Permission))
                for permission in all_permissions.scalars().all():
                    link = RolePermissionLink(role_id=new_role.id, permission_id=permission.id)
                    db_session.add(link)
            elif role_name == "ADMIN":
                # Admin gets all non-system permissions
                admin_permissions = await db_session.execute(
                    select(Permission).where(Permission.resource_type != "system")
                )
                for permission in admin_permissions.scalars().all():
                    link = RolePermissionLink(role_id=new_role.id, permission_id=permission.id)
                    db_session.add(link)
            else:
                # Other roles get specific permissions
                for resource_type, permission_type in role_data["permissions"]:
                    permission = await db_session.execute(
                        select(Permission).where(
                            Permission.resource_type == resource_type,
                            Permission.permission_type == permission_type
                        )
                    )
                    permission = permission.scalars().first()
                    if permission:
                        link = RolePermissionLink(role_id=new_role.id, permission_id=permission.id)
                        db_session.add(link)
    
    # Commit all changes
    await db_session.commit()


# Register a startup event to initialize permissions and roles
def register_permission_init(app):
    """
    Register the permission initialization function as a startup event
    
    Args:
        app: FastAPI application instance
    """
    @app.on_event("startup")
    async def initialize_permissions():
        from app.db.session import get_db_session
        async with get_db_session() as session:
            await initialize_permissions_and_roles(session) 