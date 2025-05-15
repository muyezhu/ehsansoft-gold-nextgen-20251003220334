from datetime import datetime
from enum import Enum
from typing import Optional, Dict, Any
from decimal import Decimal
from sqlmodel import Field, SQLModel, Column, String, DateTime, Numeric, Index


class AssetType(str, Enum):
    """Types of assets that can be tracked with price ticks"""
    GOLD = "GOLD"
    SILVER = "SILVER"
    PLATINUM = "PLATINUM"
    PALLADIUM = "PALLADIUM"
    BTC = "BTC"
    ETH = "ETH"


class PriceTick(SQLModel, table=True):
    """
    Model for storing individual price ticks for assets.
    Designed for high-frequency time series data.
    In production, this would use TimescaleDB hypertable.
    """
    __tablename__ = "price_ticks"
    
    # Define a composite primary key of timestamp and asset
    __table_args__ = (
        Index("ix_price_ticks_timestamp_asset", "timestamp", "asset"),
    )

    id: str = Field(primary_key=True)
    timestamp: datetime = Field(
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When this price tick was recorded"
    )
    asset: AssetType = Field(
        sa_column=Column(String(20), nullable=False, index=True),
        description="Asset type this price is for"
    )
    price: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8), nullable=False),
        description="Asset price at this tick"
    )
    volume: Optional[Decimal] = Field(
        default=None,
        sa_column=Column(Numeric(precision=24, scale=8)),
        description="Trading volume for this tick period (if available)"
    )
    source: str = Field(
        sa_column=Column(String(50), nullable=False),
        description="Source of this price data (e.g., 'binance', 'kraken', 'internal')"
    )
    is_valid: bool = Field(
        default=True,
        description="Whether this tick is considered valid (for filtering outliers)"
    )
    metadata: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Additional metadata about this price tick"
    )
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.timestamp(),
            Decimal: lambda v: float(v)
        }


class PriceAggregate(SQLModel, table=True):
    """
    Model for storing aggregated price data (OHLCV) for different time periods.
    Used for charting and analysis at different time frames.
    """
    __tablename__ = "price_aggregates"

    id: str = Field(primary_key=True)
    period_start: datetime = Field(
        sa_column=Column(DateTime, nullable=False, index=True),
        description="Start time of this aggregation period"
    )
    period_end: datetime = Field(
        sa_column=Column(DateTime, nullable=False),
        description="End time of this aggregation period"
    )
    asset: AssetType = Field(
        sa_column=Column(String(20), nullable=False, index=True),
        description="Asset type this aggregate is for"
    )
    interval: str = Field(
        sa_column=Column(String(10), nullable=False, index=True),
        description="Time interval this aggregate represents (1m, 5m, 15m, 1h, 4h, 1d)"
    )
    open_price: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8), nullable=False),
        description="Opening price for the period"
    )
    high_price: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8), nullable=False),
        description="Highest price during the period"
    )
    low_price: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8), nullable=False),
        description="Lowest price during the period"
    )
    close_price: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8), nullable=False),
        description="Closing price for the period"
    )
    volume: Decimal = Field(
        sa_column=Column(Numeric(precision=24, scale=8), nullable=False, default=0),
        description="Trading volume during the period"
    )
    tick_count: int = Field(
        default=0,
        description="Number of ticks aggregated in this period"
    )
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.timestamp(),
            Decimal: lambda v: float(v)
        } 