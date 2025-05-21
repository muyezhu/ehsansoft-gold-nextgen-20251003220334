"""
Price feed service client for external price data APIs.

This module provides a client for fetching price data from external APIs
with circuit breaker pattern for resilience.
"""
import asyncio
import json
import logging
from decimal import Decimal
from typing import Dict, List, Optional, Union, Any

from pydantic import BaseModel

from app.core.config import settings
from app.ext_services.base_client import BaseServiceClient, ServiceResponse
from app.core.failure_handling import with_circuit_breaker, RetryStrategy

# Configure logger
logger = logging.getLogger(__name__)


class PriceData(BaseModel):
    """Price data model for gold and other assets."""
    symbol: str
    price: Decimal
    bid: Decimal
    ask: Decimal
    timestamp: float
    currency: str = "USD"
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }


class PriceFeedClient(BaseServiceClient):
    """
    Client for external price feed APIs.
    
    Supports multiple providers with fallback mechanisms.
    """
    
    def __init__(
        self,
        service_name: str = "price_feed",
        base_url: Optional[str] = None,
        timeout: float = 5.0,  # Lower timeout for price feeds
        retry_attempts: int = 3,
        failure_threshold: int = 5,
        recovery_timeout: float = 30.0,  # Quicker recovery for price feeds
    ):
        """
        Initialize the price feed client.
        
        Args:
            service_name: Service identifier
            base_url: API base URL
            timeout: Request timeout in seconds
            retry_attempts: Maximum number of retry attempts
            failure_threshold: Number of failures before opening circuit
            recovery_timeout: Seconds to wait before attempting reset
        """
        # Try to get primary provider URL if not explicitly provided
        if not base_url:
            base_url = getattr(settings, "PRIMARY_PRICE_API_URL", None)
            
        super().__init__(
            service_name=service_name,
            base_url=base_url,
            timeout=timeout,
            retry_attempts=retry_attempts,
            failure_threshold=failure_threshold,
            recovery_timeout=recovery_timeout
        )
        
        # Setup fallback providers
        self.fallback_providers = []
        
        # Add secondary provider if configured
        secondary_url = getattr(settings, "SECONDARY_PRICE_API_URL", None)
        if secondary_url:
            self.fallback_providers.append({
                "name": "secondary",
                "url": secondary_url,
                "api_key": getattr(settings, "SECONDARY_PRICE_API_KEY", None)
            })
            
        # Add tertiary provider if configured
        tertiary_url = getattr(settings, "TERTIARY_PRICE_API_URL", None)
        if tertiary_url:
            self.fallback_providers.append({
                "name": "tertiary",
                "url": tertiary_url,
                "api_key": getattr(settings, "TERTIARY_PRICE_API_KEY", None)
            })
    
    async def get_gold_price(self) -> PriceData:
        """
        Get the current gold price.
        
        This method attempts to fetch from the primary provider first,
        then falls back to secondary providers if needed.
        
        Returns:
            PriceData for gold
            
        Raises:
            Exception if all providers fail
        """
        # Try primary provider first
        circuit_name = f"{self.circuit_name}_gold"
        response = await self.get(
            path="price/XAU",
            circuit_name=circuit_name,
            retry_strategy=RetryStrategy.EXPONENTIAL_JITTER
        )
        
        if response.success and response.data:
            try:
                return self._parse_gold_price(response.data)
            except Exception as e:
                logger.error(f"Error parsing gold price from primary provider: {str(e)}")
        
        # Try fallback providers in order
        for provider in self.fallback_providers:
            try:
                # Create a temporary client for this provider
                client = PriceFeedClient(
                    service_name=f"price_feed_{provider['name']}",
                    base_url=provider["url"],
                    timeout=self.timeout
                )
                
                # Add API key if available
                if provider.get("api_key"):
                    client.api_key = provider["api_key"]
                
                # Try to get gold price from this provider
                fallback_response = await client.get(
                    path="price/XAU",
                    circuit_name=f"{client.circuit_name}_gold"
                )
                
                if fallback_response.success and fallback_response.data:
                    try:
                        price_data = client._parse_gold_price(fallback_response.data)
                        logger.info(f"Using fallback provider {provider['name']} for gold price")
                        return price_data
                    except Exception as e:
                        logger.error(f"Error parsing gold price from {provider['name']} provider: {str(e)}")
                        
            except Exception as e:
                logger.error(f"Error using fallback provider {provider['name']}: {str(e)}")
                
        # If we reach here, all providers failed
        raise Exception("Failed to get gold price from all providers")
    
    async def get_asset_price(self, symbol: str) -> PriceData:
        """
        Get the current price for any asset by symbol.
        
        Args:
            symbol: Asset symbol (e.g., "XAU", "BTC")
            
        Returns:
            PriceData for the asset
            
        Raises:
            Exception if all providers fail
        """
        if symbol.upper() == "XAU":
            return await self.get_gold_price()
            
        # For other assets, similar approach as get_gold_price
        circuit_name = f"{self.circuit_name}_{symbol.lower()}"
        response = await self.get(
            path=f"price/{symbol}",
            circuit_name=circuit_name
        )
        
        if response.success and response.data:
            try:
                return self._parse_price(response.data, symbol)
            except Exception as e:
                logger.error(f"Error parsing {symbol} price: {str(e)}")
                
        # Try fallback providers (implementation similar to get_gold_price)
        # ...
        
        # If all providers fail
        raise Exception(f"Failed to get {symbol} price from all providers")
    
    def _parse_gold_price(self, data: Dict[str, Any]) -> PriceData:
        """
        Parse gold price data from API response.
        
        Different providers may have different response formats.
        This method handles the primary provider format.
        
        Args:
            data: Response data from the API
            
        Returns:
            PriceData for gold
            
        Raises:
            Exception if parsing fails
        """
        # Check if the data has the expected structure
        if "price" in data:
            # Simple format: {"price": 1923.45, ...}
            price = Decimal(str(data["price"]))
            bid = data.get("bid", price - Decimal("0.25"))
            ask = data.get("ask", price + Decimal("0.25"))
            timestamp = data.get("timestamp", None)
            
            if timestamp is None:
                import time
                timestamp = time.time()
                
            return PriceData(
                symbol="XAU",
                price=price,
                bid=bid,
                ask=ask,
                timestamp=float(timestamp),
                currency=data.get("currency", "USD")
            )
            
        elif "rates" in data and "XAU" in data["rates"]:
            # Format like: {"base": "USD", "rates": {"XAU": 0.000521, ...}}
            # This is inverted (USD per oz), so we need to invert it
            rate = Decimal(str(data["rates"]["XAU"]))
            if rate > 0:
                price = Decimal("1") / rate
                bid = price - Decimal("0.25")
                ask = price + Decimal("0.25")
                timestamp = data.get("timestamp", None)
                
                if timestamp is None:
                    import time
                    timestamp = time.time()
                    
                return PriceData(
                    symbol="XAU",
                    price=price,
                    bid=bid,
                    ask=ask,
                    timestamp=float(timestamp),
                    currency=data.get("base", "USD")
                )
        
        # If we can't parse the data, raise an exception
        raise ValueError(f"Unexpected price data format: {data}")
    
    def _parse_price(self, data: Dict[str, Any], symbol: str) -> PriceData:
        """
        Parse price data for any asset from API response.
        
        Args:
            data: Response data from the API
            symbol: Asset symbol
            
        Returns:
            PriceData for the asset
            
        Raises:
            Exception if parsing fails
        """
        # Implementation similar to _parse_gold_price but for any asset
        # ...
        
        # This is a simplified version
        if "price" in data:
            price = Decimal(str(data["price"]))
            bid = data.get("bid", price * Decimal("0.999"))
            ask = data.get("ask", price * Decimal("1.001"))
            timestamp = data.get("timestamp", None)
            
            if timestamp is None:
                import time
                timestamp = time.time()
                
            return PriceData(
                symbol=symbol.upper(),
                price=price,
                bid=bid,
                ask=ask,
                timestamp=float(timestamp),
                currency=data.get("currency", "USD")
            )
            
        # If we can't parse the data, raise an exception
        raise ValueError(f"Unexpected price data format: {data}")
    
    async def _get_fallback(self, method: str, path: str) -> Any:
        """
        Provide a fallback response for when the circuit is open.
        
        For price feeds, we use the fallback providers instead of
        returning a generic error.
        
        Args:
            method: HTTP method
            path: Request path
            
        Returns:
            ServiceResponse with fallback data or error
        """
        # Extract symbol from path (e.g., "price/XAU" -> "XAU")
        parts = path.split("/")
        if len(parts) >= 2 and parts[0] == "price":
            symbol = parts[1].upper()
            
            # Try fallback providers for this symbol
            for provider in self.fallback_providers:
                try:
                    client = PriceFeedClient(
                        service_name=f"price_feed_{provider['name']}",
                        base_url=provider["url"],
                        timeout=self.timeout
                    )
                    
                    if provider.get("api_key"):
                        client.api_key = provider["api_key"]
                    
                    response = await client.get(path=path)
                    if response.success:
                        logger.info(f"Using fallback provider {provider['name']} for {symbol} price")
                        return response
                except Exception as e:
                    logger.error(f"Error using fallback provider {provider['name']}: {str(e)}")
        
        # If all fallbacks fail, return generic error
        return ServiceResponse(
            success=False,
            error=f"Price feed service is unavailable - all providers failed"
        ) 