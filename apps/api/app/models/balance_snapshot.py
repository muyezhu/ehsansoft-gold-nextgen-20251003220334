"""
Balance snapshot models for tracking wallet balances over time.
These use the Timescale hypertable for efficient time-series data storage.
"""
from datetime import datetime
from typing import Dict, Any, Optional
from uuid import UUID, uuid4
from sqlmodel import Field, SQLModel, Column, JSON
from pydantic import condecimal


class BalanceSnapshotBase(SQLModel):
    """Base model for balance snapshots"""
    user_id: str
    wallet_id: str
    balance: condecimal(max_digits=19, decimal_places=8)
    balance_usd: condecimal(max_digits=19, decimal_places=2)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    metadata: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))


class BalanceSnapshot(BalanceSnapshotBase, table=True):
    """SQLModel for balance_snapshots table/hypertable"""
    __tablename__ = "balance_snapshots"
    
    id: UUID = Field(default_factory=uuid4, primary_key=True)


class BalanceSnapshotCreate(BalanceSnapshotBase):
    """Schema for creating a new balance snapshot"""
    pass


class BalanceSnapshotRead(BalanceSnapshotBase):
    """Schema for reading a balance snapshot"""
    id: UUID


class BalanceSummary(SQLModel):
    """Schema for daily balance summary from continuous aggregate"""
    day: datetime
    user_id: str
    wallet_id: str
    avg_balance: condecimal(max_digits=19, decimal_places=8)
    min_balance: condecimal(max_digits=19, decimal_places=8)
    max_balance: condecimal(max_digits=19, decimal_places=8)
    end_balance: condecimal(max_digits=19, decimal_places=8) 