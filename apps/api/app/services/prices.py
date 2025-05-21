"""
Price service for real-time gold price data.
Handles fetching, caching, and publishing price updates.
"""
import asyncio
import json
import logging
import random
import time
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Dict, List, Optional, Any, Union

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Query, Path, status, Request
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.redis import get_redis_client, RedisChannel, publish_message
from app.services.auth import get_current_user, User
from app.utils.pricing import (
    get_gold_price, get_current_prices, get_price_sources_status,
    PriceUnavailable, FALLBACK_PRICE_AGE_SECONDS
)
from app.utils.cache import cache_endpoint, cache_response

# Configure logger
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/prices", tags=["Prices"])


# Data models
class PricePoint(BaseModel):
    """A single gold price data point."""
    timestamp: float = Field(..., description="Unix timestamp of the price point")
    price: Decimal = Field(..., description="Gold price in USD per gram")
    volume: Decimal = Field(..., description="Trading volume in USD")
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }


class CurrentPrice(BaseModel):
    """Current gold price data."""
    buy_price: Decimal = Field(..., description="Buy price in USD per gram")
    sell_price: Decimal = Field(..., description="Sell price in USD per gram")
    last_updated: float = Field(..., description="Unix timestamp of last update")
    daily_change: Decimal = Field(..., description="24h change percentage")
    daily_high: Decimal = Field(..., description="24h highest price")
    daily_low: Decimal = Field(..., description="24h lowest price")
    source: Optional[str] = Field(None, description="Name of the price source")
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }


class PriceSourceStatus(BaseModel):
    """Status of a price source."""
    name: str = Field(..., description="Name of the price source")
    status: str = Field(..., description="Status (up/down)")
    last_checked: float = Field(..., description="Timestamp of last check")
    price: Optional[Decimal] = Field(None, description="Latest price from this source")
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }


class PriceHistory(BaseModel):
    """Historical price data."""
    interval: str = Field(..., description="Time interval between data points")
    start_time: float = Field(..., description="Start timestamp")
    end_time: float = Field(..., description="End timestamp")
    data: List[PricePoint] = Field(..., description="Price data points")


# Cache keys
CACHE_KEY_CURRENT_PRICE = "prices:current"
CACHE_KEY_DAILY_STATS = "prices:daily_stats"
CACHE_KEY_HISTORY_PREFIX = "prices:history:"


async def build_current_price(base_price: Decimal) -> Dict[str, Any]:
    """
    Build a current price object with derived values.
    
    Args:
        base_price: Base gold price per gram in USD
        
    Returns:
        Dictionary with current price data
    """
    # Calculate buy and sell prices with spread
    spread = Decimal('0.25')  # 25 cents spread
    buy_price = base_price + (spread / 2)
    sell_price = base_price - (spread / 2)
    
    # Calculate daily stats
    # In a real implementation, these would be calculated from actual data
    daily_change = Decimal(random.uniform(-1.5, 1.5))
    daily_high = base_price + Decimal(random.uniform(0.5, 1.0))
    daily_low = base_price - Decimal(random.uniform(0.5, 1.0))
    
    # Ensure daily high and low make sense
    if daily_low > base_price:
        daily_low = base_price - Decimal('0.1')
    if daily_high < base_price:
        daily_high = base_price + Decimal('0.1')
    
    # Create current price object
    current_price = {
        "buy_price": buy_price,
        "sell_price": sell_price,
        "last_updated": time.time(),
        "daily_change": daily_change,
        "daily_high": daily_high,
        "daily_low": daily_low
    }
    
    return current_price


# Price updater background task
async def update_price_task():
    """
    Background task to regularly update the gold price.
    
    This task runs continuously, fetching new price data,
    updating the cache, and publishing updates to Redis.
    """
    logger.info("Starting price update task")
    
    try:
        while True:
            try:
                # Get Redis client
                redis_client = await get_redis_client()
                
                # Fetch new price data using our improved pricing utility
                try:
                    gold_price_usd = await get_gold_price()
                    logger.info(f"Retrieved gold price: ${gold_price_usd} per gram")
                    
                    # Build current price object with derived values
                    current_price = await build_current_price(gold_price_usd)
                    price_source = "real"
                except PriceUnavailable:
                    # If no price is available, use a fallback simulated price
                    logger.warning("Using simulated price due to unavailability of real price data")
                    base_price = Decimal('65.00') + Decimal(random.uniform(-0.5, 0.5))
                    current_price = await build_current_price(base_price)
                    current_price["simulated"] = True
                    price_source = "simulated"
                
                # Add source information
                current_price["source"] = price_source
                
                # Cache the current price in Redis
                serialized_price = {
                    **current_price,
                    "buy_price": float(current_price["buy_price"]),
                    "sell_price": float(current_price["sell_price"]),
                    "daily_change": float(current_price["daily_change"]),
                    "daily_high": float(current_price["daily_high"]),
                    "daily_low": float(current_price["daily_low"]),
                }
                
                await redis_client.set(
                    CACHE_KEY_CURRENT_PRICE,
                    json.dumps(serialized_price),
                    ex=60  # Expire after 60 seconds
                )
                
                # Publish price update to Redis for WebSocket clients
                await publish_message(RedisChannel.PRICE_UPDATES, json.dumps({
                    "type": "price_update",
                    "data": serialized_price
                }))
                
                # Log the update
                logger.debug(
                    f"Updated price: buy=${current_price['buy_price']}, "
                    f"sell=${current_price['sell_price']}, source={price_source}"
                )
                
                # Wait for the next update interval
                # In production, this would be more frequent (e.g., every second)
                await asyncio.sleep(5)  # Update every 5 seconds
            
            except PriceUnavailable as e:
                logger.error(f"Price unavailable: {str(e)}")
                await asyncio.sleep(10)  # Wait before retry
            except Exception as e:
                logger.error(f"Error in price update task: {str(e)}")
                await asyncio.sleep(10)  # Wait before retry
    
    except asyncio.CancelledError:
        logger.info("Price update task cancelled")


# Start the price update task on application startup
async def start_price_updater():
    """Start the price updater background task."""
    asyncio.create_task(update_price_task())


async def run_price_updater():
    """Run the price updater as a standalone task."""
    await update_price_task()


# API Endpoints
@router.get("/current", response_model=CurrentPrice, status_code=status.HTTP_200_OK)
@cache_endpoint(prefix="prices:current", expire_seconds=5, add_cdn_headers=True)
async def get_current_price(request: Request):
    """
    Get the current gold price.
    
    Returns:
        Current buy and sell prices, along with daily statistics.
    """
    # This function is now wrapped by the cache_endpoint decorator,
    # which will handle the Redis caching and CDN headers.
    
    # Try to get from Redis cache
    # (This is now handled by the decorator, but kept for fallback)
    redis_client = await get_redis_client()
    cached_price = await redis_client.get(CACHE_KEY_CURRENT_PRICE)
    
    if cached_price:
        # Parse cached JSON data
        price_data = json.loads(cached_price)
        return CurrentPrice(
            buy_price=Decimal(str(price_data["buy_price"])),
            sell_price=Decimal(str(price_data["sell_price"])),
            last_updated=price_data["last_updated"],
            daily_change=Decimal(str(price_data["daily_change"])),
            daily_high=Decimal(str(price_data["daily_high"])),
            daily_low=Decimal(str(price_data["daily_low"])),
            source=price_data.get("source")
        )
    
    # If not in cache, fetch new data
    try:
        gold_price_usd = await get_gold_price()
        current_price = await build_current_price(gold_price_usd)
        
        # Return the price
        return CurrentPrice(
            buy_price=current_price["buy_price"],
            sell_price=current_price["sell_price"],
            last_updated=current_price["last_updated"],
            daily_change=current_price["daily_change"],
            daily_high=current_price["daily_high"],
            daily_low=current_price["daily_low"],
            source="real"
        )
    except PriceUnavailable:
        # If no price is available, return error
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gold price is currently unavailable"
        )


@router.get("/sources", response_model=List[PriceSourceStatus], status_code=status.HTTP_200_OK)
async def get_sources_status():
    """
    Get the status of all price sources.
    
    Returns:
        List of price source statuses.
    """
    try:
        sources = await get_price_sources_status()
        
        result = []
        for source in sources:
            result.append(PriceSourceStatus(
                name=source["name"],
                status=source["status"],
                last_checked=source["last_checked"],
                price=Decimal(source["price"]) if source.get("price") else None
            ))
        
        return result
    except Exception as e:
        logger.error(f"Error getting source statuses: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error fetching price source statuses"
        )


@router.get("/history", response_model=PriceHistory, status_code=status.HTTP_200_OK)
@cache_endpoint(
    prefix="prices:history", 
    expire_seconds=300,  # 5 minutes cache for historical data
    vary_by_query=["interval", "start_time", "end_time"],
    add_cdn_headers=True
)
async def get_price_history(
    request: Request,
    interval: str = Query("1h", description="Time interval (1m, 5m, 15m, 1h, 4h, 1d)"),
    start_time: Optional[float] = Query(None, description="Start timestamp (default: 24h ago)"),
    end_time: Optional[float] = Query(None, description="End timestamp (default: now)")
):
    """
    Get historical gold price data.
    
    Args:
        interval: Time interval between data points (1m, 5m, 15m, 1h, 4h, 1d)
        start_time: Start timestamp (default: 24h ago)
        end_time: End timestamp (default: now)
    
    Returns:
        Historical price data for the specified time range.
    """
    # Set default time range if not provided
    if end_time is None:
        end_time = time.time()
    if start_time is None:
        # Default to 24 hours ago
        start_time = end_time - (24 * 60 * 60)
    
    # Validate interval
    valid_intervals = ["1m", "5m", "15m", "1h", "4h", "1d"]
    if interval not in valid_intervals:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid interval. Must be one of: {', '.join(valid_intervals)}"
        )
    
    # Try to get from Redis cache
    # (This is handled by the decorator now, but kept for fallback)
    cache_key = f"{CACHE_KEY_HISTORY_PREFIX}{interval}:{int(start_time)}:{int(end_time)}"
    redis_client = await get_redis_client()
    cached_data = await redis_client.get(cache_key)
    
    if cached_data:
        # Parse cached JSON data
        history_data = json.loads(cached_data)
        
        # Convert price points
        price_points = []
        for point in history_data["data"]:
            price_points.append(PricePoint(
                timestamp=point["timestamp"],
                price=Decimal(str(point["price"])),
                volume=Decimal(str(point["volume"]))
            ))
        
        return PriceHistory(
            interval=history_data["interval"],
            start_time=history_data["start_time"],
            end_time=history_data["end_time"],
            data=price_points
        )
    
    # If not in cache, generate historical data
    # In a production environment, this would fetch from a database or external API
    
    # Generate simulated historical data
    current_price = await get_current_price(request)
    base_price = float(current_price.buy_price)
    
    # Determine number of data points based on interval
    interval_seconds = {
        "1m": 60,
        "5m": 300,
        "15m": 900,
        "1h": 3600,
        "4h": 14400,
        "1d": 86400
    }[interval]
    
    duration = end_time - start_time
    num_points = min(500, int(duration / interval_seconds))
    
    # Generate price points
    price_points = []
    for i in range(num_points):
        point_time = start_time + (i * interval_seconds)
        
        # Generate price with some random variation around a trend
        time_factor = i / num_points
        trend = 0.05 * time_factor  # 5% trend up over the period
        random_factor = random.uniform(-0.01, 0.01)  # ±1% random noise
        price_factor = 1 + trend + random_factor
        
        price = Decimal(str(base_price * price_factor)).quantize(Decimal('0.01'))
        volume = Decimal(str(random.uniform(10000, 100000))).quantize(Decimal('0.01'))
        
        price_points.append(PricePoint(
            timestamp=point_time,
            price=price,
            volume=volume
        ))
    
    # Create history response
    history = PriceHistory(
        interval=interval,
        start_time=start_time,
        end_time=end_time,
        data=price_points
    )
    
    # Cache the result (this is now handled by the decorator, kept for fallback)
    await redis_client.set(
        cache_key,
        json.dumps({
            "interval": interval,
            "start_time": start_time,
            "end_time": end_time,
            "data": [
                {
                    "timestamp": point.timestamp,
                    "price": float(point.price),
                    "volume": float(point.volume)
                }
                for point in price_points
            ]
        }),
        ex=300  # Cache for 5 minutes
    )
    
    return history 