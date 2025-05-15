"""
User model for the MelliGold application.

This module defines the User class for handling user data and authentication.
"""
from datetime import datetime
from typing import Dict, List, Optional
from sqlalchemy import Column, Integer, String, Boolean, DateTime, JSON, Numeric
from sqlalchemy.orm import relationship

from app.db.base_class import Base


class User(Base):
    """
    User model for storing user account information.
    
    Contains basic user data and authentication information.
    """
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    auth0_id = Column(String(100), unique=True, index=True, nullable=False)
    full_name = Column(String(255))
    short_name = Column(String(100))
    phone_number = Column(String(20))
    
    # Profile information
    profile_image = Column(String(500))
    bio = Column(String(1000))
    country = Column(String(2))  # ISO country code
    language = Column(String(5), default="en-US")  # Language preference
    
    # Account status
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    is_superuser = Column(Boolean, default=False)
    has_completed_kyc = Column(Boolean, default=False)
    kyc_level = Column(Integer, default=0)  # 0=none, 1=basic, 2=advanced
    
    # Financial information
    withdrawal_limit = Column(Numeric(precision=18, scale=8), default=1000.0)  # Daily withdrawal limit
    transaction_limit = Column(Numeric(precision=18, scale=8), default=10000.0)  # Single transaction limit
    
    # User preferences
    preferences = Column(JSON, default=dict)
    
    # Timestamps
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)
    
    # Relationships
    payment_methods = relationship("PaymentMethod", back_populates="user", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="user", cascade="all, delete-orphan")
    auto_orders = relationship("AutoOrder", back_populates="user", cascade="all, delete-orphan")
    transactions = relationship("Transaction", foreign_keys="Transaction.user_id", back_populates="user", cascade="all, delete-orphan")
    
    # RBAC relationships
    user_roles = relationship("UserRole", back_populates="user", cascade="all, delete-orphan")
    
    # Two-factor authentication relationship
    two_factor_auth = relationship("TwoFactorAuth", back_populates="user", uselist=False, cascade="all, delete-orphan")
    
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