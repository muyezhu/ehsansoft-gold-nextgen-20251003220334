"""
Pricing utility for fetching and managing real-time price data.

This module handles fetching prices from multiple sources and 
provides fallback mechanisms to ensure reliable price data.
"""

import asyncio
import logging
import time
from datetime import datetime
from decimal import Decimal
from typing import Dict, Optional, Any, Tuple, List
import httpx
from fastapi import HTTPException
import json

from app.core.config import settings
from app.core.redis import get_redis_client

# Configure logger
logger = logging.getLogger(__name__)

# Constants
PRICE_CACHE_KEY = "prices:latest"
PRICE_SOURCES_CACHE_KEY = "prices:sources:status"
MAX_PRICE_AGE_SECONDS = 60  # Consider prices older than this as stale

# Custom exception
class PriceUnavailable(Exception):
    """Raised when no valid price is available from any source."""
    pass


async def fetch_price_from_source(source_name: str, url: str) -> Tuple[bool, Optional[Dict[str, Any]]]:
    """
    Fetch price data from a specific source.
    
    Args:
        source_name: Name of the price source
        url: API endpoint URL
        
    Returns:
        Tuple of (success, data)
    """
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            logger.info(f"Fetching price from {source_name} at {url}")
            response = await client.get(url)
            
            if response.status_code != 200:
                logger.warning(f"Price source {source_name} returned status {response.status_code}")
                return False, None
                
            data = response.json()
            return True, data
    except Exception as e:
        logger.error(f"Error fetching price from {source_name}: {str(e)}")
        return False, None


async def extract_gold_price(source_name: str, data: Dict[str, Any]) -> Optional[Decimal]:
    """
    Extract gold price from source-specific response format.
    
    Args:
        source_name: Name of the price source
        data: JSON response data
        
    Returns:
        Gold price per gram in USD, or None if extraction fails
    """
    try:
        if source_name == "primary":
            # Extract from primary source format
            # Adjust this based on your primary source's response structure
            price_per_ounce = Decimal(str(data.get("gold", {}).get("price_usd", 0)))
            # Convert from troy ounce to gram (1 troy oz = 31.1035 g)
            return price_per_ounce / Decimal("31.1035")
            
        elif source_name == "secondary":
            # Extract from secondary source format
            # Adjust based on your secondary source's response structure
            return Decimal(str(data.get("price_per_gram_usd", 0)))
            
        elif source_name == "tertiary":
            # Extract from tertiary source format
            return Decimal(str(data.get("GOLD", {}).get("value", 0)))
            
        return None
    except (KeyError, ValueError, TypeError) as e:
        logger.error(f"Error extracting price from {source_name}: {str(e)}")
        return None


async def update_price_source_status(source_name: str, status: bool, price: Optional[Decimal] = None):
    """
    Update the status of a price source in Redis.
    
    Args:
        source_name: Name of the price source
        status: Whether the fetch was successful
        price: The price value if successful
    """
    redis_client = await get_redis_client()
    
    source_data = {
        "name": source_name,
        "status": "up" if status else "down",
        "last_checked": time.time(),
        "price": str(price) if price else None
    }
    
    # Update source status
    await redis_client.hset(
        PRICE_SOURCES_CACHE_KEY,
        source_name,
        json.dumps(source_data)
    )


async def get_gold_price() -> Decimal:
    """
    Get the current gold price, with fallback mechanisms.
    
    This function tries to fetch from the primary source first,
    then falls back to secondary sources if needed.
    
    Returns:
        Current gold price per gram in USD
        
    Raises:
        PriceUnavailable: If no valid price is available from any source
    """
    # Try to get from cache first
    redis_client = await get_redis_client()
    cached_price = await redis_client.get(PRICE_CACHE_KEY)
    
    if cached_price:
        price_data = json.loads(cached_price)
        timestamp = price_data.get("timestamp", 0)
        price = Decimal(price_data.get("price", "0"))
        
        # If price is recent enough, use it
        if time.time() - timestamp < MAX_PRICE_AGE_SECONDS and price > 0:
            logger.debug(f"Using cached gold price: ${price} per gram")
            return price
    
    # Define sources in order of preference
    sources = [
        ("primary", settings.PRIMARY_PRICE_API_URL),
        ("secondary", settings.SECONDARY_PRICE_API_URL),
        ("tertiary", settings.TERTIARY_PRICE_API_URL),
    ]
    
    # Try each source in order
    for source_name, url in sources:
        if not url:
            logger.warning(f"No URL configured for {source_name} price source, skipping")
            continue
            
        logger.info(f"Fetching gold price from {source_name} source")
        success, data = await fetch_price_from_source(source_name, url)
        
        if success:
            price = await extract_gold_price(source_name, data)
            if price and price > 0:
                # Cache the result
                await redis_client.set(
                    PRICE_CACHE_KEY,
                    json.dumps({
                        "price": str(price),
                        "source": source_name,
                        "timestamp": time.time()
                    }),
                    ex=MAX_PRICE_AGE_SECONDS * 2
                )
                
                # Update source status
                await update_price_source_status(source_name, True, price)
                
                logger.info(f"Successfully fetched gold price from {source_name}: ${price} per gram")
                return price
        
        # Update source status as down
        await update_price_source_status(source_name, False)
    
    # If we get here, all sources failed
    logger.error("Failed to fetch gold price from all sources")
    raise PriceUnavailable("No valid gold price available from any source")


async def get_price_sources_status() -> List[Dict]:
    """
    Get the status of all price sources.
    
    Returns:
        List of source status dictionaries
    """
    redis_client = await get_redis_client()
    sources = await redis_client.hgetall(PRICE_SOURCES_CACHE_KEY)
    
    result = []
    for source_name, source_data in sources.items():
        try:
            data = json.loads(source_data)
            # Convert the source name from bytes to string if needed
            if isinstance(source_name, bytes):
                source_name = source_name.decode('utf-8')
            # Add the source name to the data
            data["name"] = source_name
            result.append(data)
        except Exception as e:
            logger.error(f"Error parsing source data for {source_name}: {str(e)}")
    
    return result


async def get_current_prices() -> Dict[str, Decimal]:
    """
    Get current prices for all supported assets.
    
    Returns:
        Dictionary of asset prices
        
    Raises:
        PriceUnavailable: If prices are unavailable
    """
    try:
        # Get gold price
        gold_price_usd = await get_gold_price()
        
        # For demo, silver price is derived from gold price
        # In production, this would be fetched separately
        silver_price_usd = gold_price_usd / Decimal("65")
        
        # Convert to IRT (Iranian Rial Toman)
        # In production, this would use a proper exchange rate service
        usd_to_irt_rate = Decimal("520000")
        
        return {
            "XAU": gold_price_usd,
            "XAU_IRT": gold_price_usd * usd_to_irt_rate,
            "XAG": silver_price_usd,
            "XAG_IRT": silver_price_usd * usd_to_irt_rate,
        }
    except PriceUnavailable as e:
        # Re-raise the specific exception
        raise
    except Exception as e:
        logger.error(f"Error getting current prices: {str(e)}")
        raise PriceUnavailable(str(e)) 