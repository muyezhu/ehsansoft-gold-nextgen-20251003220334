from datetime import datetime
from enum import Enum
from typing import Optional, Dict, Any
from decimal import Decimal
from sqlmodel import Field, SQLModel, Column, String, DateTime, Numeric, Index, Integer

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

# New Model for Current Gold Price
class CurrentGoldPrice(SQLModel, table=True):
    """
    Stores the current aggregated gold price, updated periodically.
    This table is expected to have only one row or a very limited set of rows
    if different sources/types of current prices are stored.
    """
    __tablename__ = "current_gold_price"

    id: int = Field(default=None, primary_key=True, sa_column=Column(Integer, primary_key=True))
    buy_price: Decimal = Field(sa_column=Column(Numeric(precision=10, scale=2), nullable=False))
    sell_price: Decimal = Field(sa_column=Column(Numeric(precision=10, scale=2), nullable=False))
    last_updated: datetime = Field(
        sa_column=Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow),
        description="Timestamp of the last price update"
    )
    daily_change: Optional[Decimal] = Field(default=None, sa_column=Column(Numeric(precision=10, scale=2)))
    daily_high: Optional[Decimal] = Field(default=None, sa_column=Column(Numeric(precision=10, scale=2)))
    daily_low: Optional[Decimal] = Field(default=None, sa_column=Column(Numeric(precision=10, scale=2)))
    source: Optional[str] = Field(default=None, sa_column=Column(String(50)))

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat(), # Use ISO format for datetime
            Decimal: lambda v: float(v)
        }

# New Model for Historical Gold Price Ticks
class GoldPriceTick(SQLModel, table=True):
    """
    Stores individual historical gold price ticks.
    Timestamp is stored as a Numeric to represent Unix timestamp (float).
    """
    __tablename__ = "gold_price_tick"
    __table_args__ = (
        Index("ix_gold_price_tick_timestamp", "timestamp"), # Index on timestamp for range queries
    )

    id: int = Field(default=None, primary_key=True, sa_column=Column(Integer, primary_key=True))
    timestamp: float = Field(
        sa_column=Column(Numeric(precision=16, scale=6), nullable=False), # Storing Unix timestamp as Numeric
        description="Unix timestamp of the price tick"
    )
    price: Decimal = Field(
        sa_column=Column(Numeric(precision=10, scale=2), nullable=False),
        description="Gold price in USD per gram at this tick"
    )
    volume: Optional[Decimal] = Field(
        default=Decimal("0.00"), # Default volume to 0 if not provided
        sa_column=Column(Numeric(precision=18, scale=2), nullable=True),
        description="Trading volume for this tick (optional)"
    )

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }