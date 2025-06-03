import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from decimal import Decimal
from datetime import datetime, timedelta
import time
import json

from fastapi import HTTPException

# Models and functions to test from app.services.prices
from app.services.prices import (
    PriceHistory,
    PricePoint,
    CurrentPrice,
    get_price_history,
    get_current_price,
    build_current_price # build_current_price is also used by get_current_price's fallback/cache miss path
)

# Exception from app.utils.pricing
from app.utils.pricing import PriceUnavailable

# Paths for mocking
MOCK_PRICE_FEED_CLIENT_PATH = "app.services.prices.PriceFeedClient"
# This path targets get_gold_price as imported and used within app.services.prices,
# which ultimately calls the one in app.utils.pricing.
MOCK_UTILS_GET_GOLD_PRICE_PATH = "app.services.prices.get_gold_price"
MOCK_REDIS_CLIENT_PATH = "app.services.prices.get_redis_client"

@pytest.fixture
def mock_request():
    # A simple mock for the Request object, sufficient if only used for type hinting
    # If specific attributes of request are accessed, more detail might be needed.
    return MagicMock(name="MockRequest")

# === Tests for get_price_history ===

@pytest.mark.asyncio
async def test_get_price_history_success(mock_request):
    mock_pfc_instance = AsyncMock()
    # Data from PriceFeedClient's get_gold_price_history
    client_response_data = [
        {'timestamp': datetime(2023, 1, 1, 10, 0, 0).timestamp(), 'price': Decimal('1900.50')},
        {'timestamp': datetime(2023, 1, 1, 11, 0, 0).timestamp(), 'price': Decimal('1901.00')}
    ]
    mock_pfc_instance.get_gold_price_history.return_value = client_response_data

    start_time_ts = datetime(2023, 1, 1, 0, 0, 0).timestamp()
    end_time_ts = datetime(2023, 1, 1, 23, 59, 59).timestamp()

    # Patch PriceFeedClient constructor, and Redis for cache miss
    with patch(MOCK_PRICE_FEED_CLIENT_PATH, return_value=mock_pfc_instance) as mock_pfc_constructor:
        mock_redis = AsyncMock()
        mock_redis.get.return_value = None # Simulate cache miss
        mock_redis.set = AsyncMock() # Mock set to prevent actual Redis calls from decorator
        with patch(MOCK_REDIS_CLIENT_PATH, AsyncMock(return_value=mock_redis)):
            result = await get_price_history(
                request=mock_request,
                interval="1h",
                start_time=start_time_ts,
                end_time=end_time_ts
            )

    mock_pfc_constructor.assert_called_once()
    mock_pfc_instance.get_gold_price_history.assert_called_once_with(
        start_date="2023-01-01", # Correctly formatted date string
        end_date="2023-01-01",   # Correctly formatted date string
        interval="1h"
    )

    assert isinstance(result, PriceHistory)
    assert result.interval == "1h"
    assert result.start_time == start_time_ts
    assert result.end_time == end_time_ts
    assert len(result.data) == 2

    assert isinstance(result.data[0], PricePoint)
    assert result.data[0].timestamp == client_response_data[0]['timestamp']
    assert result.data[0].price == Decimal('1900.50')
    assert result.data[0].volume == Decimal('0') # Volume should be Decimal(0)

    assert isinstance(result.data[1], PricePoint)
    assert result.data[1].timestamp == client_response_data[1]['timestamp']
    assert result.data[1].price == Decimal('1901.00')
    assert result.data[1].volume == Decimal('0')

@pytest.mark.asyncio
async def test_get_price_history_client_api_error(mock_request):
    mock_pfc_instance = AsyncMock()
    mock_pfc_instance.get_gold_price_history.side_effect = Exception("API is down")

    start_time_ts = datetime(2023, 1, 1, 0, 0, 0).timestamp()
    end_time_ts = datetime(2023, 1, 1, 23, 59, 59).timestamp()

    with patch(MOCK_PRICE_FEED_CLIENT_PATH, return_value=mock_pfc_instance):
        mock_redis = AsyncMock()
        mock_redis.get.return_value = None # Simulate cache miss
        with patch(MOCK_REDIS_CLIENT_PATH, AsyncMock(return_value=mock_redis)):
            with pytest.raises(HTTPException) as exc_info:
                await get_price_history(
                    request=mock_request,
                    interval="1h",
                    start_time=start_time_ts,
                    end_time=end_time_ts
                )
            assert exc_info.value.status_code == 503
            assert "Historical gold price data is currently unavailable" in str(exc_info.value.detail)

@pytest.mark.asyncio
async def test_get_price_history_invalid_timestamps(mock_request):
    # Test with timestamps that might cause strftime to fail (e.g., negative)
    # Note: Python's fromtimestamp can handle many large numbers, but behavior for
    # extreme values or negatives can be platform-dependent or raise ValueError/OverflowError.
    invalid_start_time_ts = -1  # Negative timestamp
    valid_end_time_ts = datetime(2023, 1, 1, 23, 59, 59).timestamp()

    mock_redis = AsyncMock()
    mock_redis.get.return_value = None # Simulate cache miss
    with patch(MOCK_REDIS_CLIENT_PATH, AsyncMock(return_value=mock_redis)):
        with pytest.raises(HTTPException) as exc_info:
            await get_price_history(
                request=mock_request,
                interval="1h",
                start_time=invalid_start_time_ts,
                end_time=valid_end_time_ts
            )
        assert exc_info.value.status_code == 400
        assert "Invalid start_time or end_time format" in str(exc_info.value.detail)

    # Test with end_time that would cause an error
    valid_start_time_ts = datetime(2023, 1, 1, 0, 0, 0).timestamp()
    # A very large number that might be out of range for strftime depending on system
    problematic_end_time_ts = datetime(2200, 1, 1).timestamp() * 1000

    with patch(MOCK_REDIS_CLIENT_PATH, AsyncMock(return_value=mock_redis)):
        with pytest.raises(HTTPException) as exc_info:
             await get_price_history(
                request=mock_request,
                interval="1h",
                start_time=valid_start_time_ts,
                end_time=problematic_end_time_ts
            )
        assert exc_info.value.status_code == 400
        assert "Invalid start_time or end_time format" in str(exc_info.value.detail)


@pytest.mark.asyncio
async def test_get_price_history_invalid_interval(mock_request):
    start_time_ts = datetime(2023, 1, 1, 0, 0, 0).timestamp()
    end_time_ts = datetime(2023, 1, 1, 23, 59, 59).timestamp()

    # No need to mock PriceFeedClient or Redis here as it should fail before that
    with pytest.raises(HTTPException) as exc_info:
        await get_price_history(
            request=mock_request,
            interval="invalid_interval", # Not in valid_intervals
            start_time=start_time_ts,
            end_time=end_time_ts
        )
    assert exc_info.value.status_code == 400
    assert "Invalid interval. Must be one of" in str(exc_info.value.detail)

# === Tests for get_current_price ===
# Note: get_current_price has a @cache_endpoint decorator.
# We simulate cache misses to test the underlying logic.

@pytest.mark.asyncio
async def test_get_current_price_success(mock_request):
    mock_gold_price = Decimal("1950.75")

    # Patch the get_gold_price utility function that get_current_price calls
    with patch(MOCK_UTILS_GET_GOLD_PRICE_PATH, AsyncMock(return_value=mock_gold_price)) as mock_util_get_price:
        mock_redis = AsyncMock()
        mock_redis.get.return_value = None # Simulate cache miss for CACHE_KEY_CURRENT_PRICE
        mock_redis.set = AsyncMock() # Mock set for the decorator
        with patch(MOCK_REDIS_CLIENT_PATH, AsyncMock(return_value=mock_redis)):
            result = await get_current_price(request=mock_request)

    mock_util_get_price.assert_called_once() # Ensure our utility function was called

    assert isinstance(result, CurrentPrice)
    # build_current_price logic: buy_price = base_price + (spread / 2), sell_price = base_price - (spread / 2)
    # spread = Decimal('0.25')
    expected_buy_price = mock_gold_price + Decimal('0.125')
    expected_sell_price = mock_gold_price - Decimal('0.125')

    assert result.buy_price == expected_buy_price
    assert result.sell_price == expected_sell_price
    assert result.source == "real" # Assuming 'real' is set when get_gold_price succeeds
    assert result.last_updated == pytest.approx(time.time(), abs=5) # Check timestamp is recent

@pytest.mark.asyncio
async def test_get_current_price_unavailable_error(mock_request):
    # Simulate get_gold_price raising PriceUnavailable
    with patch(MOCK_UTILS_GET_GOLD_PRICE_PATH, AsyncMock(side_effect=PriceUnavailable("Service down"))) as mock_util_get_price:
        mock_redis = AsyncMock()
        mock_redis.get.return_value = None # Simulate cache miss
        with patch(MOCK_REDIS_CLIENT_PATH, AsyncMock(return_value=mock_redis)):
            with pytest.raises(HTTPException) as exc_info:
                await get_current_price(request=mock_request)

            assert exc_info.value.status_code == 503
            assert "Gold price is currently unavailable" in str(exc_info.value.detail)

    mock_util_get_price.assert_called_once()

# === Tests for build_current_price (helper, but its logic is key) ===
@pytest.mark.asyncio
async def test_build_current_price():
    base_price = Decimal("2000.00")
    current_price_dict = await build_current_price(base_price)

    assert current_price_dict["buy_price"] == base_price + Decimal("0.125")
    assert current_price_dict["sell_price"] == base_price - Decimal("0.125")
    assert current_price_dict["last_updated"] == pytest.approx(time.time(), abs=1)
    # Daily stats are random, so just check they exist and are Decimals
    assert isinstance(current_price_dict["daily_change"], Decimal)
    assert isinstance(current_price_dict["daily_high"], Decimal)
    assert isinstance(current_price_dict["daily_low"], Decimal)


# Example of how cache might be tested (if @cache_endpoint was not used or for specific cache logic)
@pytest.mark.asyncio
async def test_get_price_history_cached_response(mock_request):
    start_time_ts = datetime(2023, 1, 1, 0, 0, 0).timestamp()
    end_time_ts = datetime(2023, 1, 1, 23, 59, 59).timestamp()
    interval = "1h"

    # Prepare a cached PriceHistory object (as JSON string, how it would be in Redis)
    cached_price_points_data = [
        {"timestamp": start_time_ts + 3600, "price": 1910.0, "volume": 0.0},
        {"timestamp": start_time_ts + 7200, "price": 1912.5, "volume": 0.0}
    ]
    cached_history_data = {
        "interval": interval,
        "start_time": start_time_ts,
        "end_time": end_time_ts,
        "data": cached_price_points_data
    }

    mock_redis = AsyncMock()
    # Simulate cache hit: redis_client.get returns the JSON string
    mock_redis.get.return_value = json.dumps(cached_history_data)

    with patch(MOCK_REDIS_CLIENT_PATH, AsyncMock(return_value=mock_redis)):
        with patch(MOCK_PRICE_FEED_CLIENT_PATH) as mock_pfc_constructor: # Ensure PFC is NOT called
            result = await get_price_history(
                request=mock_request,
                interval=interval,
                start_time=start_time_ts,
                end_time=end_time_ts
            )

    mock_pfc_constructor.assert_not_called() # PriceFeedClient should not be instantiated

    assert isinstance(result, PriceHistory)
    assert result.interval == interval
    assert len(result.data) == 2
    assert result.data[0].price == Decimal("1910.0")
    assert result.data[0].timestamp == cached_price_points_data[0]["timestamp"]

# This is a simplified test for cache hit. The actual @cache_endpoint decorator
# involves more complex logic (e.g. generating cache key based on function args, request object).
# Fully testing the decorator might require integration tests or more complex unit test setups.
# The provided test above assumes that if redis.get() returns data, it's parsed and returned.
# The actual decorator would handle the key generation and JSON parsing itself.
# The manual cache logic inside get_price_history is a fallback and should ideally be removed if decorator is trusted.
# For the purpose of this test, we are testing the behavior *as if* the decorator successfully retrieved from cache.
# The decorator would return the PriceHistory object directly, not requiring the manual parsing within the function.
# The test is adjusted to reflect that the decorator would handle this.

# To properly test the decorator's effect, one might need to inspect what the decorator itself puts into cache
# and what it retrieves, which is outside the scope of *unit* testing the function's internal logic
# when a cache hit occurs *before* the function body executes.
# The test `test_get_price_history_success` already tests the "cache miss" path where the function body executes.
# The `cache_endpoint` decorator should ideally handle Pydantic model serialization/deserialization.

if __name__ == "__main__":
    pytest.main()
