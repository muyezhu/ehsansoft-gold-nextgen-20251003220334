import pytest
from decimal import Decimal
from unittest.mock import AsyncMock, patch, MagicMock
from datetime import datetime

from app.ext_services.price_feed import PriceFeedClient, PriceData
from app.ext_services.base_client import ServiceResponse
from app.core.failure_handling import RetryStrategy # Added for retry_strategy matching

# Placeholder for settings if your PriceFeedClient depends on it for base URL
class MockSettings:
    PRIMARY_PRICE_API_URL = "https://api.example.com/v1/"
    SECONDARY_PRICE_API_URL = None # Not used in these specific tests
    TERTIARY_PRICE_API_URL = None # Not used in these specific tests
    # Add other settings if PriceFeedClient __init__ reads them for fallback providers
    SECONDARY_PRICE_API_KEY = None
    TERTIARY_PRICE_API_KEY = None


@pytest.fixture
def mock_settings_fixture(): # Renamed to avoid conflict with pytest 'settings'
    with patch('app.ext_services.price_feed.settings', MockSettings) as mock_settings_obj:
        yield mock_settings_obj

@pytest.fixture
def price_feed_client(mock_settings_fixture): # Uses renamed fixture
    # Ensure any base_url logic in __init__ is covered if it reads from settings
    client = PriceFeedClient()
    # Clear fallback providers for most tests, can be overridden in specific tests
    client.fallback_providers = []
    return client

@pytest.mark.asyncio
async def test_get_gold_price_history_success(price_feed_client):
    mock_response_data = {
        "symbol": "XAUUSD",
        "history": [
            {"date": "2023-03-01", "price": "1820.30"},
            {"date": "2023-03-02", "price": "1825.10"}
        ]
    }
    mock_service_response = ServiceResponse(success=True, data=mock_response_data, status_code=200)

    # Mock the 'get' method of the BaseServiceClient (which PriceFeedClient inherits)
    price_feed_client.get = AsyncMock(return_value=mock_service_response)

    start_date = "2023-03-01"
    end_date = "2023-03-02"
    interval = "daily"

    result = await price_feed_client.get_gold_price_history(start_date, end_date, interval)

    price_feed_client.get.assert_called_once_with(
        path="history/gold",
        params={"start_date": start_date, "end_date": end_date, "interval": interval},
        circuit_name="price_feed_gold_history", # Match actual circuit name
        retry_strategy=RetryStrategy.EXPONENTIAL_JITTER # Match actual retry_strategy
    )

    expected_dt_1 = datetime.strptime("2023-03-01", "%Y-%m-%d")
    expected_ts_1 = expected_dt_1.timestamp()
    expected_dt_2 = datetime.strptime("2023-03-02", "%Y-%m-%d")
    expected_ts_2 = expected_dt_2.timestamp()

    assert result == [
        {"timestamp": expected_ts_1, "price": Decimal("1820.30")},
        {"timestamp": expected_ts_2, "price": Decimal("1825.10")}
    ]

@pytest.mark.asyncio
async def test_get_gold_price_history_api_failure(price_feed_client):
    mock_service_response = ServiceResponse(success=False, error="API Error", status_code=500, data=None) # Added data=None
    price_feed_client.get = AsyncMock(return_value=mock_service_response)

    with pytest.raises(Exception, match=f"Failed to get gold price history from {price_feed_client.base_url}"): # Match specific error
        await price_feed_client.get_gold_price_history("2023-03-01", "2023-03-02", "daily")

@pytest.mark.asyncio
async def test_parse_gold_price_history_malformed_item(price_feed_client):
    malformed_api_data = {
        "symbol": "XAUUSD",
        "history": [
            {"date": "2023-03-01", "price": "1820.30"},
            {"date": "2023-03-02"},
            {"price": "1830.00"},
            {"date": "invalid-date", "price": "1835.00"},
            {"date": "2023-03-05", "price": "not-a-decimal"}
        ]
    }
    # Mock logger to check warnings if needed, for now just checking output
    # with patch('app.ext_services.price_feed.logger') as mock_logger:
    parsed_result = price_feed_client._parse_gold_price_history(malformed_api_data)

    expected_dt_1 = datetime.strptime("2023-03-01", "%Y-%m-%d")
    expected_ts_1 = expected_dt_1.timestamp()

    assert len(parsed_result) == 1
    assert parsed_result[0] == {"timestamp": expected_ts_1, "price": Decimal("1820.30")}
    # mock_logger.warning.call_count == 4 # Check if warnings were logged for each bad item

@pytest.mark.asyncio
async def test_parse_gold_price_history_empty_or_invalid_data(price_feed_client):
    with pytest.raises(ValueError, match="Invalid historical data format: 'history' field is missing or not a list."):
        price_feed_client._parse_gold_price_history({})

    with pytest.raises(ValueError, match="Invalid historical data format: 'history' field is missing or not a list."):
        price_feed_client._parse_gold_price_history({"history": "not a list"})

    assert price_feed_client._parse_gold_price_history({"history": []}) == []

@pytest.mark.asyncio
async def test_get_gold_price_success(price_feed_client):
    mock_response_data = {
        "symbol": "XAUUSD", # This field is in the example response but not used by _parse_gold_price
        "price": 1850.50,
        "timestamp": 1678886400.0
    }
    mock_service_response = ServiceResponse(success=True, data=mock_response_data, status_code=200)
    price_feed_client.get = AsyncMock(return_value=mock_service_response)

    result = await price_feed_client.get_gold_price()

    price_feed_client.get.assert_called_once_with(
        path="price/XAU",
        circuit_name="price_feed_gold",
        retry_strategy=RetryStrategy.EXPONENTIAL_JITTER
    )
    assert isinstance(result, PriceData)
    assert result.symbol == "XAU"
    assert result.price == Decimal("1850.50")
    assert result.timestamp == 1678886400.0
    assert result.bid == Decimal("1850.25")
    assert result.ask == Decimal("1850.75")

@pytest.mark.asyncio
async def test_get_gold_price_api_failure_no_fallback(price_feed_client):
    price_feed_client.fallback_providers = [] # Ensure this is explicitly empty for the test
    mock_service_response = ServiceResponse(success=False, error="API Error", status_code=500, data=None) # Added data=None
    price_feed_client.get = AsyncMock(return_value=mock_service_response)

    with pytest.raises(Exception, match="Failed to get gold price from all providers"):
        await price_feed_client.get_gold_price()

@pytest.mark.asyncio
async def test_get_gold_price_primary_fails_uses_fallback_success(mock_settings_fixture):
    # Configure a fallback provider
    mock_settings_fixture.SECONDARY_PRICE_API_URL = "http://fallback.example.com"
    mock_settings_fixture.SECONDARY_PRICE_API_KEY = "fallback_key"

    client_with_fallback = PriceFeedClient() # Re-initialize to pick up new settings for fallback

    # Mock primary failure
    primary_failure_response = ServiceResponse(success=False, error="Primary API Error", status_code=500, data=None)

    # Mock fallback success
    fallback_response_data = {"price": 1800.00, "timestamp": 1678880000.0}
    fallback_success_response = ServiceResponse(success=True, data=fallback_response_data, status_code=200)

    # This is a bit complex because get is a method on the instance.
    # We need to mock PriceFeedClient.get to behave differently for primary and fallback.
    # The PriceFeedClient creates a *new* temporary client for fallbacks.
    # So, we patch 'app.ext_services.price_feed.PriceFeedClient' when it's instantiated for the fallback.

    mock_primary_get = AsyncMock(return_value=primary_failure_response)

    # Patch the main client's 'get' for the primary call
    client_with_fallback.get = mock_primary_get

    # To mock the fallback client's 'get', we need to patch PriceFeedClient constructor
    # or its 'get' method when called by the fallback logic.
    # For simplicity, let's assume the fallback also uses 'get' and patch it globally for the fallback call.
    # A more robust way would be to patch PriceFeedClient.__init__ to return a mock for fallbacks.

    mock_fallback_instance = AsyncMock(spec=PriceFeedClient)
    mock_fallback_instance.get = AsyncMock(return_value=fallback_success_response)
    # _parse_gold_price is a method of the instance, so it needs to be on the mock instance
    mock_fallback_instance._parse_gold_price = MagicMock(return_value=PriceData(
        symbol="XAU", price=Decimal("1800.00"), bid=Decimal("1799.75"), ask=Decimal("1800.25"), timestamp=1678880000.0
    ))

    with patch('app.ext_services.price_feed.PriceFeedClient') as MockFallbackPFC:
        # Configure the mock constructor to return our mock_fallback_instance
        # This will be used when the fallback client is created internally
        MockFallbackPFC.return_value = mock_fallback_instance

        result = await client_with_fallback.get_gold_price()

    assert mock_primary_get.called # Primary was called

    # Check that the constructor for PriceFeedClient was called for the fallback
    MockFallbackPFC.assert_called_with(
        service_name='price_feed_secondary', # Name given to fallback client
        base_url=mock_settings_fixture.SECONDARY_PRICE_API_URL,
        timeout=client_with_fallback.timeout # ensure timeout is passed
    )
    # Check that 'get' was called on the fallback *instance*
    mock_fallback_instance.get.assert_called_once_with(path='price/XAU', circuit_name='price_feed_secondary_gold')

    assert isinstance(result, PriceData)
    assert result.price == Decimal("1800.00")
    assert result.timestamp == 1678880000.0
    # Check if logger indicated fallback usage (optional)
    # mock_logger.info.assert_any_call("Using fallback provider secondary for gold price")

# Consider adding a test for _parse_gold_price directly if its logic becomes more complex
# e.g. handling different API response structures for 'price' and 'timestamp' keys.
# For now, its logic is simple and covered by test_get_gold_price_success.

# Test for __init__ default base_url
def test_price_feed_client_init_default_base_url():
    with patch('app.ext_services.price_feed.settings', MockSettings) as ms:
        ms.PRIMARY_PRICE_API_URL = None # Ensure it's None to test default
        client = PriceFeedClient()
        assert client.base_url == "https://api.example.com/v1/" # Default from requirements

def test_price_feed_client_init_custom_base_url():
    custom_url = "http://custom.api.com"
    # No need to patch settings if base_url is provided directly
    client = PriceFeedClient(base_url=custom_url)
    assert client.base_url == custom_url

def test_price_feed_client_init_with_primary_url_from_settings(mock_settings_fixture):
    mock_settings_fixture.PRIMARY_PRICE_API_URL = "http://settings-api.example.com/v1/"
    client = PriceFeedClient() # __init__ should read from the patched settings
    assert client.base_url == "http://settings-api.example.com/v1/"

# Test for _parse_gold_price specifically for the bid/ask derivation logic
def test_parse_gold_price_bid_ask_derivation(price_feed_client):
    raw_data = {"price": 2000.0, "timestamp": 1670000000.0}
    price_data = price_feed_client._parse_gold_price(raw_data)
    assert price_data.price == Decimal("2000.0")
    assert price_data.bid == Decimal("1999.75") # 2000.0 - 0.25
    assert price_data.ask == Decimal("2000.25") # 2000.0 + 0.25

    raw_data_with_bid_ask = {"price": 2000.0, "timestamp": 1670000000.0, "bid": 1999.50, "ask": 2000.50}
    price_data_custom_bid_ask = price_feed_client._parse_gold_price(raw_data_with_bid_ask)
    assert price_data_custom_bid_ask.price == Decimal("2000.0")
    assert price_data_custom_bid_ask.bid == Decimal("1999.50") # Should use provided
    assert price_data_custom_bid_ask.ask == Decimal("2000.50") # Should use provided

# Test parsing failure in _parse_gold_price
def test_parse_gold_price_failure(price_feed_client):
    with pytest.raises(ValueError, match="Unexpected price data format for gold"):
        price_feed_client._parse_gold_price({}) # Missing price and timestamp
    with pytest.raises(ValueError, match="Unexpected price data format for gold"):
        price_feed_client._parse_gold_price({"price": 100}) # Missing timestamp
    with pytest.raises(ValueError, match="Unexpected price data format for gold"):
        price_feed_client._parse_gold_price({"timestamp": 1670000000.0}) # Missing price
    with pytest.raises(ValueError, match="Unexpected price data format for gold"):
        price_feed_client._parse_gold_price({"price": "not-a-number", "timestamp": 1670000000.0})

# Note: Fallback test `test_get_gold_price_primary_fails_uses_fallback_success` is complex
# due to the way PriceFeedClient instantiates temporary clients for fallbacks.
# Simpler tests for fallback logic might involve directly testing the fallback part of get_gold_price,
# or refactoring PriceFeedClient to make dependency injection of fallback clients easier for testing.
# The current approach for the fallback test is a deep mock, which can be brittle.
# However, it aims to cover the interaction as currently implemented.

# Ensure RetryStrategy is available for the test file
assert RetryStrategy.EXPONENTIAL_JITTER == 'exponential_jitter'
assert RetryStrategy.FIXED == 'fixed'

# Final check to ensure all tests are picked up by pytest if run directly
if __name__ == "__main__":
    pytest.main()
