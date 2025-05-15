"""
Transaction models for the MelliGold application.

This module defines the Transaction class for persisting financial transaction data.
"""
from enum import Enum
from datetime import datetime
from typing import Dict, Optional
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Numeric, Boolean
from sqlalchemy.orm import relationship

from app.db.base_class import Base


class TransactionType(str, Enum):
    """Type of financial transaction."""
    DEPOSIT = "deposit"
    WITHDRAWAL = "withdrawal"
    TRANSFER = "transfer"
    ORDER_SETTLEMENT = "order_settlement"
    REFUND = "refund"
    FEE = "fee"
    ADJUSTMENT = "adjustment"


class TransactionStatus(str, Enum):
    """Status of a transaction in its lifecycle."""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELED = "canceled"
    REFUNDED = "refunded"


class Transaction(Base):
    """
    Transaction model for financial operations.
    
    Each transaction represents a movement of funds in or out of a user's account.
    """
    __tablename__ = "transactions"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    transaction_type = Column(String(20), nullable=False, index=True)
    amount = Column(Numeric(precision=18, scale=8), nullable=False)
    currency = Column(String(10), nullable=False, index=True)
    status = Column(String(20), nullable=False, index=True, default="pending")
    description = Column(Text, nullable=True)
    reference_id = Column(String(100), unique=True, index=True)
    payment_method_id = Column(String, ForeignKey("payment_methods.id"), nullable=True)
    recipient_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    order_id = Column(String, ForeignKey("orders.id"), nullable=True)
    signature = Column(String(255), nullable=True)  # HMAC signature for security
    ledger_balanced = Column(Boolean, nullable=True)  # Flag to indicate if ledger entries are balanced
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    
    # Relationships
    user = relationship("User", foreign_keys=[user_id], back_populates="transactions")
    recipient = relationship("User", foreign_keys=[recipient_id], backref="received_transfers")
    payment_method = relationship("PaymentMethod", back_populates="transactions")
    order = relationship("Order", back_populates="transactions")
    ledger_entries = relationship("LedgerEntry", back_populates="transaction", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Transaction {self.id}: {self.transaction_type} {self.amount} {self.currency}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert transaction to dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "transaction_type": self.transaction_type,
            "amount": str(self.amount) if self.amount is not None else None,
            "currency": self.currency,
            "status": self.status,
            "description": self.description,
            "reference_id": self.reference_id,
            "payment_method_id": self.payment_method_id,
            "recipient_id": self.recipient_id,
            "order_id": self.order_id,
            "ledger_balanced": self.ledger_balanced,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "completed_at": self.completed_at.isoformat() if self.completed_at else None
        } 