"""
LedgerEntry model for double-entry accounting.

This module defines the LedgerEntry class that represents entries in the
accounting ledger, following double-entry accounting principles.
"""
from datetime import datetime
from decimal import Decimal
from typing import Dict, Optional, TYPE_CHECKING
from sqlmodel import Field, SQLModel, Column, ForeignKey, Relationship
from sqlalchemy import String, DateTime, Numeric, Text, Index, Integer
from sqlalchemy.dialects.postgresql import JSONB

if TYPE_CHECKING:
    from app.models.transaction import Transaction
    from app.models.chart_of_accounts import Account


class LedgerEntry(SQLModel, table=True):
    """
    LedgerEntry model for storing double-entry accounting records.
    
    Each entry represents either a debit or credit to an account, with
    the sum of all entries for a transaction required to be zero.
    """
    __tablename__ = "ledger_entries"
    
    id: str = Field(primary_key=True, index=True)
    transaction_id: str = Field(
        sa_column=Column("transactionId", String, ForeignKey("transactions.id", ondelete="CASCADE"), nullable=False, index=True),
        description="ID of the associated transaction"
    )
    
    # Legacy field - will be eventually removed after data migration complete
    account: Optional[str] = Field(
        default=None,
        sa_column=Column(String, nullable=True, index=True),
        description="Legacy account identifier (to be removed)"
    )
    
    # New reference to formal chart of accounts
    account_id: int = Field(
        sa_column=Column("accountId", Integer, ForeignKey("accounts.id"), nullable=False, index=True),
        description="Reference to the formal chart of accounts"
    )
    
    account_type: str = Field(
        sa_column=Column("accountType", String, nullable=False, index=True),
        description="Type of account (asset, liability, equity, revenue, expense)"
    )
    amount: Decimal = Field(
        sa_column=Column(Numeric(precision=18, scale=8), nullable=False),
        description="Amount of the entry (positive for credit, negative for debit)"
    )
    currency: str = Field(
        description="Currency of the entry"
    )
    description: Optional[str] = Field(
        default=None,
        sa_column=Column(Text, nullable=True),
        description="Human-readable description of the entry"
    )
    metadata: Optional[Dict] = Field(
        default=None,
        sa_column=Column(JSONB, nullable=True),
        description="Additional metadata for the entry"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column("createdAt", DateTime, nullable=False),
        description="When the entry was created"
    )
    
    # Relationships
    if not TYPE_CHECKING:
        transaction: "Transaction" = Relationship(back_populates="ledger_entries")
        account_obj: "Account" = Relationship(
            sa_relationship_kwargs={"foreign_keys": "[LedgerEntry.account_id]"}
        )
    
    # SQLModel doesn't directly support __table_args__ for indexes, but we can define them in a migration
    # This is for reference:
    # __table_args__ = (
    #     Index("ix_ledger_entries_transaction_id", "transactionId"),
    #     Index("ix_ledger_entries_account", "account"),  # Legacy index
    #     Index("ix_ledger_entries_account_id", "accountId"),  # New index
    #     Index("ix_ledger_entries_account_type", "accountType"),
    #     Index("ix_ledger_entries_created_at", "createdAt"),
    # )
    
    def __repr__(self):
        """Return string representation of LedgerEntry."""
        return f"<LedgerEntry {self.id}: {self.account_type} {self.amount} {self.currency}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert LedgerEntry to dictionary."""
        return {
            "id": self.id,
            "transaction_id": self.transaction_id,
            "account": self.account,  # Legacy field
            "account_id": self.account_id,
            "account_code": self.account_obj.code if self.account_obj else None,
            "account_name": self.account_obj.name if self.account_obj else None,
            "account_type": self.account_type,
            "amount": str(self.amount),  # Convert Decimal to string for JSON serialization
            "currency": self.currency,
            "description": self.description,
            "metadata": self.metadata,
            "created_at": self.created_at.isoformat()
        } 