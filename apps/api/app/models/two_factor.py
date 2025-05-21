"""
Two-factor authentication models.

This module defines models for two-factor authentication (2FA) mechanisms.
"""
from datetime import datetime
import pyotp
import qrcode
from io import BytesIO
import base64
from typing import Optional, TYPE_CHECKING
from sqlmodel import Field, SQLModel, Column, ForeignKey, Relationship
from sqlalchemy import String, Boolean, DateTime, Integer

if TYPE_CHECKING:
    from app.models.user import User


class TwoFactorAuth(SQLModel, table=True):
    """
    Two-factor authentication model.
    
    Stores TOTP secrets and configuration for user two-factor authentication.
    """
    __tablename__ = "two_factor_auth"
    
    id: int = Field(primary_key=True)
    user_id: int = Field(
        sa_column=Column(Integer, ForeignKey("users.id"), unique=True, index=True),
        description="ID of the user"
    )
    secret: str = Field(
        sa_column=Column(String(32), nullable=False),
        description="TOTP secret key"
    )
    is_enabled: bool = Field(
        default=False,
        description="Whether 2FA is currently enabled"
    )
    backup_codes: Optional[str] = Field(
        default=None,
        sa_column=Column(String(500)),
        description="Comma-separated backup codes"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False),
        description="When 2FA was set up"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When 2FA was last updated"
    )
    last_used_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime, nullable=True),
        description="When 2FA was last used successfully"
    )
    
    # Relationships
    if not TYPE_CHECKING:
        user: "User" = Relationship(back_populates="two_factor_auth")
    
    def generate_totp(self) -> str:
        """
        Generate a new TOTP token.
        
        Returns:
            str: 6-digit TOTP code
        """
        totp = pyotp.TOTP(self.secret)
        return totp.now()
    
    def verify_totp(self, token: str) -> bool:
        """
        Verify a TOTP token.
        
        Args:
            token: 6-digit OTP token to verify
            
        Returns:
            bool: True if token is valid, False otherwise
        """
        totp = pyotp.TOTP(self.secret)
        return totp.verify(token)
    
    def generate_qr_code(self, email: str, issuer: str = "MelliGold") -> str:
        """
        Generate a QR code for setting up 2FA in authenticator apps.
        
        Args:
            email: User's email for identification in authenticator app
            issuer: Name of the application
            
        Returns:
            str: Base64-encoded QR code image
        """
        totp = pyotp.TOTP(self.secret)
        provisioning_uri = totp.provisioning_uri(name=email, issuer_name=issuer)
        
        # Generate QR code
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(provisioning_uri)
        qr.make(fit=True)
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Convert to base64 for frontend display
        buffered = BytesIO()
        img.save(buffered, format="PNG")
        img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
        
        return f"data:image/png;base64,{img_str}"
    
    def generate_backup_codes(self, count: int = 8) -> str:
        """
        Generate backup codes for account recovery.
        
        Args:
            count: Number of backup codes to generate
            
        Returns:
            str: Comma-separated backup codes
        """
        codes = []
        for _ in range(count):
            codes.append(pyotp.random_base32()[:8].upper())
        
        self.backup_codes = ",".join(codes)
        return self.backup_codes 