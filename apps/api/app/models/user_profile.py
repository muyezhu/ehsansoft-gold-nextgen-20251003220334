"""
UserProfile model for the MelliGold application.

This module defines the UserProfile class for handling sensitive user data
with encryption for personally identifiable information (PII).
"""
from datetime import datetime
from typing import Dict, Optional
from sqlalchemy import Column, String, Boolean, Integer, ForeignKey, DateTime, text, Text, Numeric
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import BYTEA
from sqlalchemy.ext.hybrid import hybrid_property

from app.db.base_class import Base
from app.core.config import settings

# Encryption key from environment variable (should be set in production)
ENCRYPTION_KEY = settings.USER_PROFILE_ENCRYPTION_KEY


class UserProfile(Base):
    """
    UserProfile model for storing encrypted personally identifiable information (PII).
    
    Uses pgcrypto to encrypt sensitive data at the database level.
    """
    __tablename__ = "user_profiles"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    
    # Encrypted PII fields - stored as text with pgp_sym_encrypt
    _full_name = Column("fullName", Text)
    _phone_number = Column("phoneNumber", Text)
    _national_id = Column("nationalId", Text)
    _date_of_birth = Column("dateOfBirth", Text)
    _address = Column("address", Text)
    _city = Column("city", Text)
    _postal_code = Column("postalCode", Text)
    
    # Non-encrypted fields
    country = Column(String(2))  # ISO country code - not encrypted for filtering/search
    
    # Encrypted financial details
    _bank_account_number = Column("bankAccountNumber", Text)
    _bank_iban = Column("bankIban", Text)
    
    # KYC-related flags
    is_kyc_verified = Column("isKycVerified", Boolean, default=False)
    kyc_level = Column("kycLevel", Integer, default=0)  # 0=none, 1=basic, 2=advanced
    
    # Financial limits
    withdrawal_limit = Column("withdrawalLimit", Numeric(precision=18, scale=8), default=1000.0)
    transaction_limit = Column("transactionLimit", Numeric(precision=18, scale=8), default=10000.0)
    
    # Timestamps
    created_at = Column("createdAt", DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationship to User
    user = relationship("User", back_populates="profile")
    
    # Hybrid properties for encrypted fields with getters/setters
    
    @hybrid_property
    def full_name(self) -> Optional[str]:
        """Get decrypted full name."""
        if self._full_name is None:
            return None
        return self._decrypt_value(self._full_name)
    
    @full_name.setter
    def full_name(self, value: Optional[str]):
        """Set encrypted full name."""
        if value is None:
            self._full_name = None
        else:
            self._full_name = self._encrypt_value(value)
    
    @hybrid_property
    def phone_number(self) -> Optional[str]:
        """Get decrypted phone number."""
        if self._phone_number is None:
            return None
        return self._decrypt_value(self._phone_number)
    
    @phone_number.setter
    def phone_number(self, value: Optional[str]):
        """Set encrypted phone number."""
        if value is None:
            self._phone_number = None
        else:
            self._phone_number = self._encrypt_value(value)
    
    @hybrid_property
    def national_id(self) -> Optional[str]:
        """Get decrypted national ID."""
        if self._national_id is None:
            return None
        return self._decrypt_value(self._national_id)
    
    @national_id.setter
    def national_id(self, value: Optional[str]):
        """Set encrypted national ID."""
        if value is None:
            self._national_id = None
        else:
            self._national_id = self._encrypt_value(value)
    
    @hybrid_property
    def date_of_birth(self) -> Optional[str]:
        """Get decrypted date of birth."""
        if self._date_of_birth is None:
            return None
        return self._decrypt_value(self._date_of_birth)
    
    @date_of_birth.setter
    def date_of_birth(self, value: Optional[str]):
        """Set encrypted date of birth."""
        if value is None:
            self._date_of_birth = None
        else:
            self._date_of_birth = self._encrypt_value(value)
    
    @hybrid_property
    def address(self) -> Optional[str]:
        """Get decrypted address."""
        if self._address is None:
            return None
        return self._decrypt_value(self._address)
    
    @address.setter
    def address(self, value: Optional[str]):
        """Set encrypted address."""
        if value is None:
            self._address = None
        else:
            self._address = self._encrypt_value(value)
    
    @hybrid_property
    def city(self) -> Optional[str]:
        """Get decrypted city."""
        if self._city is None:
            return None
        return self._decrypt_value(self._city)
    
    @city.setter
    def city(self, value: Optional[str]):
        """Set encrypted city."""
        if value is None:
            self._city = None
        else:
            self._city = self._encrypt_value(value)
    
    @hybrid_property
    def postal_code(self) -> Optional[str]:
        """Get decrypted postal code."""
        if self._postal_code is None:
            return None
        return self._decrypt_value(self._postal_code)
    
    @postal_code.setter
    def postal_code(self, value: Optional[str]):
        """Set encrypted postal code."""
        if value is None:
            self._postal_code = None
        else:
            self._postal_code = self._encrypt_value(value)
    
    @hybrid_property
    def bank_account_number(self) -> Optional[str]:
        """Get decrypted bank account number."""
        if self._bank_account_number is None:
            return None
        return self._decrypt_value(self._bank_account_number)
    
    @bank_account_number.setter
    def bank_account_number(self, value: Optional[str]):
        """Set encrypted bank account number."""
        if value is None:
            self._bank_account_number = None
        else:
            self._bank_account_number = self._encrypt_value(value)
    
    @hybrid_property
    def bank_iban(self) -> Optional[str]:
        """Get decrypted bank IBAN."""
        if self._bank_iban is None:
            return None
        return self._decrypt_value(self._bank_iban)
    
    @bank_iban.setter
    def bank_iban(self, value: Optional[str]):
        """Set encrypted bank IBAN."""
        if value is None:
            self._bank_iban = None
        else:
            self._bank_iban = self._encrypt_value(value)
    
    # Encryption/decryption methods
    def _encrypt_value(self, value: str) -> str:
        """
        Encrypt a value using PostgreSQL's pgp_sym_encrypt function.
        
        This method is meant to be used internally by the hybrid properties.
        The actual encryption happens at the database level using pgcrypto.
        
        Args:
            value: The string value to encrypt
            
        Returns:
            str: SQL expression that will encrypt the value when executed
        """
        if not value:
            return None
            
        # In SQLAlchemy, this creates an SQL expression: pgp_sym_encrypt(value, key)
        # The actual encryption happens in the database
        return text(f"pgp_sym_encrypt('{value}', '{ENCRYPTION_KEY}')").execution_options(literal_binds=True)
    
    def _decrypt_value(self, encrypted_value: str) -> str:
        """
        Decrypt a value using PostgreSQL's pgp_sym_decrypt function.
        
        This method assumes the value was encrypted using pgp_sym_encrypt.
        
        Args:
            encrypted_value: The encrypted string value
            
        Returns:
            str: The decrypted value
        """
        if not encrypted_value:
            return None
            
        # Create SQL expression to decrypt the value using pgp_sym_decrypt
        return text(f"pgp_sym_decrypt({encrypted_value}::bytea, '{ENCRYPTION_KEY}')").execution_options(literal_binds=True)
    
    def __repr__(self):
        """Return string representation of UserProfile."""
        return f"<UserProfile {self.id}: user_id={self.user_id}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert UserProfile to dictionary with decrypted values."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "full_name": self.full_name,
            "phone_number": self.phone_number,
            "national_id": self.national_id,
            "date_of_birth": self.date_of_birth,
            "address": self.address,
            "city": self.city,
            "postal_code": self.postal_code,
            "country": self.country,
            "bank_account_number": self.bank_account_number,
            "bank_iban": self.bank_iban,
            "is_kyc_verified": self.is_kyc_verified,
            "kyc_level": self.kyc_level,
            "withdrawal_limit": str(self.withdrawal_limit) if self.withdrawal_limit is not None else None,
            "transaction_limit": str(self.transaction_limit) if self.transaction_limit is not None else None,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }
    
    @property
    def public_profile(self) -> Dict:
        """Return limited public profile information."""
        return {
            "user_id": self.user_id,
            "country": self.country,
            "is_kyc_verified": self.is_kyc_verified,
            "kyc_level": self.kyc_level
        } 