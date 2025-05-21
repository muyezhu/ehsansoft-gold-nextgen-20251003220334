"""
Transaction models for the MelliGold application.

This module defines the Transaction class for persisting financial transaction data.
"""
from enum import Enum
from datetime import datetime
from typing import Dict, List, Optional, TYPE_CHECKING
from sqlmodel import Field, SQLModel, Column, String, Float, DateTime, ForeignKey, Text, Numeric, Boolean, Integer, Relationship

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.payment import PaymentMethod
    from app.models.orders import Order
    from app.models.ledger_entry import LedgerEntry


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


class Transaction(SQLModel, table=True):
    """
    Transaction model for financial operations.
    
    Each transaction represents a movement of funds in or out of a user's account.
    """
    __tablename__ = "transactions"
    
    id: str = Field(primary_key=True, index=True)
    user_id: int = Field(
        sa_column=Column(Integer, ForeignKey("users.id"), nullable=False, index=True),
        description="ID of the user who initiated the transaction"
    )
    transaction_type: str = Field(
        sa_column=Column(String(20), nullable=False, index=True),
        description="Type of transaction (deposit, withdrawal, etc.)"
    )
    amount: float = Field(
        sa_column=Column(Numeric(precision=18, scale=8), nullable=False),
        description="Amount of the transaction"
    )
    currency: str = Field(
        sa_column=Column(String(10), nullable=False, index=True),
        description="Currency of the transaction"
    )
    status: str = Field(
        default="pending",
        sa_column=Column(String(20), nullable=False, index=True),
        description="Current status of the transaction"
    )
    description: Optional[str] = Field(
        default=None,
        sa_column=Column(Text, nullable=True),
        description="Human-readable description of the transaction"
    )
    reference_id: str = Field(
        sa_column=Column(String(100), unique=True, index=True),
        description="External reference ID for this transaction"
    )
    payment_method_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String, ForeignKey("payment_methods.id"), nullable=True),
        description="ID of the payment method used"
    )
    recipient_id: Optional[int] = Field(
        default=None,
        sa_column=Column(Integer, ForeignKey("users.id"), nullable=True),
        description="ID of the recipient user (for transfers)"
    )
    order_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String, ForeignKey("orders.id"), nullable=True),
        description="ID of the associated order (if applicable)"
    )
    signature: Optional[str] = Field(
        default=None,
        sa_column=Column(String(255), nullable=True),
        description="HMAC signature for security"
    )
    ledger_balanced: Optional[bool] = Field(
        default=None,
        sa_column=Column(Boolean, nullable=True),
        description="Flag to indicate if ledger entries are balanced"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False),
        description="When the transaction was created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the transaction was last updated"
    )
    completed_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime, nullable=True),
        description="When the transaction was completed"
    )
    
    # Relationships
    if not TYPE_CHECKING:
        user: "User" = Relationship(
            back_populates="transactions",
            sa_relationship_kwargs={"foreign_keys": "[Transaction.user_id]"}
        )
        recipient: Optional["User"] = Relationship(
            sa_relationship_kwargs={
                "foreign_keys": "[Transaction.recipient_id]",
                "backref": "received_transfers"
            }
        )
        payment_method: Optional["PaymentMethod"] = Relationship(back_populates="transactions")
        order: Optional["Order"] = Relationship(back_populates="transactions")
        ledger_entries: List["LedgerEntry"] = Relationship(
            back_populates="transaction",
            sa_relationship_kwargs={"cascade": "all, delete-orphan"}
        )
    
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