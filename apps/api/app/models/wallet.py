"""
Wallet models for the MelliGold application.

This module defines wallet-related models for handling user funds across
different currencies. Each user can have multiple wallets, one per currency type.
"""
from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import Optional
from sqlmodel import Field, SQLModel, Column, String, Text, Boolean, DateTime, ForeignKey, Numeric, Integer


class CurrencyType(str, Enum):
    """Types of currencies supported in the system"""
    XAU = "XAU"  # Gold
    IRT = "IRT"  # Iranian Rial Toman
    USD = "USD"  # US Dollar


class TransactionDirection(str, Enum):
    """Direction of a wallet transaction (in or out)"""
    IN = "in"
    OUT = "out"


class Wallet(SQLModel, table=True):
    """
    Model representing a user's wallet for a specific currency.
    Each user can have multiple wallets, one per currency type.
    """
    __tablename__ = "wallets"

    id: str = Field(primary_key=True)
    user_id: int = Field(
        sa_column=Column(Integer, ForeignKey("users.id"), index=True),
        description="ID of the wallet owner"
    )
    currency: CurrencyType = Field(
        description="Currency type of this wallet"
    )
    balance: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8), default=0),
        description="Current balance in the wallet (8 decimal places for crypto/gold)"
    )
    is_active: bool = Field(
        default=True,
        description="Whether the wallet is active and can be used"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False),
        description="When the wallet was created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the wallet was last updated"
    )

    class Config:
        unique_together = [("user_id", "currency")]
        json_encoders = {
            Decimal: lambda v: float(v)
        }


class WalletTransaction(SQLModel, table=True):
    """
    Model representing a transaction in a user's wallet.
    Records all balance changes with their source and reference.
    """
    __tablename__ = "wallet_transactions"

    id: str = Field(primary_key=True)
    wallet_id: str = Field(
        sa_column=Column(String(100), ForeignKey("wallets.id"), index=True),
        description="ID of the wallet"
    )
    user_id: int = Field(
        sa_column=Column(Integer, index=True),
        description="ID of the wallet owner"
    )
    amount: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8)),
        description="Amount of the transaction"
    )
    currency: CurrencyType = Field(
        description="Currency of the transaction"
    )
    direction: TransactionDirection = Field(
        description="Direction of the transaction (in or out)"
    )
    reference_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100), index=True),
        description="Reference ID to related entity (e.g., order_id, withdrawal_id)"
    )
    reference_type: Optional[str] = Field(
        default=None,
        sa_column=Column(String(50)),
        description="Type of the reference (e.g., 'order', 'deposit', 'withdrawal')"
    )
    description: Optional[str] = Field(
        default=None,
        sa_column=Column(String(255)),
        description="Human-readable description of the transaction"
    )
    balance_after: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8)),
        description="Balance after this transaction"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the transaction occurred"
    )
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }


class WalletSnapshot(SQLModel, table=True):
    """
    Model for periodic wallet balance snapshots for historical tracking.
    Used for generating reports and charts.
    """
    __tablename__ = "wallet_snapshots"

    id: str = Field(primary_key=True)
    wallet_id: str = Field(
        sa_column=Column(String(100), ForeignKey("wallets.id"), index=True),
        description="ID of the wallet"
    )
    user_id: int = Field(
        sa_column=Column(Integer, index=True),
        description="ID of the wallet owner"
    )
    currency: CurrencyType = Field(
        description="Currency type of this wallet"
    )
    balance: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8)),
        description="Balance at the time of snapshot"
    )
    equivalent_value: Optional[Decimal] = Field(
        default=None,
        sa_column=Column(Numeric(precision=24, scale=8)),
        description="Value in IRT at the time of snapshot (for non-IRT wallets)"
    )
    snapshot_time: datetime = Field(
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the snapshot was taken"
    )
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        } 