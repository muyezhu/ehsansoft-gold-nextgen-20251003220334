"""
Price API endpoints for accessing FX and gold pricing data.

These endpoints provide:
- Current gold price (cached for 5 seconds)
- Current FX rates (cached for 5 seconds)
- Historical price data
"""

from typing import Dict, Any, Optional, List
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.services.price import get_price_service, PriceService
from app.utils.cache import cache_endpoint

# Create router
router = APIRouter(
    prefix="/prices",
    tags=["Prices"],
    responses={404: {"description": "Not found"}},
)


@router.get("/gold")
@cache_endpoint(prefix="prices:gold", expire_seconds=5, add_cdn_headers=True)
async def get_gold_price(
    price_service: PriceService = Depends(get_price_service)
):
    """
    Get the current gold price.
    
    Returns:
        Gold price data with buy and sell prices
    """
    gold_price = await price_service.get_gold_price()
    
    # Add spread for buy/sell prices (just for example)
    spread = Decimal("0.25")  # 25 cents spread
    
    return {
        "price": float(gold_price),
        "buy_price": float(gold_price + spread/2),
        "sell_price": float(gold_price - spread/2),
        "currency": "USD",
        "unit": "troy_ounce"
    }


@router.get("/fx")
@cache_endpoint(prefix="prices:fx", expire_seconds=5, add_cdn_headers=True)
async def get_fx_rates(
    base: str = Query("USD", description="Base currency"),
    price_service: PriceService = Depends(get_price_service)
):
    """
    Get current FX rates against a base currency.
    
    Args:
        base: Base currency code (default: USD)
        
    Returns:
        FX rate data with rates against the base currency
    """
    rates = await price_service.get_fx_rates(base_currency=base)
    
    return {
        "base": base,
        "rates": {k: float(v) for k, v in rates.items()},
        "timestamp": int(__import__("time").time())
    }


@router.get("/providers/status")
async def get_provider_status(
    price_service: PriceService = Depends(get_price_service)
):
    """
    Get status of price data providers.
    
    Returns:
        Status information for each provider
    """
    redis_client = await __import__("app.core.redis").get_redis_client()
    
    provider_status = await redis_client.hgetall("prices:provider:status")
    
    # Parse JSON values
    status_data = {}
    for provider, status_json in provider_status.items():
        status_data[provider] = __import__("json").loads(status_json)
    
    return {
        "providers": status_data,
        "primary_circuit": str(price_service.primary_circuit.status),
        "secondary_circuit": str(price_service.secondary_circuit.status),
        "tertiary_circuit": str(price_service.tertiary_circuit.status)
    } 