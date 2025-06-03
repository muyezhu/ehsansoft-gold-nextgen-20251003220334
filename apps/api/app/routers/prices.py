from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from datetime import datetime, timezone, timedelta
from decimal import Decimal
import random
import math # For sine wave in mock data
from typing import List, Optional # Added Optional
import json # Added json
import logging # Added logging

from redis.asyncio import Redis as AsyncRedis # Added Redis import
from app.core.redis import get_redis_client # Added Redis client dependency

logger = logging.getLogger(__name__) # Setup logger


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
async def get_current_gold_price(redis_client: AsyncRedis = Depends(get_redis_client)):
    """
    Get the current mock price of gold (XAU) in IRT.
    This endpoint provides a dynamically generated mock price and caches it in Redis for 1 minute.
    """
    current_price_key = "cache:prices:gold:current:irt"
    cached_data_json: Optional[str] = None

    try:
        cached_data_json = await redis_client.get(current_price_key)
    except Exception as e:
        logger.error(f"Redis error getting current price: {e}. Proceeding without cache.")
        cached_data_json = None

    if cached_data_json:
        try:
            cached_data = json.loads(cached_data_json)
            return CurrentPriceResponse(
                asset="XAU",
                price=Decimal(str(cached_data["price"])),
                currency=cached_data["currency"],
                timestamp=datetime.fromisoformat(cached_data["timestamp"])
            )
        except Exception as e:
            logger.error(f"Error parsing cached current price data: {e}. Regenerating.")


    # Cache miss or error, generate new data
    base_price_irt_gram = Decimal("3500000.00")
    variation_percentage = Decimal(random.uniform(-0.01, 0.01))
    current_price_irt = base_price_irt_gram * (1 + variation_percentage)
    quantizer = Decimal("0.01")
    current_price_final = current_price_irt.quantize(quantizer)
    timestamp = datetime.now(timezone.utc)

    price_to_cache = {
        "price": float(current_price_final),
        "currency": "IRT",
        "timestamp": timestamp.isoformat()
    }
    try:
        await redis_client.setex(current_price_key, int(timedelta(minutes=1).total_seconds()), json.dumps(price_to_cache))
    except Exception as e:
        logger.error(f"Redis error setting current price: {e}. Returning data without caching.")

    return CurrentPriceResponse(
        asset="XAU",
        price=current_price_final,
        currency="IRT",
        timestamp=timestamp
    )


@router.get("/gold/historical", response_model=List[HistoricalPricePoint])
async def get_historical_gold_prices(
    timeframe: str = Query(
        "1w",
        description="Timeframe for historical data (e.g., '1d', '1w', '1m', '3m', '1y').",
        regex="^(1d|1w|1m|3m|1y)$"
    ),
    redis_client: AsyncRedis = Depends(get_redis_client)
):
    """
    Get a list of mock historical gold (XAU) price points in IRT for a given timeframe.
    Caches results in Redis for 15 minutes.
    """
    historical_key = f"cache:prices:gold:historical:irt:{timeframe}"
    cached_data_json: Optional[str] = None

    try:
        cached_data_json = await redis_client.get(historical_key)
    except Exception as e:
        logger.error(f"Redis error getting historical price for {timeframe}: {e}. Proceeding without cache.")
        cached_data_json = None

    if cached_data_json:
        try:
            points_data = json.loads(cached_data_json)
            return [HistoricalPricePoint(date=p["date"], value=Decimal(str(p["value"]))) for p in points_data]
        except Exception as e:
            logger.error(f"Error parsing cached historical price data for {timeframe}: {e}. Regenerating.")

    # Cache miss or error, generate new data
    generated_points: List[HistoricalPricePoint] = []
    num_points = 0
    interval = timedelta(days=1)
    current_dt = datetime.now(timezone.utc)
    base_price = Decimal("3500000.00")

    if timeframe == "1d": num_points = 24; interval = timedelta(hours=1)
    elif timeframe == "1w": num_points = 7; interval = timedelta(days=1)
    elif timeframe == "1m": num_points = 30; interval = timedelta(days=1)
    elif timeframe == "3m": num_points = 90; interval = timedelta(days=1)
    elif timeframe == "1y": num_points = 52; interval = timedelta(weeks=1)
    else: num_points = 7; interval = timedelta(days=1) # Default fallback

    for i in range(num_points):
        point_dt = current_dt - (i * interval)
        sine_wave_factor = (num_points / 30)
        sine_variation = Decimal(math.sin(i * (math.pi * 2 / num_points) * sine_wave_factor)) * (base_price * Decimal("0.05"))
        noise = Decimal(random.uniform(-0.02, 0.02)) * base_price
        price = base_price + sine_variation + noise

        date_str = point_dt.isoformat() if interval.total_seconds() < 86400 else point_dt.date().isoformat()
        generated_points.append(HistoricalPricePoint(date=date_str, value=price.quantize(Decimal("0.01"))))

    final_points = generated_points[::-1] # Reverse for chronological order

    # Prepare for caching
    points_to_cache = [{"date": p.date, "value": float(p.value)} for p in final_points]
    try:
        await redis_client.setex(historical_key, int(timedelta(minutes=15).total_seconds()), json.dumps(points_to_cache))
    except Exception as e:
        logger.error(f"Redis error setting historical price for {timeframe}: {e}. Returning data without caching.")

    return final_points
