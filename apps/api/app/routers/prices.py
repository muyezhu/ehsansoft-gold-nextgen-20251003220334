from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from datetime import datetime, timezone, timedelta
from decimal import Decimal
import random
import math # For sine wave in mock data
from typing import List # For List response model


# Pydantic Model for a single historical price point
class HistoricalPricePoint(BaseModel):
    date: str = Field(description="Timestamp for the price point (ISO format string).")
    value: Decimal = Field(description="Price value at the given timestamp.")

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v) # Ensure Decimal is serialized as float
        }
        # orm_mode = True # Not strictly needed if not creating from ORM object directly


# Pydantic Response Model for current price (already defined, ensure consistency)
class CurrentPriceResponse(BaseModel):
    asset: str = Field(description="The asset code (e.g., XAU for gold).")
    price: Decimal = Field(description="Current price of the asset.")
    currency: str = Field(description="The currency in which the price is denominated (e.g., IRT).")
    timestamp: datetime = Field(description="Timestamp of when the price was generated.")

    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)  # Serialize Decimal to float
        }
        # orm_mode = True # Though not strictly ORM here, good practice for models that might be


router = APIRouter(
    prefix="/prices",
    tags=["Prices"],
    responses={404: {"description": "Not found"}}
)

@router.get("/gold/current", response_model=CurrentPriceResponse)
async def get_current_gold_price():
    """
    Get the current mock price of gold (XAU) in USD.
    This endpoint provides a dynamically generated mock price for demonstration.
    """
    # Assume this is price per gram of gold in IRT.
    base_price_irt_gram = Decimal("3500000.00") # Example: 3.5 million IRT per gram

    variation_percentage = Decimal(random.uniform(-0.01, 0.01)) # -1% to +1%
    variation_amount = base_price_irt_gram * variation_percentage
    current_price_irt_gram = base_price_irt_gram + variation_amount

    quantizer = Decimal("0.01") # For 2 decimal places
    current_price_final = current_price_irt_gram.quantize(quantizer)

    return CurrentPriceResponse(
        asset="XAU",
        price=current_price_final,
        currency="IRT",
        timestamp=datetime.now(timezone.utc)
    )


@router.get("/gold/historical", response_model=List[HistoricalPricePoint])
async def get_historical_gold_prices(
    timeframe: str = Query(
        "1w",
        description="Timeframe for historical data (e.g., '1d', '1w', '1m', '3m', '1y').",
        regex="^(1d|1w|1m|3m|1y)$"
    )
):
    """
    Get a list of mock historical gold (XAU) price points in IRT for a given timeframe.
    """
    points: List[HistoricalPricePoint] = []
    num_points = 0
    interval = timedelta(days=1) # Default interval
    current_dt = datetime.now(timezone.utc)

    # Base price consistent with /gold/current mock (IRT per gram)
    base_price = Decimal("3500000.00")

    if timeframe == "1d":
        num_points = 24  # Hourly data for 1 day
        interval = timedelta(hours=1)
    elif timeframe == "1w":
        num_points = 7   # Daily data for 1 week
        interval = timedelta(days=1)
    elif timeframe == "1m":
        num_points = 30  # Daily data for 1 month
        interval = timedelta(days=1)
    elif timeframe == "3m":
        num_points = 90  # Daily data for 3 months
        interval = timedelta(days=1)
    elif timeframe == "1y":
        num_points = 52  # Weekly data for 1 year
        interval = timedelta(weeks=1)
    else: # Should not happen due to regex, but as a fallback
        num_points = 7
        interval = timedelta(days=1)

    for i in range(num_points):
        point_dt = current_dt - (i * interval)

        # Mock price variation: sine wave for trend + random noise
        # Adjust sine wave frequency based on number of points to show some pattern
        sine_wave_factor = (num_points / 30) # More cycles for longer periods
        sine_variation = Decimal(math.sin(i * (math.pi * 2 / num_points) * sine_wave_factor)) * (base_price * Decimal("0.05")) # +/- 5% trend
        noise = Decimal(random.uniform(-0.02, 0.02)) * base_price # +/- 2% noise
        price = base_price + sine_variation + noise

        # Format date string
        # For hourly data, include time. For daily/weekly, just date.
        if interval.total_seconds() < 86400: # Less than a day (i.e., hourly)
            date_str = point_dt.isoformat() # Full ISO format including time and timezone
        else:
            date_str = point_dt.date().isoformat() # Just YYYY-MM-DD

        points.append(HistoricalPricePoint(date=date_str, value=price.quantize(Decimal("0.01"))))

    # Data is generated backwards, so reverse to have ascending chronological order
    return points[::-1]
