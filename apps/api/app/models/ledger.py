"""
Ledger models for double-entry accounting system.
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, Dict, Any
from sqlalchemy import Column, String, Text, DateTime, Numeric, ForeignKey, Index
from sqlmodel import Field, SQLModel

class LedgerEntry(SQLModel, table=True):
    """
    Model for ledger entries in the double-entry accounting system.
    
    Each financial transaction creates at least two ledger entries:
    - A debit entry (positive amount)
    - A credit entry (negative amount)
    
    The sum of all entries for a transaction should always be zero,
    ensuring that money is neither created nor destroyed.
    """
    __tablename__ = "ledger_entries"
    
    id: str = Field(primary_key=True)
    account: str = Field(
        sa_column=Column(String(100), index=True),
        description="Account name (e.g., 'user_wallet', 'platform_fees')"
    )
    amount: Decimal = Field(
        sa_column=Column(Numeric(18, 6), nullable=False),
        description="Transaction amount (positive for debit, negative for credit)"
    )
    transaction_id: str = Field(
        sa_column=Column(String(100), index=True),
        description="ID of the related transaction"
    )
    reference_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100), index=True),
        description="Optional reference ID (e.g., order ID, withdrawal ID)"
    )
    description: Optional[str] = Field(
        default=None,
        sa_column=Column(Text),
        description="Optional description of the entry"
    )
    user_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100), index=True),
        description="ID of the user associated with this entry (if applicable)"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the entry was created"
    )
    
    # Create additional indices for common queries
    __table_args__ = (
        Index('idx_ledger_account_user', 'account', 'user_id'),
        Index('idx_ledger_created_at', 'created_at'),
    )
    
    @property
    def as_dict(self) -> Dict[str, Any]:
        """Convert the model instance to a dictionary."""
        return {
            "id": self.id,
            "account": self.account,
            "amount": self.amount,
            "transaction_id": self.transaction_id,
            "reference_id": self.reference_id,
            "description": self.description,
            "user_id": self.user_id,
            "created_at": self.created_at.isoformat() if self.created_at else None
        } 