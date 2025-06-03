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
from app.ext_services.price_feed import PriceFeedClient, PriceData # Added import
from app.utils.circuit_breaker import CircuitBreaker
from app.utils.circuit_registry import circuit_registry

# Configure logger
logger = logging.getLogger(__name__)

# Constants
PRICE_CACHE_KEY = "prices:latest"
PRICE_SOURCES_CACHE_KEY = "prices:sources:status"
LAST_VALID_PRICE_KEY = "prices:last_valid"
MAX_PRICE_AGE_SECONDS = 60  # Consider prices older than this as stale
FALLBACK_PRICE_AGE_SECONDS = 3600  # Use fallback price for up to an hour

# Custom exception
class PriceUnavailable(Exception):
    """Raised when no valid price is available from any source."""
    pass


# Create circuit breakers for each price source
primary_source_cb = CircuitBreaker(
    name="price_source_primary",
    failure_threshold=5,
    recovery_timeout=60.0,
)
circuit_registry.register(primary_source_cb)

secondary_source_cb = CircuitBreaker(
    name="price_source_secondary",
    failure_threshold=5,
    recovery_timeout=60.0,
)
circuit_registry.register(secondary_source_cb)

tertiary_source_cb = CircuitBreaker(
    name="price_source_tertiary",
    failure_threshold=5,
    recovery_timeout=60.0,
)
circuit_registry.register(tertiary_source_cb)


# Use the appropriate circuit breaker for each source
# NOTE: This function may be deprecated if PriceFeedClient is used exclusively.
@primary_source_cb
async def fetch_primary_price(url: str, headers: Optional[Dict[str, str]] = None) -> Tuple[bool, Optional[Dict[str, Any]]]:
    """Fetch price from primary source with circuit breaker protection."""
    return await _fetch_price("primary", url, headers)


# NOTE: This function may be deprecated if PriceFeedClient is used exclusively.
@secondary_source_cb
async def fetch_secondary_price(url: str, headers: Optional[Dict[str, str]] = None) -> Tuple[bool, Optional[Dict[str, Any]]]:
    """Fetch price from secondary source with circuit breaker protection."""
    return await _fetch_price("secondary", url, headers)


# NOTE: This function may be deprecated if PriceFeedClient is used exclusively.
@tertiary_source_cb
async def fetch_tertiary_price(url: str, headers: Optional[Dict[str, str]] = None) -> Tuple[bool, Optional[Dict[str, Any]]]:
    """Fetch price from tertiary source with circuit breaker protection."""
    return await _fetch_price("tertiary", url, headers)


# NOTE: This function may be deprecated if PriceFeedClient is used exclusively.
async def _fetch_price(source_name: str, url: str, headers: Optional[Dict[str, str]] = None) -> Tuple[bool, Optional[Dict[str, Any]]]:
    """
    Internal function to fetch price data from a specific source.
    
    Args:
        source_name: Name of the price source
        url: API endpoint URL
        headers: Optional HTTP headers for authentication
        
    Returns:
        Tuple of (success, data)
    """
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            logger.info(f"Fetching price from {source_name} at {url}")
            
            # Prepare headers
            request_headers = {}
            if headers:
                request_headers.update(headers)
            
            # Perform the request
            response = await client.get(url, headers=request_headers)
            
            # Log response status
            if response.status_code != 200:
                logger.warning(f"Price source {source_name} returned status {response.status_code}: {response.text}")
                return False, None
                
            # Parse JSON response
            try:
                data = response.json()
                return True, data
            except json.JSONDecodeError as e:
                logger.error(f"Error parsing JSON from {source_name}: {str(e)}, response: {response.text[:100]}")
                return False, None
                
    except httpx.TimeoutException:
        logger.error(f"Timeout fetching price from {source_name}")
        return False, None
    except httpx.ConnectError:
        logger.error(f"Connection error fetching price from {source_name}")
        return False, None
    except Exception as e:
        logger.error(f"Error fetching price from {source_name}: {str(e)}")
        return False, None


# NOTE: This function may be deprecated if PriceFeedClient is used exclusively.
async def fetch_price_from_source(source_name: str, url: str, headers: Optional[Dict[str, str]] = None) -> Tuple[bool, Optional[Dict[str, Any]]]:
    """
    Fetch price data from a specific source using circuit breakers.
    
    Args:
        source_name: Name of the price source
        url: API endpoint URL
        headers: Optional HTTP headers for authentication
        
    Returns:
        Tuple of (success, data)
    """
    # Use the appropriate circuit breaker based on source
    if source_name == "primary":
        return await fetch_primary_price(url, headers)
    elif source_name == "secondary":
        return await fetch_secondary_price(url, headers)
    elif source_name == "tertiary":
        return await fetch_tertiary_price(url, headers)
    else:
        # For unknown sources, use the base fetch function without circuit breaker
        logger.warning(f"Using unprotected fetch for unknown source: {source_name}")
        return await _fetch_price(source_name, url, headers)


# NOTE: This function may be deprecated if PriceFeedClient is used exclusively.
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
            # Extract from primary source format (metals.dev)
            gold_data = data.get("gold", {})
            if not gold_data:
                return None
                
            price_per_ounce = Decimal(str(gold_data.get("price_usd", 0)))
            if price_per_ounce <= 0:
                logger.warning(f"Invalid price ({price_per_ounce}) from primary source")
                return None
                
            # Convert from troy ounce to gram (1 troy oz = 31.1035 g)
            return price_per_ounce / Decimal("31.1035")
            
        elif source_name == "secondary":
            # Extract from goldapi.io format
            if "price" not in data:
                return None
                
            price_per_ounce = Decimal(str(data.get("price", 0)))
            if price_per_ounce <= 0:
                logger.warning(f"Invalid price ({price_per_ounce}) from secondary source")
                return None
                
            # Convert from troy ounce to gram
            return price_per_ounce / Decimal("31.1035")
            
        elif source_name == "tertiary":
            # Extract from metalpriceapi.com format
            if "rates" not in data:
                return None
                
            rates = data.get("rates", {})
            xau_usd = rates.get("XAU", 0)
            
            if not xau_usd:
                return None
                
            # This API returns price per oz, convert to gram
            price_per_ounce = Decimal(str(1 / float(xau_usd))) if float(xau_usd) > 0 else Decimal("0")
            if price_per_ounce <= 0:
                logger.warning(f"Invalid price ({price_per_ounce}) from tertiary source")
                return None
                
            return price_per_ounce / Decimal("31.1035")
            
        return None
    except (KeyError, ValueError, TypeError, ZeroDivisionError) as e:
        logger.error(f"Error extracting price from {source_name}: {str(e)}, data: {json.dumps(data)[:200]}")
        return None


async def validate_price(price: Decimal, source_name: str) -> bool:
    """
    Validate a price value to ensure it's reasonable.
    
    Args:
        price: Price value to validate
        source_name: Source of the price for logging
        
    Returns:
        True if the price is valid, False otherwise
    """
    if price <= 0:
        logger.warning(f"Invalid non-positive price from {source_name}: {price}")
        return False
        
    # Get last valid price for comparison if available
    redis_client = await get_redis_client()
    last_valid_price_data = await redis_client.get(LAST_VALID_PRICE_KEY)
    
    if last_valid_price_data:
        try:
            last_valid_data = json.loads(last_valid_price_data)
            last_price = Decimal(last_valid_data.get("price", "0"))
            
            # Check if price is within reasonable range of last valid price
            # For gold, let's say a 10% change in a short period is suspicious
            if last_price > 0:
                percent_change = abs((price - last_price) / last_price * 100)
                if percent_change > 10:  # 10% change threshold
                    logger.warning(
                        f"Suspicious price from {source_name}: {price} "
                        f"({percent_change:.2f}% change from last valid price {last_price})"
                    )
                    # Still accept it, but log the warning
            
        except (json.JSONDecodeError, ValueError, KeyError) as e:
            logger.error(f"Error parsing last valid price: {str(e)}")
    
    # For gold per gram, typical ranges at time of writing (2023)
    # Between $50 and $150 per gram is reasonable
    if price < 20 or price > 200:
        logger.warning(f"Price from {source_name} outside expected range: ${price} per gram")
        return False
        
    return True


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


async def store_last_valid_price(price: Decimal, source: str):
    """
    Store the last valid price in Redis.
    
    Args:
        price: Valid price value
        source: Source that provided this price
    """
    redis_client = await get_redis_client()
    
    # Store the last valid price with no expiration
    await redis_client.set(
        LAST_VALID_PRICE_KEY,
        json.dumps({
            "price": str(price),
            "source": source,
            "timestamp": time.time()
        })
    )


async def get_gold_price() -> Decimal:
    """
    Get the current gold price, with fallback mechanisms.
    
    This function tries to fetch from the primary source first,
    then falls back to secondary sources if needed. It also
    uses caching and validation to ensure reliable data.
    
    Returns:
        Current gold price per gram in USD
        
    Raises:
        PriceUnavailable: If no valid price is available from any source
    """
    # Try to get from cache first
    redis_client = await get_redis_client()
    cached_price = await redis_client.get(PRICE_CACHE_KEY)
    
    if cached_price:
        try:
            price_data = json.loads(cached_price)
            timestamp = price_data.get("timestamp", 0)
            price = Decimal(price_data.get("price", "0"))
            
            # If price is recent enough, use it
            if time.time() - timestamp < MAX_PRICE_AGE_SECONDS and price > 0:
                logger.debug(f"Using cached gold price: ${price} per gram from {price_data.get('source', 'unknown')}")
                return price
        except (json.JSONDecodeError, ValueError) as e:
            logger.error(f"Error parsing cached price: {str(e)}")

    # Attempt to fetch from PriceFeedClient
    price_feed_client = PriceFeedClient()
    source_name_pfc = "PriceFeedClient" # Define a source name for PriceFeedClient
    try:
        logger.info(f"Attempting to fetch gold price from {source_name_pfc}")
        price_data_obj: PriceData = await price_feed_client.get_gold_price()
        
        if price_data_obj and price_data_obj.price:
            price = price_data_obj.price # This should be a Decimal
            
            if await validate_price(price, source_name_pfc):
                # Cache the result
                await redis_client.set(
                    PRICE_CACHE_KEY,
                    json.dumps({
                        "price": str(price), # Ensure price is string for JSON
                        "source": source_name_pfc,
                        "timestamp": time.time()
                    }),
                    ex=MAX_PRICE_AGE_SECONDS * 2 # Cache for double the max age
                )
                
                # Update source status for PriceFeedClient
                await update_price_source_status(source_name_pfc, True, price)
                
                # Store as last valid price
                await store_last_valid_price(price, source_name_pfc)
                
                logger.info(f"Successfully fetched gold price from {source_name_pfc}: ${price} per gram")
                return price
            else:
                logger.warning(f"Price from {source_name_pfc} failed validation: ${price}")
                # Update source status as down due to validation failure
                await update_price_source_status(source_name_pfc, False, price)

        else:
            logger.warning(f"{source_name_pfc} did not return valid price data.")
            # Update source status as down
            await update_price_source_status(source_name_pfc, False, None)

    except Exception as e:
        logger.error(f"Error fetching price from {source_name_pfc}: {str(e)}")
        # Update source status as down
        await update_price_source_status(source_name_pfc, False, None)
        # Proceed to fallback logic (last valid price)

    # Fallback to LAST_VALID_PRICE_KEY if PriceFeedClient failed or returned invalid price
    last_valid_price_data = await redis_client.get(LAST_VALID_PRICE_KEY) # This line is now part of the fallback
    
    if last_valid_price_data:
        try:
            last_valid_data = json.loads(last_valid_price_data)
            last_timestamp = last_valid_data.get("timestamp", 0)
            last_price = Decimal(last_valid_data.get("price", "0"))
            last_source = last_valid_data.get("source", "unknown")
            
            # Check if the last valid price is recent enough to use as fallback
            price_age = time.time() - last_timestamp
            if price_age < FALLBACK_PRICE_AGE_SECONDS and last_price > 0:
                logger.warning(
                    f"Using fallback price from {last_source}: ${last_price} per gram "
                    f"(age: {int(price_age/60)} minutes)"
                )
                return last_price
        except (json.JSONDecodeError, ValueError, KeyError) as e:
            logger.error(f"Error parsing last valid price: {str(e)}")
    
    # If we get here, all live sources failed and we don't have a valid fallback
    logger.error("Failed to fetch gold price from all sources and no valid fallback is available")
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