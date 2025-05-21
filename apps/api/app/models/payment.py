"""
Payment method models for the MelliGold application.

This module defines models for different payment methods used in transactions.
"""
from datetime import datetime
from typing import Dict, List, Optional, TYPE_CHECKING
from sqlmodel import Field, SQLModel, Column, String, Boolean, DateTime, Relationship

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.orders import Order
    from app.models.transaction import Transaction


class PaymentMethod(SQLModel, table=True):
    """
    Payment method model for storing user payment methods.
    
    This could be bank cards, crypto wallets, or other payment options.
    """
    __tablename__ = "payment_methods"
    
    id: str = Field(primary_key=True, index=True)
    user_id: str = Field(
        sa_column=Column(String, foreign_key="users.id", nullable=False, index=True),
        description="ID of the user who owns this payment method"
    )
    method_type: str = Field(
        sa_column=Column(String(20), nullable=False),
        description="Type of payment method (card, crypto, bank_account)"
    )
    name: str = Field(
        sa_column=Column(String(100), nullable=False),
        description="Card/bank/wallet name"
    )
    
    # For bank cards
    card_number: Optional[str] = Field(
        default=None,
        sa_column=Column(String(30), nullable=True),
        description="Last 4 digits for display"
    )
    card_holder: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100), nullable=True),
        description="Name of the card holder"
    )
    expiry_date: Optional[str] = Field(
        default=None,
        sa_column=Column(String(10), nullable=True),
        description="Card expiry date (MM/YY)"
    )
    
    # For bank accounts
    account_number: Optional[str] = Field(
        default=None,
        sa_column=Column(String(30), nullable=True),
        description="Bank account number"
    )
    iban: Optional[str] = Field(
        default=None,
        sa_column=Column(String(50), nullable=True),
        description="International Bank Account Number"
    )
    swift_code: Optional[str] = Field(
        default=None,
        sa_column=Column(String(20), nullable=True),
        description="SWIFT/BIC code for international transfers"
    )
    
    # For crypto wallets
    wallet_address: Optional[str] = Field(
        default=None,
        sa_column=Column(String(255), nullable=True),
        description="Crypto wallet address"
    )
    wallet_network: Optional[str] = Field(
        default=None,
        sa_column=Column(String(50), nullable=True),
        description="Network type (ETH, BTC, etc.)"
    )
    
    is_default: bool = Field(
        default=False,
        description="Whether this is the default payment method"
    )
    is_verified: bool = Field(
        default=False,
        description="Whether this payment method has been verified"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False),
        description="When the payment method was created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the payment method was last updated"
    )
    
    # SQLModel relationships
    if not TYPE_CHECKING:
        user: "User" = Relationship(back_populates="payment_methods")
        orders: List["Order"] = Relationship(back_populates="payment_method")
        transactions: List["Transaction"] = Relationship(back_populates="payment_method")
    
    def __repr__(self):
        return f"<PaymentMethod {self.id}: {self.method_type} {self.name}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert payment method to dictionary."""
        result = {
            "id": self.id,
            "user_id": self.user_id,
            "method_type": self.method_type,
            "name": self.name,
            "is_default": self.is_default,
            "is_verified": self.is_verified,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }
        
        # Add type-specific fields
        if self.method_type == "card":
            result.update({
                "card_number": self.card_number,
                "card_holder": self.card_holder,
                "expiry_date": self.expiry_date,
            })
        elif self.method_type == "bank_account":
            result.update({
                "account_number": self.account_number,
                "iban": self.iban,
                "swift_code": self.swift_code,
            })
        elif self.method_type == "crypto":
            result.update({
                "wallet_address": self.wallet_address,
                "wallet_network": self.wallet_network,
            })
            
        return result 