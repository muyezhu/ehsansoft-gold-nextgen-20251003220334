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
        # API key would be sourced from settings and passed here
        # Try to get primary provider URL if not explicitly provided
        if not base_url:
            base_url = getattr(settings, "PRIMARY_PRICE_API_URL", "https://api.example.com/v1/")
            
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
        # Assumed API response format:
        # {
        #   "symbol": "XAUUSD",
        #   "price": 1850.50,
        #   "timestamp": 1678886400
        # }
        if "price" in data and "timestamp" in data:
            price = Decimal(str(data["price"]))
            # Derive bid/ask with a small spread if not provided
            bid = data.get("bid", price - Decimal("0.25"))
            ask = data.get("ask", price + Decimal("0.25"))
            timestamp = float(data["timestamp"])
            
            # Symbol and currency can be hardcoded for now
            return PriceData(
                symbol="XAU",  # Hardcoded
                price=price,
                bid=Decimal(str(bid)),
                ask=Decimal(str(ask)),
                timestamp=timestamp,
                currency="USD"  # Hardcoded
            )
        
        # If we can't parse the data, raise an exception
        logger.error(f"Unexpected price data format: {data}")
        raise ValueError(f"Unexpected price data format for gold: {data}")
    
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

    # In a production system, historical data might be cached more aggressively or stored in a time-series database.
    async def get_gold_price_history(self, start_date: str, end_date: str, interval: str) -> List[Dict[str, Any]]:
        """
        Get historical gold prices for a given period and interval.

        Args:
            start_date: Start date in YYYY-MM-DD format
            end_date: End date in YYYY-MM-DD format
            interval: Data interval (e.g., "daily", "hourly")

        Returns:
            List of historical price data points

        Raises:
            Exception if the API call fails or data parsing fails
        """
        params = {
            "start_date": start_date,
            "end_date": end_date,
            "interval": interval
        }
        circuit_name = f"{self.circuit_name}_gold_history"

        response = await self.get(
            path="history/gold",
            params=params,
            circuit_name=circuit_name,
            retry_strategy=RetryStrategy.EXPONENTIAL_JITTER
        )

        if response.success and response.data:
            try:
                return self._parse_gold_price_history(response.data)
            except Exception as e:
                logger.error(f"Error parsing gold price history: {str(e)}")
                raise  # Re-raise the exception after logging

        raise Exception(f"Failed to get gold price history from {self.base_url}")

    def _parse_gold_price_history(self, data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Parse historical gold price data from API response.

        Expected API response format:
        {
          "symbol": "XAUUSD",
          "history": [
            {"date": "2023-03-01", "price": 1820.30},
            {"date": "2023-03-02", "price": 1825.10"}
          ]
        }

        Args:
            data: Response data from the API

        Returns:
            List of parsed historical data points [{'timestamp': ..., 'price': ...}]

        Raises:
            ValueError if parsing fails
        """
        if "history" not in data or not isinstance(data["history"], list):
            logger.error(f"Unexpected historical data format: {data}")
            raise ValueError("Invalid historical data format: 'history' field is missing or not a list.")

        parsed_history = []
        for item in data["history"]:
            if "date" not in item or "price" not in item:
                logger.warning(f"Skipping invalid history item: {item}")
                continue

            try:
                # Convert date string to timestamp (seconds since epoch)
                # Assumes date is in YYYY-MM-DD format.
                from datetime import datetime
                dt_obj = datetime.strptime(item["date"], "%Y-%m-%d")
                timestamp = dt_obj.timestamp()

                parsed_history.append({
                    "timestamp": timestamp,
                    "price": Decimal(str(item["price"]))
                })
            except (ValueError, TypeError) as e:
                logger.warning(f"Error parsing history item {item}: {str(e)}")
                continue # Skip items that can't be parsed

        return parsed_history
    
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