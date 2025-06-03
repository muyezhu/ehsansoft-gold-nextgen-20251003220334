import pytest
import asyncio
from typing import AsyncGenerator, Dict, Any
from fastapi import FastAPI
from httpx import AsyncClient
from unittest import mock
from decimal import Decimal
import time
from datetime import datetime, timedelta, timezone

# Assuming models and schemas are accessible via these paths after path adjustments
# or if the test runner handles PYTHONPATH correctly.
from app.models.price_tick import CurrentGoldPrice, GoldPriceTick
from app.services.prices import CurrentPrice as CurrentPriceSchema, PriceHistory as PriceHistorySchema, PricePoint as PricePointSchema
from app.db.session import SessionLocal # For direct DB manipulation in tests if needed
from app.core.redis import get_redis_client # To mock it

# Marks all tests in this file as asyncio tests
pytestmark = pytest.mark.asyncio

# Helper to create CurrentGoldPrice directly for setup
def _create_current_gold_price_in_db(db_session, data: Dict[str, Any]):
    # This is a synchronous session from SessionLocal()
    # The main app might use async sessions, ensure this is compatible or use an async equivalent
    # For SQLite in-memory, synchronous can be fine for setup.
    instance = CurrentGoldPrice(**data)
    db_session.add(instance)
    db_session.commit()
    db_session.refresh(instance)
    return instance

# Helper to create GoldPriceTick directly for setup
def _create_gold_price_tick_in_db(db_session, data: Dict[str, Any]):
    instance = GoldPriceTick(**data)
    db_session.add(instance)
    db_session.commit()
    db_session.refresh(instance)
    return instance

# Test for get_current_price endpoint
async def test_get_current_price_success(client: AsyncClient, initialize_db: None): # initialize_db is autouse
    # Setup: Pre-populate CurrentGoldPrice with a known record
    # The initialize_db fixture should provide a clean DB.
    # We need a way to add data. If Tortoise ORM is used by initializer,
    # we might need Tortoise-specific ways to add data or use SQLAlchemy if tables are shared.
    # For now, let's try with a direct SQLAlchemy session from SessionLocal

    # The conftest.py sets up an in-memory SQLite DB.
    # We need to ensure our SQLModel tables (CurrentGoldPrice, GoldPriceTick) are created.
    # This might require SQLModel.metadata.create_all(engine) if not handled by Tortoise initializer.
    # Let's assume for a moment tables are created.

    db_session = SessionLocal()
    try:
        current_time_dt = datetime.now(timezone.utc)
        current_time_ts = current_time_dt.timestamp()

        test_data = {
            "buy_price": Decimal("70.50"),
            "sell_price": Decimal("69.50"),
            "last_updated": current_time_dt, # Store datetime object
            "daily_change": Decimal("1.25"),
            "daily_high": Decimal("71.00"),
            "daily_low": Decimal("69.00"),
            "source": "test_source"
        }
        _create_current_gold_price_in_db(db_session, test_data.copy()) # Use .copy() if dict is reused
    finally:
        db_session.close()

    # Mock Redis before the API call
    mock_redis = mock.AsyncMock()
    mock_redis.get.return_value = None # Simulate cache miss
    mock_redis.set = mock.AsyncMock() # To check if it's called

    with mock.patch('app.core.redis.get_redis_client', return_value=mock_redis):
        response = await client.get("/prices/current")

    assert response.status_code == 200
    response_data = response.json()

    assert response_data["buy_price"] == float(test_data["buy_price"])
    assert response_data["sell_price"] == float(test_data["sell_price"])
    assert response_data["last_updated"] == pytest.approx(current_time_ts) # Compare timestamp
    assert response_data["daily_change"] == float(test_data["daily_change"])
    assert response_data["daily_high"] == float(test_data["daily_high"])
    assert response_data["daily_low"] == float(test_data["daily_low"])
    assert response_data["source"] == test_data["source"]

    # Assert that Redis set was called after cache miss
    mock_redis.set.assert_called_once()


async def test_get_current_price_empty_db(client: AsyncClient, initialize_db: None):
    # Ensure CurrentGoldPrice table is empty (handled by initialize_db per test)
    mock_redis = mock.AsyncMock()
    mock_redis.get.return_value = None # Simulate cache miss

    with mock.patch('app.core.redis.get_redis_client', return_value=mock_redis):
        response = await client.get("/prices/current")

    assert response.status_code == 503
    assert "Gold price data is not yet available in the database" in response.json()["detail"]


async def test_get_current_price_caching(client: AsyncClient, initialize_db: None):
    db_session = SessionLocal()
    try:
        current_time_dt = datetime.now(timezone.utc)
        initial_data = {
            "buy_price": Decimal("70.00"), "sell_price": Decimal("69.00"),
            "last_updated": current_time_dt, "daily_change": Decimal("1.00"),
            "daily_high": Decimal("70.50"), "daily_low": Decimal("68.50"), "source": "initial_cache"
        }
        _create_current_gold_price_in_db(db_session, initial_data.copy())
    finally:
        db_session.close()

    mock_redis_storage = {}

    async def mock_redis_get(key):
        return mock_redis_storage.get(key)

    async def mock_redis_set(key, value, ex=None):
        mock_redis_storage[key] = value
        return True

    mock_redis_client = mock.AsyncMock()
    mock_redis_client.get = mock_redis_get
    mock_redis_client.set = mock_redis_set

    with mock.patch('app.core.redis.get_redis_client', return_value=mock_redis_client):
        # First call: Cache miss, data fetched from DB and cached
        response1 = await client.get("/prices/current")
        assert response1.status_code == 200
        assert response1.json()["source"] == "initial_cache"
        assert "prices:current" in mock_redis_storage # Check if cache key exists

        # Modify data in DB (or simulate this)
        db_session_modify = SessionLocal()
        try:
            # This direct DB modification won't affect the cache until TTL expires or cache is busted
            # For test, we just need to ensure the DB state is different for a hypothetical direct DB call
            record_to_update = db_session_modify.query(CurrentGoldPrice).first()
            if record_to_update:
                record_to_update.source = "updated_in_db_after_cache"
                db_session_modify.commit()
        finally:
            db_session_modify.close()

        # Second call: Should hit the cache
        response2 = await client.get("/prices/current")
        assert response2.status_code == 200
        assert response2.json()["source"] == "initial_cache" # Still serving original cached data


# Tests for get_price_history endpoint
async def test_get_price_history_success(client: AsyncClient, initialize_db: None):
    db_session = SessionLocal()
    try:
        # Timestamps as floats for GoldPriceTick
        ts1 = (datetime.now(timezone.utc) - timedelta(hours=2)).timestamp()
        ts2 = (datetime.now(timezone.utc) - timedelta(hours=1)).timestamp()
        ts3 = datetime.now(timezone.utc).timestamp() # This one might be outside default query range in some tests

        _create_gold_price_tick_in_db(db_session, {"timestamp": ts1, "price": Decimal("65.00"), "volume": Decimal("1000")})
        _create_gold_price_tick_in_db(db_session, {"timestamp": ts2, "price": Decimal("65.50"), "volume": Decimal("1500")})
        _create_gold_price_tick_in_db(db_session, {"timestamp": ts3, "price": Decimal("66.00"), "volume": Decimal("1200")})
    finally:
        db_session.close()

    mock_redis = mock.AsyncMock()
    mock_redis.get.return_value = None # Cache miss
    mock_redis.set = mock.AsyncMock()

    start_query_time = (datetime.now(timezone.utc) - timedelta(days=1)).timestamp()
    end_query_time = (datetime.now(timezone.utc) + timedelta(days=1)).timestamp()

    with mock.patch('app.core.redis.get_redis_client', return_value=mock_redis):
        response = await client.get(f"/prices/history?start_time={start_query_time}&end_time={end_query_time}&interval=1h")

    assert response.status_code == 200
    data = response.json()
    assert len(data["data"]) == 3
    assert data["data"][0]["timestamp"] == pytest.approx(ts1)
    assert data["data"][0]["price"] == 65.00
    assert data["data"][1]["timestamp"] == pytest.approx(ts2)
    assert data["data"][1]["price"] == 65.50
    assert data["data"][2]["timestamp"] == pytest.approx(ts3)
    assert data["data"][2]["price"] == 66.00
    mock_redis.set.assert_called_once() # Check if data was cached


async def test_get_price_history_empty_for_range(client: AsyncClient, initialize_db: None):
    db_session = SessionLocal()
    try:
        # Data outside the query range
        ts_far_past = (datetime.now(timezone.utc) - timedelta(days=5)).timestamp()
        _create_gold_price_tick_in_db(db_session, {"timestamp": ts_far_past, "price": Decimal("60.00"), "volume": Decimal("500")})
    finally:
        db_session.close()

    mock_redis = mock.AsyncMock()
    mock_redis.get.return_value = None # Cache miss

    # Query for a range where no data exists
    start_query_time = (datetime.now(timezone.utc) - timedelta(days=1)).timestamp()
    end_query_time = datetime.now(timezone.utc).timestamp()

    with mock.patch('app.core.redis.get_redis_client', return_value=mock_redis):
        response = await client.get(f"/prices/history?start_time={start_query_time}&end_time={end_query_time}&interval=1h")

    assert response.status_code == 200
    data = response.json()
    assert len(data["data"]) == 0


async def test_get_price_history_no_data_at_all(client: AsyncClient, initialize_db: None):
    # initialize_db ensures tables are empty
    mock_redis = mock.AsyncMock()
    mock_redis.get.return_value = None # Cache miss

    start_query_time = (datetime.now(timezone.utc) - timedelta(days=1)).timestamp()
    end_query_time = datetime.now(timezone.utc).timestamp()

    with mock.patch('app.core.redis.get_redis_client', return_value=mock_redis):
        response = await client.get(f"/prices/history?start_time={start_query_time}&end_time={end_query_time}&interval=1h")

    assert response.status_code == 200
    data = response.json()
    assert len(data["data"]) == 0


async def test_get_price_history_caching(client: AsyncClient, initialize_db: None):
    db_session = SessionLocal()
    try:
        ts1 = (datetime.now(timezone.utc) - timedelta(hours=2)).timestamp()
        _create_gold_price_tick_in_db(db_session, {"timestamp": ts1, "price": Decimal("65.00"), "volume": Decimal("1000")})
    finally:
        db_session.close()

    mock_redis_storage = {}
    async def mock_redis_get(key): return mock_redis_storage.get(key)
    async def mock_redis_set(key, value, ex=None): mock_redis_storage[key] = value; return True

    mock_redis_client = mock.AsyncMock()
    mock_redis_client.get = mock_redis_get
    mock_redis_client.set = mock_redis_set

    start_query_time = (datetime.now(timezone.utc) - timedelta(days=1)).timestamp()
    end_query_time = (datetime.now(timezone.utc) + timedelta(days=1)).timestamp()
    cache_key_construct = f"prices:history:1h:{int(start_query_time)}:{int(end_query_time)}" # Approximate key construction for check

    with mock.patch('app.core.redis.get_redis_client', return_value=mock_redis_client):
        response1 = await client.get(f"/prices/history?start_time={start_query_time}&end_time={end_query_time}&interval=1h")
        assert response1.status_code == 200
        assert len(response1.json()["data"]) == 1
        assert response1.json()["data"][0]["price"] == 65.00
        assert cache_key_construct in mock_redis_storage

        # Add new data to DB. This should not be reflected in the next call due to caching.
        db_session_modify = SessionLocal()
        try:
            ts_new = (datetime.now(timezone.utc) - timedelta(minutes=30)).timestamp()
            _create_gold_price_tick_in_db(db_session_modify, {"timestamp": ts_new, "price": Decimal("99.00"), "volume": Decimal("2000")})
        finally:
            db_session_modify.close()

        response2 = await client.get(f"/prices/history?start_time={start_query_time}&end_time={end_query_time}&interval=1h")
        assert response2.status_code == 200
        assert len(response2.json()["data"]) == 1 # Still serving original cached data
        assert response2.json()["data"][0]["price"] == 65.00

# TODO: Add a test to ensure SQLModel tables are actually created.
# This can be done by trying to create an engine and calling metadata.create_all
# or by simply seeing if the above tests pass (as they'll fail on table not found).
# If they fail, a fixture like this might be needed in conftest.py or this file:
#
# import pytest
# from sqlmodel import SQLModel
# from sqlalchemy import create_engine
# from app.db.session import DATABASE_URL # Assuming this is the test DB URL from settings
#
# @pytest.fixture(scope="session", autouse=True)
# def create_sqlmodel_tables(event_loop): # event_loop might be needed if engine is async for SQLModel
#     # Use the test database URL from settings, which conftest updates to sqlite://:memory:
#     engine = create_engine(settings.DATABASE_URL) # settings should be updated by conftest
#     SQLModel.metadata.create_all(engine)
#     yield
#     # SQLModel.metadata.drop_all(engine) # Not strictly necessary for in-memory
#
# This fixture would need to be active. If Tortoise's initializer doesn't cover SQLModel tables,
# such a fixture would be essential. For now, tests are written assuming tables are created.
