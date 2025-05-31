"""
User model for the MelliGold application.

This module defines the User class for handling user data and authentication.
"""
from datetime import datetime
from typing import Dict, List, Optional, TYPE_CHECKING
from sqlmodel import Field, SQLModel, Column, String, Boolean, DateTime, JSON, Numeric, Integer, Relationship

if TYPE_CHECKING:
    from app.models.payment import PaymentMethod
    from app.models.orders import Order
    from app.models.auto_order import AutoOrder
    from app.models.transaction import Transaction
    from app.models.permissions import UserRole
    from app.models.two_factor import TwoFactorAuth
    from app.models.notification import Notification # Added import
    from app.models.kyc import KYCVerification # Added KYCVerification import


class User(SQLModel, table=True):
    """
    User model for storing user account information.
    
    Contains basic user data and authentication information.
    """
    __tablename__ = "users"
    
    id: int = Field(primary_key=True, index=True)
    email: str = Field(
        sa_column=Column(String(255), unique=True, index=True, nullable=False),
        description="User's email address"
    )
    auth0_id: str = Field(
        sa_column=Column(String(100), unique=True, index=True, nullable=False),
        description="Auth0 user identifier"
    )
    full_name: Optional[str] = Field(
        sa_column=Column(String(255)),
        description="User's full name"
    )
    short_name: Optional[str] = Field(
        sa_column=Column(String(100)),
        description="User's preferred display name"
    )
    phone_number: Optional[str] = Field(
        sa_column=Column(String(20)),
        description="User's contact phone number"
    )
    
    # Profile information
    profile_image: Optional[str] = Field(
        sa_column=Column(String(500)),
        description="URL to user's profile image"
    )
    bio: Optional[str] = Field(
        sa_column=Column(String(1000)),
        description="User's biographical information"
    )
    country: Optional[str] = Field(
        sa_column=Column(String(2)),
        description="ISO country code"
    )
    language: str = Field(
        default="en-US",
        sa_column=Column(String(5)),
        description="Language preference"
    )
    
    # Account status
    is_active: bool = Field(
        default=True, 
        description="Whether the user account is active"
    )
    is_verified: bool = Field(
        default=False,
        description="Whether the user's email/phone is verified"
    )
    is_superuser: bool = Field(
        default=False,
        description="Whether the user has superuser permissions"
    )
    has_completed_kyc: bool = Field(
        default=False,
        description="Whether the user has completed KYC verification"
    )
    kyc_level: int = Field(
        default=0,
        description="KYC verification level: 0=none, 1=basic, 2=advanced"
    )
    
    # Financial information
    withdrawal_limit: float = Field(
        default=1000.0,
        sa_column=Column(Numeric(precision=18, scale=8)),
        description="Daily withdrawal limit"
    )
    transaction_limit: float = Field(
        default=10000.0,
        sa_column=Column(Numeric(precision=18, scale=8)),
        description="Single transaction limit"
    )
    
    # User preferences
    preferences: Dict = Field(
        default_factory=dict,
        sa_column=Column(JSON),
        description="User preferences and settings"
    )
    
    # Timestamps
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False),
        description="When the user account was created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the user account was last updated"
    )
    last_login: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime, nullable=True),
        description="When the user last logged in"
    )
    
    # SQLModel relationships are defined here, but linked after the classes are defined
    if not TYPE_CHECKING:
        # These will be populated with proper Relationship objects after class definition
        payment_methods: List["PaymentMethod"] = Relationship(
            back_populates="user", 
            sa_relationship_kwargs={"cascade": "all, delete-orphan"}
        )
        orders: List["Order"] = Relationship(
            back_populates="user", 
            sa_relationship_kwargs={"cascade": "all, delete-orphan"}
        )
        auto_orders: List["AutoOrder"] = Relationship(
            back_populates="user", 
            sa_relationship_kwargs={"cascade": "all, delete-orphan"}
        )
        transactions: List["Transaction"] = Relationship(
            back_populates="user", 
            sa_relationship_kwargs={
                "cascade": "all, delete-orphan",
                "foreign_keys": "Transaction.user_id"
            }
        )
        user_roles: List["UserRole"] = Relationship(
            back_populates="user", 
            sa_relationship_kwargs={"cascade": "all, delete-orphan"}
        )
        two_factor_auth: Optional["TwoFactorAuth"] = Relationship(
            back_populates="user", 
            sa_relationship_kwargs={
                "uselist": False,
                "cascade": "all, delete-orphan"
            }
        )
        notifications: List["Notification"] = Relationship(
            back_populates="user",
            sa_relationship_kwargs={"cascade": "all, delete-orphan"}
        )
        kyc_verification: Optional["KYCVerification"] = Relationship(
            back_populates="user",
            sa_relationship_kwargs={"uselist": False, "cascade": "all, delete-orphan"}
        )
    
    def __repr__(self):
        return f"<User {self.id}: {self.email}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert user to dictionary."""
        return {
            "id": self.id,
            "email": self.email,
            "full_name": self.full_name,
            "short_name": self.short_name,
            "phone_number": self.phone_number,
            "profile_image": self.profile_image,
            "bio": self.bio,
            "country": self.country,
            "language": self.language,
            "is_active": self.is_active,
            "is_verified": self.is_verified,
            "is_superuser": self.is_superuser,
            "has_completed_kyc": self.has_completed_kyc,
            "kyc_level": self.kyc_level,
            "withdrawal_limit": str(self.withdrawal_limit) if self.withdrawal_limit is not None else None,
            "transaction_limit": str(self.transaction_limit) if self.transaction_limit is not None else None,
            "preferences": self.preferences,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "last_login": self.last_login.isoformat() if self.last_login else None,
            "has_2fa": self.has_2fa
        }
    
    @property
    def public_profile(self) -> Dict:
        """Return public profile information."""
        return {
            "id": self.id,
            "full_name": self.full_name,
            "short_name": self.short_name,
            "profile_image": self.profile_image,
            "bio": self.bio,
            "country": self.country
        }
    
    @property
    def has_2fa(self) -> bool:
        """Check if user has 2FA enabled."""
        return self.two_factor_auth is not None and self.two_factor_auth.is_enabled
    
    def verify_otp(self, token: str) -> bool:
        """
        Verify an OTP token for two-factor authentication.
        
        Args:
            token: 6-digit OTP token
            
        Returns:
            bool: True if token is valid, False otherwise
        """
        if not self.has_2fa:
            return False
        
        return self.two_factor_auth.verify_totp(token)
    
    def has_permission(self, permission: str) -> bool:
        """
        Check if the user has a specific permission through any assigned role.
        
        Args:
            permission: Permission string to check
            
        Returns:
            bool: True if user has permission, False otherwise
        """
        if self.is_superuser:
            return True
            
        for user_role in self.user_roles:
            if user_role.role and permission in user_role.role.permissions:
                return True
                
        return False
    
    def get_permissions(self) -> List[str]:
        """
        Get all permissions the user has through their assigned roles.
        
        Returns:
            List[str]: List of permission strings
        """
        if self.is_superuser:
            # Super users have all permissions
            from app.models.permissions import PermissionEnum
            return [p.value for p in PermissionEnum]
            
        permissions = set()
        for user_role in self.user_roles:
            if user_role.role and user_role.role.permissions:
                permissions.update(user_role.role.permissions)
                
        return list(permissions) 