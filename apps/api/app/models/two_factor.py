"""
Two-factor authentication models.

This module contains models for handling 2FA functionality.
"""
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
import pyotp
import base64
import os

from app.db.base_class import Base


class TwoFactorAuth(Base):
    """Model for storing 2FA information for users."""
    __tablename__ = "two_factor_auth"
    
    user_id = Column(String, ForeignKey("users.id"), primary_key=True, index=True)
    secret = Column(String(255), nullable=False)  # TOTP secret key (encrypted)
    is_enabled = Column(Boolean, default=False)
    backup_codes = Column(String(1000), nullable=True)  # JSON array of backup codes
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="two_factor_auth")
    
    @staticmethod
    def generate_secret() -> str:
        """
        Generate a new TOTP secret.
        
        Returns:
            str: Base32 encoded secret
        """
        return pyotp.random_base32()
    
    @staticmethod
    def generate_backup_codes(count: int = 8) -> list:
        """
        Generate backup codes for 2FA recovery.
        
        Args:
            count: Number of backup codes to generate
            
        Returns:
            list: List of backup codes
        """
        codes = []
        for _ in range(count):
            # Generate 10-digit random code
            code = "".join([str(ord(c) % 10) for c in base64.b32encode(os.urandom(8)).decode()[:10]])
            codes.append(code)
        return codes
    
    def verify_totp(self, token: str) -> bool:
        """
        Verify a TOTP token.
        
        Args:
            token: 6-digit TOTP token
            
        Returns:
            bool: True if token is valid, False otherwise
        """
        totp = pyotp.TOTP(self.secret)
        return totp.verify(token)
    
    def get_provisioning_uri(self, user_email: str, issuer_name: str = "MelliGold") -> str:
        """
        Get the provisioning URI for setting up TOTP in authentication apps.
        
        Args:
            user_email: User's email for labeling
            issuer_name: Name of the issuing application
            
        Returns:
            str: otpauth:// URI for QR code generation
        """
        totp = pyotp.TOTP(self.secret)
        return totp.provisioning_uri(name=user_email, issuer_name=issuer_name) 