from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from datetime import datetime, timezone, timedelta
from decimal import Decimal
from typing import List
import logging

from fastapi import HTTPException
from app.services.price import get_price_service, PriceService
from app.ext_services.price_feed import PriceFeedClient

logger = logging.getLogger(__name__)  # Setup logger


# Pydantic Model for a single historical price point
class HistoricalPricePoint(BaseModel):
    date: str = Field(description="Timestamp for the price point (ISO format string).")
    value: Decimal = Field(description="Price value at the given timestamp.")

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)  # Ensure Decimal is serialized as float
        }
        # orm_mode = True # Not strictly needed if not creating from ORM object directly


# Pydantic Response Model for current price (already defined, ensure consistency)
class CurrentPriceResponse(BaseModel):
    asset: str = Field(description="The asset code (e.g., XAU for gold).")
    price: Decimal = Field(description="Current price of the asset.")
    currency: str = Field(
        description="The currency in which the price is denominated (e.g., IRT)."
    )
    timestamp: datetime = Field(
        description="Timestamp of when the price was generated."
    )

    class Config:
        json_encoders = {Decimal: lambda v: float(v)}  # Serialize Decimal to float
        # orm_mode = True # Though not strictly ORM here, good practice for models that might be


router = APIRouter(
    prefix="/prices", tags=["Prices"], responses={404: {"description": "Not found"}}
)


@router.get("/gold/current", response_model=CurrentPriceResponse)
async def get_current_gold_price(
    price_service: PriceService = Depends(get_price_service),
):
    """Get the current gold price from external providers."""

    try:
        price = await price_service.get_gold_price()
    except Exception as exc:
        logger.error(f"Error fetching gold price: {exc}")
        raise HTTPException(status_code=502, detail="Price service unavailable")

    return CurrentPriceResponse(
        asset="XAU", price=price, currency="USD", timestamp=datetime.now(timezone.utc)
    )


@router.get("/gold/historical", response_model=List[HistoricalPricePoint])
async def get_historical_gold_prices(
    timeframe: str = Query(
        "1w",
        description="Timeframe for historical data (e.g., '1d', '1w', '1m', '3m', '1y').",
        regex="^(1d|1w|1m|3m|1y)$",
    )
) -> List[HistoricalPricePoint]:
    """Fetch historical gold prices from the price feed service."""

    now = datetime.now(timezone.utc)
    if timeframe == "1d":
        start = now - timedelta(days=1)
        interval = "hourly"
    elif timeframe == "1w":
        start = now - timedelta(weeks=1)
        interval = "daily"
    elif timeframe == "1m":
        start = now - timedelta(days=30)
        interval = "daily"
    elif timeframe == "3m":
        start = now - timedelta(days=90)
        interval = "daily"
    else:  # 1y
        start = now - timedelta(days=365)
        interval = "daily"

    client = PriceFeedClient()
    try:
        history = await client.get_gold_price_history(
            start_date=start.strftime("%Y-%m-%d"),
            end_date=now.strftime("%Y-%m-%d"),
            interval=interval,
        )
    except Exception as exc:
        logger.error(f"Error fetching historical prices: {exc}")
        raise HTTPException(status_code=502, detail="Price history unavailable")

    points = [
        HistoricalPricePoint(
            date=datetime.fromtimestamp(h["timestamp"], timezone.utc).isoformat(),
            value=Decimal(str(h["price"])),
        )
        for h in history
    ]

    return points
