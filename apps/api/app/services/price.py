"""
Price service for real-time FX and gold price data.

This service:
1. Fetches prices from external providers with fallback capabilities
2. Caches results in Redis for 5 seconds
3. Implements fail-over to secondary/tertiary providers on error
"""

import json
import logging
import time
from decimal import Decimal
from typing import Dict, Any, Optional, Tuple, List, Union

import httpx
from fastapi import Depends, HTTPException, status

from app.core.config import settings
from app.core.redis import get_redis_client
from app.core.circuit_breaker import CircuitBreaker, CircuitStatus

# Configure logger
logger = logging.getLogger(__name__)

# Redis cache keys
CACHE_KEY_GOLD_PRICE = "prices:gold:latest"
CACHE_KEY_FX_RATES = "prices:fx:latest"
CACHE_KEY_PROVIDER_STATUS = "prices:provider:status"

# Cache TTL in seconds
CACHE_TTL = 5

# Failover configuration
MAX_PROVIDER_ATTEMPTS = 3
PROVIDER_TIMEOUT = 3.0  # seconds


class PriceProviderException(Exception):
    """Exception raised when a price provider fails."""
    pass


class PriceService:
    """
    Service for fetching and caching FX and gold prices.
    
    Features:
    - Redis caching for 5 seconds
    - Automatic fail-over to backup providers
    - Circuit breaker to prevent cascading failures
    """
    
    def __init__(self):
        """Initialize the price service with circuit breakers."""
        self.primary_circuit = CircuitBreaker(
            name="price_primary",
            failure_threshold=3,
            recovery_timeout=30.0
        )
        
        self.secondary_circuit = CircuitBreaker(
            name="price_secondary",
            failure_threshold=3,
            recovery_timeout=30.0
        )
        
        self.tertiary_circuit = CircuitBreaker(
            name="price_tertiary",
            failure_threshold=3,
            recovery_timeout=30.0
        )
    
    async def get_gold_price(self) -> Decimal:
        """
        Get current gold price with caching and failover.
        
        Returns:
            Current gold price per troy ounce in USD
            
        Raises:
            HTTPException: If price cannot be retrieved from any provider
        """
        # Try to get cached price first
        redis_client = await get_redis_client()
        cached_data = await redis_client.get(CACHE_KEY_GOLD_PRICE)
        
        if cached_data:
            try:
                price_data = json.loads(cached_data)
                timestamp = price_data.get("timestamp", 0)
                price = Decimal(str(price_data.get("price")))
                
                # Check if cache is still valid (< 5 seconds old)
                if time.time() - timestamp <= CACHE_TTL:
                    logger.debug(f"Using cached gold price: ${price} (cache age: {time.time() - timestamp:.1f}s)")
                    return price
            except (json.JSONDecodeError, ValueError) as e:
                logger.error(f"Error parsing cached gold price: {str(e)}")
        
        # Cache miss or expired, fetch fresh price
        price, provider = await self._fetch_gold_price_with_fallback()
        
        # Cache the result
        cache_data = {
            "price": str(price),
            "provider": provider,
            "timestamp": time.time()
        }
        
        try:
            await redis_client.set(
                CACHE_KEY_GOLD_PRICE,
                json.dumps(cache_data),
                ex=CACHE_TTL * 2  # Cache for twice the TTL to allow for grace period
            )
        except Exception as e:
            logger.error(f"Error caching gold price: {str(e)}")
        
        return price
    
    async def get_fx_rates(self, base_currency: str = "USD") -> Dict[str, Decimal]:
        """
        Get current FX rates with caching and failover.
        
        Args:
            base_currency: Base currency for exchange rates
            
        Returns:
            Dict mapping currency codes to exchange rates
            
        Raises:
            HTTPException: If rates cannot be retrieved from any provider
        """
        # Create cache key specific to the base currency
        cache_key = f"{CACHE_KEY_FX_RATES}:{base_currency}"
        
        # Try to get cached rates first
        redis_client = await get_redis_client()
        cached_data = await redis_client.get(cache_key)
        
        if cached_data:
            try:
                rates_data = json.loads(cached_data)
                timestamp = rates_data.get("timestamp", 0)
                rates = {k: Decimal(str(v)) for k, v in rates_data.get("rates", {}).items()}
                
                # Check if cache is still valid (< 5 seconds old)
                if time.time() - timestamp <= CACHE_TTL:
                    logger.debug(f"Using cached FX rates for {base_currency} (cache age: {time.time() - timestamp:.1f}s)")
                    return rates
            except (json.JSONDecodeError, ValueError) as e:
                logger.error(f"Error parsing cached FX rates: {str(e)}")
        
        # Cache miss or expired, fetch fresh rates
        rates, provider = await self._fetch_fx_rates_with_fallback(base_currency)
        
        # Cache the result
        cache_data = {
            "rates": {k: str(v) for k, v in rates.items()},
            "provider": provider,
            "timestamp": time.time()
        }
        
        try:
            await redis_client.set(
                cache_key,
                json.dumps(cache_data),
                ex=CACHE_TTL * 2  # Cache for twice the TTL to allow for grace period
            )
        except Exception as e:
            logger.error(f"Error caching FX rates: {str(e)}")
        
        return rates
    
    async def _fetch_gold_price_with_fallback(self) -> Tuple[Decimal, str]:
        """
        Fetch gold price with automatic fail-over between providers.
        
        Returns:
            Tuple of (price, provider_name)
            
        Raises:
            HTTPException: If all providers fail
        """
        # Define providers in order of preference
        providers = [
            ("primary", settings.PRIMARY_PRICE_API_URL, settings.PRIMARY_PRICE_API_KEY, self.primary_circuit),
            ("secondary", settings.SECONDARY_PRICE_API_URL, settings.SECONDARY_PRICE_API_KEY, self.secondary_circuit),
            ("tertiary", settings.TERTIARY_PRICE_API_URL, settings.TERTIARY_PRICE_API_KEY, self.tertiary_circuit)
        ]
        
        errors = []
        
        # Try each provider in order
        for provider_name, provider_url, provider_key, circuit in providers:
            # Skip if circuit is open (provider is failing)
            if circuit.status == CircuitStatus.OPEN:
                logger.warning(f"Skipping {provider_name} price provider (circuit open)")
                continue
            
            try:
                # Attempt to fetch from this provider
                price = await self._fetch_from_provider(
                    provider_name=provider_name,
                    provider_url=provider_url,
                    provider_key=provider_key
                )
                
                # Success - mark circuit as successful
                circuit.success()
                
                # Update provider status in Redis
                await self._update_provider_status(provider_name, "success")
                
                logger.info(f"Successfully fetched gold price from {provider_name}: ${price}")
                return price, provider_name
                
            except Exception as e:
                # Log the error
                error_msg = f"Error fetching gold price from {provider_name}: {str(e)}"
                logger.error(error_msg)
                errors.append(error_msg)
                
                # Mark circuit as failed
                circuit.failure()
                
                # Update provider status in Redis
                await self._update_provider_status(provider_name, "failure", str(e))
        
        # All providers failed
        error_message = "All price providers failed: " + "; ".join(errors)
        logger.critical(error_message)
        
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Price data temporarily unavailable"
        )
    
    async def _fetch_fx_rates_with_fallback(self, base_currency: str) -> Tuple[Dict[str, Decimal], str]:
        """
        Fetch FX rates with automatic fail-over between providers.
        
        Args:
            base_currency: Base currency for exchange rates
            
        Returns:
            Tuple of (rates_dict, provider_name)
            
        Raises:
            HTTPException: If all providers fail
        """
        # Define providers in order of preference
        providers = [
            ("primary", settings.PRIMARY_FX_API_URL, settings.PRIMARY_FX_API_KEY, self.primary_circuit),
            ("secondary", settings.SECONDARY_FX_API_URL, settings.SECONDARY_FX_API_KEY, self.secondary_circuit),
            ("tertiary", settings.TERTIARY_FX_API_URL, settings.TERTIARY_FX_API_KEY, self.tertiary_circuit)
        ]
        
        errors = []
        
        # Try each provider in order
        for provider_name, provider_url, provider_key, circuit in providers:
            # Skip if circuit is open (provider is failing)
            if circuit.status == CircuitStatus.OPEN:
                logger.warning(f"Skipping {provider_name} FX provider (circuit open)")
                continue
            
            try:
                # Attempt to fetch from this provider
                rates = await self._fetch_fx_from_provider(
                    provider_name=provider_name,
                    provider_url=provider_url,
                    provider_key=provider_key,
                    base_currency=base_currency
                )
                
                # Success - mark circuit as successful
                circuit.success()
                
                # Update provider status in Redis
                await self._update_provider_status(f"{provider_name}_fx", "success")
                
                logger.info(f"Successfully fetched FX rates from {provider_name}")
                return rates, provider_name
                
            except Exception as e:
                # Log the error
                error_msg = f"Error fetching FX rates from {provider_name}: {str(e)}"
                logger.error(error_msg)
                errors.append(error_msg)
                
                # Mark circuit as failed
                circuit.failure()
                
                # Update provider status in Redis
                await self._update_provider_status(f"{provider_name}_fx", "failure", str(e))
        
        # All providers failed
        error_message = "All FX providers failed: " + "; ".join(errors)
        logger.critical(error_message)
        
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="FX data temporarily unavailable"
        )
    
    async def _fetch_from_provider(
        self, 
        provider_name: str, 
        provider_url: str, 
        provider_key: Optional[str]
    ) -> Decimal:
        """
        Fetch gold price from a specific provider.
        
        Args:
            provider_name: Name of the provider for logging
            provider_url: Provider API URL
            provider_key: Provider API key
            
        Returns:
            Gold price as Decimal
            
        Raises:
            PriceProviderException: If provider fails
        """
        if not provider_url:
            raise PriceProviderException(f"{provider_name} provider URL not configured")
        
        # Build headers
        headers = {}
        if provider_key:
            # Different providers use different header formats
            if provider_name == "primary":
                headers["x-api-key"] = provider_key
            elif provider_name == "secondary":
                headers["x-access-token"] = provider_key
            else:
                # For tertiary, add key to URL instead of header
                provider_url = f"{provider_url}?api_key={provider_key}&base=USD&currencies=XAU"
        
        try:
            async with httpx.AsyncClient(timeout=PROVIDER_TIMEOUT) as client:
                logger.debug(f"Fetching gold price from {provider_name} ({provider_url})")
                response = await client.get(provider_url, headers=headers)
                
                # Check for HTTP errors
                response.raise_for_status()
                
                # Parse response
                data = response.json()
                
                # Extract price (different providers have different formats)
                if provider_name == "primary":
                    # Primary provider format
                    if "price" in data:
                        return Decimal(str(data["price"]))
                    raise PriceProviderException(f"Unexpected response format from {provider_name}")
                    
                elif provider_name == "secondary":
                    # Secondary provider format
                    if "price" in data:
                        return Decimal(str(data["price"]))
                    raise PriceProviderException(f"Unexpected response format from {provider_name}")
                    
                elif provider_name == "tertiary":
                    # Tertiary provider format (inverted rate)
                    if "rates" in data and "XAU" in data["rates"]:
                        # Convert inverted rate to price
                        xau_rate = Decimal(str(data["rates"]["XAU"]))
                        if xau_rate > 0:
                            return Decimal("1") / xau_rate
                    raise PriceProviderException(f"Unexpected response format from {provider_name}")
                
                # Unknown provider or format
                raise PriceProviderException(f"Could not extract price from {provider_name} response")
                
        except httpx.HTTPStatusError as e:
            raise PriceProviderException(f"HTTP error {e.response.status_code} from {provider_name}")
        
        except httpx.RequestError as e:
            raise PriceProviderException(f"Request error from {provider_name}: {str(e)}")
        
        except Exception as e:
            raise PriceProviderException(f"Error from {provider_name}: {str(e)}")
    
    async def _fetch_fx_from_provider(
        self, 
        provider_name: str, 
        provider_url: str, 
        provider_key: Optional[str],
        base_currency: str
    ) -> Dict[str, Decimal]:
        """
        Fetch FX rates from a specific provider.
        
        Args:
            provider_name: Name of the provider for logging
            provider_url: Provider API URL
            provider_key: Provider API key
            base_currency: Base currency for rates
            
        Returns:
            Dict mapping currency codes to exchange rates
            
        Raises:
            PriceProviderException: If provider fails
        """
        if not provider_url:
            raise PriceProviderException(f"{provider_name} provider URL not configured")
        
        # Build URL with query params
        if "?" in provider_url:
            url = f"{provider_url}&base={base_currency}"
        else:
            url = f"{provider_url}?base={base_currency}"
            
        # Add API key if needed
        if provider_key:
            if provider_name == "primary":
                # Add as header instead
                pass
            elif provider_name == "secondary":
                # Add as header instead
                pass
            else:
                url = f"{url}&api_key={provider_key}"
        
        # Build headers
        headers = {}
        if provider_key:
            if provider_name == "primary":
                headers["x-api-key"] = provider_key
            elif provider_name == "secondary":
                headers["x-access-token"] = provider_key
        
        try:
            async with httpx.AsyncClient(timeout=PROVIDER_TIMEOUT) as client:
                logger.debug(f"Fetching FX rates from {provider_name} ({url})")
                response = await client.get(url, headers=headers)
                
                # Check for HTTP errors
                response.raise_for_status()
                
                # Parse response
                data = response.json()
                
                # Extract rates (different providers have different formats)
                if "rates" in data:
                    # Standard format
                    return {
                        currency: Decimal(str(rate)) 
                        for currency, rate in data["rates"].items()
                    }
                elif "quotes" in data:
                    # Format with "quotes" key
                    return {
                        # Strip the base currency from the beginning of each code
                        # e.g. "USDEUR" -> "EUR"
                        currency[len(base_currency):]: Decimal(str(rate))
                        for currency, rate in data["quotes"].items()
                    }
                
                # Unknown format
                raise PriceProviderException(f"Could not extract rates from {provider_name} response")
                
        except httpx.HTTPStatusError as e:
            raise PriceProviderException(f"HTTP error {e.response.status_code} from {provider_name}")
        
        except httpx.RequestError as e:
            raise PriceProviderException(f"Request error from {provider_name}: {str(e)}")
        
        except Exception as e:
            raise PriceProviderException(f"Error from {provider_name}: {str(e)}")
    
    async def _update_provider_status(
        self, 
        provider: str, 
        status: str, 
        error: Optional[str] = None
    ) -> None:
        """
        Update provider status in Redis.
        
        Args:
            provider: Provider name
            status: Status ('success' or 'failure')
            error: Optional error message
        """
        try:
            redis_client = await get_redis_client()
            
            status_data = {
                "status": status,
                "timestamp": time.time()
            }
            
            if error:
                status_data["error"] = error
                
            await redis_client.hset(
                CACHE_KEY_PROVIDER_STATUS,
                provider,
                json.dumps(status_data)
            )
            
        except Exception as e:
            logger.error(f"Error updating provider status: {str(e)}")


# Create singleton instance
price_service = PriceService()


# Dependency for FastAPI routes
async def get_price_service() -> PriceService:
    """Dependency to get the price service instance."""
    return price_service 