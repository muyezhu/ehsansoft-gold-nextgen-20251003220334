import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from decimal import Decimal
import json
import time

# Functions/Classes to test/mock
from app.utils.pricing import get_gold_price, PriceUnavailable
# Import PriceData from where it's defined, assuming ext_services
from app.ext_services.price_feed import PriceData

# Constants from app.utils.pricing that are used in tests
from app.utils.pricing import (
    PRICE_CACHE_KEY,
    LAST_VALID_PRICE_KEY,
    MAX_PRICE_AGE_SECONDS,
    FALLBACK_PRICE_AGE_SECONDS
)

# Paths for mocking
MOCK_PRICE_FEED_CLIENT_PATH = "app.utils.pricing.PriceFeedClient"
MOCK_REDIS_CLIENT_PATH = "app.utils.pricing.get_redis_client"
MOCK_VALIDATE_PRICE_PATH = "app.utils.pricing.validate_price"
MOCK_UPDATE_SOURCE_STATUS_PATH = "app.utils.pricing.update_price_source_status"
MOCK_STORE_LAST_VALID_PRICE_PATH = "app.utils.pricing.store_last_valid_price"


@pytest.fixture
def mock_redis_client_fixture():
    redis_mock = AsyncMock(name="MockRedisClient")
    # Default to cache miss for all 'get' calls unless overridden by side_effect
    redis_mock.get.return_value = None
    redis_mock.set = AsyncMock(name="MockRedisSet") # To check set calls
    # Mock hgetall for get_price_sources_status if that's also tested here (not primary focus)
    redis_mock.hgetall.return_value = {}
    return redis_mock

@pytest.fixture
def mock_pfc_instance_fixture(): # Renamed to avoid conflict
    client_mock = AsyncMock(name="MockPriceFeedClientInstance")
    return client_mock

@pytest.mark.asyncio
async def test_get_gold_price_success_cache_miss_pfc_success(
    mock_redis_client_fixture, mock_pfc_instance_fixture
):
    current_time = time.time()
    mock_price_data = PriceData(
        symbol="XAU",
        price=Decimal("1900.50"),
        bid=Decimal("1900.25"),
        ask=Decimal("1900.75"),
        timestamp=current_time, # PFC returns live timestamp
        currency="USD"
    )
    mock_pfc_instance_fixture.get_gold_price.return_value = mock_price_data

    # Patch all dependencies
    with patch(MOCK_REDIS_CLIENT_PATH, return_value=mock_redis_client_fixture), \
         patch(MOCK_PRICE_FEED_CLIENT_PATH, return_value=mock_pfc_instance_fixture) as mock_pfc_constructor, \
         patch(MOCK_VALIDATE_PRICE_PATH, AsyncMock(return_value=True)) as mock_validate, \
         patch(MOCK_UPDATE_SOURCE_STATUS_PATH, AsyncMock()) as mock_update_status, \
         patch(MOCK_STORE_LAST_VALID_PRICE_PATH, AsyncMock()) as mock_store_last:

        result = await get_gold_price()

        assert result == Decimal("1900.50")

        # Verify interactions
        mock_redis_client_fixture.get.assert_called_once_with(PRICE_CACHE_KEY)
        mock_pfc_constructor.assert_called_once() # PFC instantiated
        mock_pfc_instance_fixture.get_gold_price.assert_called_once() # Method called
        mock_validate.assert_called_once_with(Decimal("1900.50"), "PriceFeedClient")

        # Check caching calls for PRICE_CACHE_KEY
        # set call is [name, value, ex=expiry]
        args_pc, kwargs_pc = mock_redis_client_fixture.set.call_args_list[0]
        assert args_pc[0] == PRICE_CACHE_KEY
        cached_data_pc = json.loads(args_pc[1])
        assert cached_data_pc["price"] == "1900.50"
        assert cached_data_pc["source"] == "PriceFeedClient"
        assert "timestamp" in cached_data_pc # Ensure timestamp is being cached
        assert kwargs_pc["ex"] == MAX_PRICE_AGE_SECONDS * 2

        mock_store_last.assert_called_once_with(Decimal("1900.50"), "PriceFeedClient")
        mock_update_status.assert_called_once_with("PriceFeedClient", True, Decimal("1900.50"))

@pytest.mark.asyncio
async def test_get_gold_price_success_cache_hit(mock_redis_client_fixture):
    current_time = time.time()
    cached_data = {
        "price": "1890.00",
        "source": "PriceFeedClient", # Source from previous PFC fetch
        "timestamp": current_time - (MAX_PRICE_AGE_SECONDS / 2) # Recent enough
    }
    mock_redis_client_fixture.get.return_value = json.dumps(cached_data)

    with patch(MOCK_REDIS_CLIENT_PATH, return_value=mock_redis_client_fixture), \
         patch(MOCK_PRICE_FEED_CLIENT_PATH, AsyncMock()) as mock_pfc_constructor: # PFC should not be called

        result = await get_gold_price()

        assert result == Decimal("1890.00")
        mock_redis_client_fixture.get.assert_called_once_with(PRICE_CACHE_KEY)
        mock_pfc_constructor.assert_not_called() # Ensure PFC was not instantiated

@pytest.mark.asyncio
async def test_get_gold_price_pfc_fails_fallback_to_last_valid_success(
    mock_redis_client_fixture, mock_pfc_instance_fixture
):
    mock_pfc_instance_fixture.get_gold_price.side_effect = Exception("PriceFeedClient is down")

    current_time = time.time()
    fallback_data = {
        "price": "1880.00",
        "source": "OldSource", # Could be PriceFeedClient from a previous run
        "timestamp": current_time - (FALLBACK_PRICE_AGE_SECONDS / 2) # Recent enough for fallback
    }
    # First get for PRICE_CACHE_KEY returns None (cache miss)
    # Second get for LAST_VALID_PRICE_KEY returns the fallback_data
    mock_redis_client_fixture.get.side_effect = [None, json.dumps(fallback_data)]

    with patch(MOCK_REDIS_CLIENT_PATH, return_value=mock_redis_client_fixture), \
         patch(MOCK_PRICE_FEED_CLIENT_PATH, return_value=mock_pfc_instance_fixture), \
         patch(MOCK_UPDATE_SOURCE_STATUS_PATH, AsyncMock()) as mock_update_status:

        result = await get_gold_price()
        assert result == Decimal("1880.00")

        # Verify that PriceFeedClient was attempted and failed
        mock_pfc_instance_fixture.get_gold_price.assert_called_once()
        # Verify update_price_source_status was called for the failure of PriceFeedClient
        # Note: The original code calls this with (source_name, False, None) if price_data_obj is None
        # or if price_data_obj.price is None. If an exception occurs before this, it might not be called
        # or called with (..., False, None). The current implementation calls it after exception.
        mock_update_status.assert_called_once_with("PriceFeedClient", False, None)

        assert mock_redis_client_fixture.get.call_count == 2
        mock_redis_client_fixture.get.assert_any_call(PRICE_CACHE_KEY)
        mock_redis_client_fixture.get.assert_any_call(LAST_VALID_PRICE_KEY)

@pytest.mark.asyncio
async def test_get_gold_price_pfc_fails_no_valid_fallback(
    mock_redis_client_fixture, mock_pfc_instance_fixture
):
    mock_pfc_instance_fixture.get_gold_price.side_effect = Exception("PriceFeedClient is down")

    current_time = time.time()
    # Fallback data is too old
    stale_fallback_data = {
        "price": "1870.00",
        "source": "OldSourceStale",
        "timestamp": current_time - (FALLBACK_PRICE_AGE_SECONDS * 2) # Too old
    }
    # Cache miss for PRICE_CACHE_KEY, then stale data for LAST_VALID_PRICE_KEY
    mock_redis_client_fixture.get.side_effect = [None, json.dumps(stale_fallback_data)]

    with patch(MOCK_REDIS_CLIENT_PATH, return_value=mock_redis_client_fixture), \
         patch(MOCK_PRICE_FEED_CLIENT_PATH, return_value=mock_pfc_instance_fixture), \
         patch(MOCK_UPDATE_SOURCE_STATUS_PATH, AsyncMock()) as mock_update_status:

        with pytest.raises(PriceUnavailable):
            await get_gold_price()

        mock_update_status.assert_called_once_with("PriceFeedClient", False, None)

@pytest.mark.asyncio
async def test_get_gold_price_pfc_success_price_validation_fails(
    mock_redis_client_fixture, mock_pfc_instance_fixture
):
    current_time = time.time()
    # PriceFeedClient returns a price that validate_price will reject
    mock_price_data = PriceData(
        symbol="XAU", price=Decimal("0.50"), # Assume this is an invalidly low price
        bid=Decimal("0.49"), ask=Decimal("0.51"), timestamp=current_time, currency="USD"
    )
    mock_pfc_instance_fixture.get_gold_price.return_value = mock_price_data

    # No primary cache, no valid fallback cache for LAST_VALID_PRICE_KEY
    mock_redis_client_fixture.get.side_effect = [None, None]

    with patch(MOCK_REDIS_CLIENT_PATH, return_value=mock_redis_client_fixture), \
         patch(MOCK_PRICE_FEED_CLIENT_PATH, return_value=mock_pfc_instance_fixture), \
         patch(MOCK_VALIDATE_PRICE_PATH, AsyncMock(return_value=False)) as mock_validate, \
         patch(MOCK_UPDATE_SOURCE_STATUS_PATH, AsyncMock()) as mock_update_status, \
         patch(MOCK_STORE_LAST_VALID_PRICE_PATH, AsyncMock()) as mock_store_last: # store_last_valid_price should not be called

        with pytest.raises(PriceUnavailable): # Expecting PriceUnavailable as no fallback
            await get_gold_price()

        mock_validate.assert_called_once_with(Decimal("0.50"), "PriceFeedClient")
        # update_price_source_status should be called indicating validation failure (treated as 'down')
        # The actual implementation calls update_price_source_status(source_name_pfc, False, price)
        mock_update_status.assert_called_once_with("PriceFeedClient", False, Decimal("0.50"))
        mock_store_last.assert_not_called() # Price was invalid, so not stored as last valid
        # PRICE_CACHE_KEY should not be set with an invalid price
        set_calls_for_price_cache_key = [
            call for call in mock_redis_client_fixture.set.call_args_list
            if call[0][0] == PRICE_CACHE_KEY
        ]
        assert not set_calls_for_price_cache_key


@pytest.mark.asyncio
async def test_get_gold_price_pfc_returns_none_data_fallback_success(
    mock_redis_client_fixture, mock_pfc_instance_fixture
):
    # Simulate PFC returning None or an object without a price attribute
    mock_pfc_instance_fixture.get_gold_price.return_value = None # Or PriceData(..., price=None)

    current_time = time.time()
    fallback_data = {
        "price": "1885.00",
        "source": "FallbackSource",
        "timestamp": current_time - (FALLBACK_PRICE_AGE_SECONDS / 2)
    }
    mock_redis_client_fixture.get.side_effect = [None, json.dumps(fallback_data)]

    with patch(MOCK_REDIS_CLIENT_PATH, return_value=mock_redis_client_fixture), \
         patch(MOCK_PRICE_FEED_CLIENT_PATH, return_value=mock_pfc_instance_fixture), \
         patch(MOCK_UPDATE_SOURCE_STATUS_PATH, AsyncMock()) as mock_update_status:

        result = await get_gold_price()
        assert result == Decimal("1885.00")
        mock_update_status.assert_called_once_with("PriceFeedClient", False, None)


if __name__ == "__main__":
    pytest.main()
