"""
Payment method models for the MelliGold application.

This module defines models for different payment methods used in transactions.
"""
from datetime import datetime
from typing import Dict, List, Optional
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship

from app.db.base_class import Base


class PaymentMethod(Base):
    """
    Payment method model for storing user payment methods.
    
    This could be bank cards, crypto wallets, or other payment options.
    """
    __tablename__ = "payment_methods"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    method_type = Column(String(20), nullable=False)  # card, crypto, bank_account
    name = Column(String(100), nullable=False)  # Card/bank/wallet name
    
    # For bank cards
    card_number = Column(String(30), nullable=True)  # Last 4 digits for display
    card_holder = Column(String(100), nullable=True)
    expiry_date = Column(String(10), nullable=True)
    
    # For bank accounts
    account_number = Column(String(30), nullable=True)
    iban = Column(String(50), nullable=True)
    swift_code = Column(String(20), nullable=True)
    
    # For crypto wallets
    wallet_address = Column(String(255), nullable=True)
    wallet_network = Column(String(50), nullable=True)  # ETH, BTC, etc.
    
    is_default = Column(Boolean, default=False)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="payment_methods")
    orders = relationship("Order", back_populates="payment_method")
    transactions = relationship("Transaction", back_populates="payment_method")
    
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