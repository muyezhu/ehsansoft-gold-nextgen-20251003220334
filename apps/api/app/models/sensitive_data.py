"""
Models for handling sensitive user data with column-level encryption.
These models map to the user_sensitive_data table with encrypted columns.
"""
from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4
from sqlmodel import Field, SQLModel, Column, Text


class UserSensitiveDataBase(SQLModel):
    """Base model for sensitive user data with encrypted fields"""
    user_id: str = Field(
        foreign_key="users.id", 
        unique=True, 
        description="User ID this sensitive data belongs to"
    )
    
    # Encrypted fields - these are stored as encrypted values in the database
    # but represented as clear text in the application
    full_address: Optional[str] = None
    phone_number: Optional[str] = None
    card_number: Optional[str] = None
    bank_account: Optional[str] = None
    national_id: Optional[str] = None
    tax_id: Optional[str] = None


class UserSensitiveData(SQLModel, table=True):
    """Database model for sensitive user data with encrypted columns"""
    __tablename__ = "user_sensitive_data"
    
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    user_id: str = Field(foreign_key="users.id", unique=True, index=True)
    
    # Encrypted columns in the database
    encrypted_full_address: Optional[str] = Field(default=None, sa_column=Column(Text))
    encrypted_phone_number: Optional[str] = Field(default=None, sa_column=Column(Text))
    encrypted_card_number: Optional[str] = Field(default=None, sa_column=Column(Text))
    encrypted_bank_account: Optional[str] = Field(default=None, sa_column=Column(Text))
    encrypted_national_id: Optional[str] = Field(default=None, sa_column=Column(Text))
    encrypted_tax_id: Optional[str] = Field(default=None, sa_column=Column(Text))
    
    # Timestamps
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class UserSensitiveDataCreate(UserSensitiveDataBase):
    """Schema for creating sensitive user data (cleartext version)"""
    pass


class UserSensitiveDataUpdate(SQLModel):
    """Schema for updating sensitive user data (cleartext version)"""
    full_address: Optional[str] = None
    phone_number: Optional[str] = None
    card_number: Optional[str] = None
    bank_account: Optional[str] = None
    national_id: Optional[str] = None
    tax_id: Optional[str] = None


class UserSensitiveDataRead(UserSensitiveDataBase):
    """Schema for reading sensitive user data (cleartext version)"""
    id: UUID
    created_at: datetime
    updated_at: datetime 