"""
LedgerEntry model for double-entry accounting.

This module defines the LedgerEntry class that represents entries in the
accounting ledger, following double-entry accounting principles.
"""
from datetime import datetime
from decimal import Decimal
from typing import Dict, Optional
from sqlalchemy import Column, String, DateTime, Numeric, ForeignKey, Text, Index
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.db.base_class import Base


class LedgerEntry(Base):
    """
    LedgerEntry model for storing double-entry accounting records.
    
    Each entry represents either a debit or credit to an account, with
    the sum of all entries for a transaction required to be zero.
    """
    __tablename__ = "ledger_entries"
    
    id = Column(String, primary_key=True, index=True)
    transaction_id = Column("transactionId", String, ForeignKey("transactions.id", ondelete="CASCADE"), nullable=False, index=True)
    account_id = Column("accountId", String, nullable=False, index=True)
    account_type = Column("accountType", String, nullable=False, index=True)
    amount = Column(Numeric(precision=18, scale=8), nullable=False)  # Positive for credit, negative for debit
    currency = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    metadata = Column(JSONB, nullable=True)
    created_at = Column("createdAt", DateTime, nullable=False, default=datetime.utcnow)
    
    # Relationships
    transaction = relationship("Transaction", back_populates="ledger_entries")
    
    # Indexes
    __table_args__ = (
        Index("ix_ledger_entries_transaction_id", "transactionId"),
        Index("ix_ledger_entries_account_id", "accountId"),
        Index("ix_ledger_entries_account_type", "accountType"),
        Index("ix_ledger_entries_created_at", "createdAt"),
    )
    
    def __repr__(self):
        """Return string representation of LedgerEntry."""
        return f"<LedgerEntry {self.id}: {self.account_type} {self.amount} {self.currency}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert LedgerEntry to dictionary."""
        return {
            "id": self.id,
            "transaction_id": self.transaction_id,
            "account_id": self.account_id,
            "account_type": self.account_type,
            "amount": str(self.amount),  # Convert Decimal to string for JSON serialization
            "currency": self.currency,
            "description": self.description,
            "metadata": self.metadata,
            "created_at": self.created_at.isoformat()
        } 