"""
Integration tests for circuit breaker implementation with pricing API.
"""

import asyncio
import json
import pytest
from unittest.mock import patch, AsyncMock

from httpx import AsyncClient
from fastapi import status

from app.main import app
from app.utils.circuit_breaker import CircuitState
from app.utils.circuit_registry import circuit_registry
from app.utils.pricing import (
    primary_source_cb, secondary_source_cb, tertiary_source_cb,
    fetch_price_from_source
)


@pytest.mark.asyncio
async def test_circuit_breaker_activation():
    """Test that circuit breaker activates after failures."""
    # Reset circuit breaker state
    primary_source_cb._reset()
    
    # Create a mock for fetch_price function that always fails
    failure_mock = AsyncMock(side_effect=Exception("Connection failure"))
    
    # Patch the _fetch_price function to simulate failures
    with patch("app.utils.pricing._fetch_price", failure_mock):
        # Call the function several times to trigger circuit breaker
        for i in range(primary_source_cb.failure_threshold + 1):
            success, data = await fetch_price_from_source("primary", "http://example.com/api")
            assert not success
            assert data is None
    
    # Verify circuit breaker state
    assert primary_source_cb.state == CircuitState.OPEN
    assert primary_source_cb.failure_count >= primary_source_cb.failure_threshold
    
    # Check that the correct number of calls were made
    assert failure_mock.call_count == primary_source_cb.failure_threshold
    
    # Further calls should be rejected by the circuit breaker
    failure_mock.reset_mock()
    success, data = await fetch_price_from_source("primary", "http://example.com/api")
    assert not success
    assert data is None
    
    # The function should not be called
    assert failure_mock.call_count == 0


@pytest.mark.asyncio
async def test_fallback_to_secondary_source():
    """Test fallback to secondary source when primary circuit is open."""
    # Set up circuit states
    primary_source_cb._trip()  # Force primary circuit to open
    secondary_source_cb._reset()  # Ensure secondary circuit is closed
    
    # Mock responses for different sources
    async def mock_fetch_price(source_name, url, headers=None):
        if source_name == "primary":
            return False, None
        elif source_name == "secondary":
            return True, {"gold": {"price_usd": 2000.0}}
        return False, None
    
    # Test the get_gold_price function with mocked source fetches
    with patch("app.utils.pricing._fetch_price", mock_fetch_price):
        # Call the current price endpoint
        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.get("/api/v1/prices/current")
            
            # Verify response
            assert response.status_code == status.HTTP_200_OK
            data = response.json()
            assert "buy_price" in data
            assert "sell_price" in data
            
            # Verify source is secondary
            assert data.get("source") == "secondary"


@pytest.mark.asyncio
async def test_admin_circuit_breaker_endpoints():
    """Test admin endpoints for circuit breaker monitoring."""
    # Reset all circuits to a known state
    primary_source_cb._reset()
    secondary_source_cb._reset()
    tertiary_source_cb._reset()
    
    # Trip the primary circuit
    primary_source_cb._trip()
    
    async with AsyncClient(app=app, base_url="http://test") as client:
        # Mock the admin role for testing
        with patch("app.dependencies.admin.require_admin_role", return_value=None):
            # Get all circuits
            response = await client.get("/api/v1/admin/circuits")
            assert response.status_code == status.HTTP_200_OK
            data = response.json()
            assert isinstance(data, list)
            assert len(data) >= 3  # Should have at least our 3 price circuits
            
            # Find the primary circuit
            primary_circuit = next(c for c in data if c["name"] == "price_source_primary")
            assert primary_circuit["state"] == "OPEN"
            
            # Get open circuits
            response = await client.get("/api/v1/admin/circuits/open")
            assert response.status_code == status.HTTP_200_OK
            data = response.json()
            open_circuit_names = [c["name"] for c in data]
            assert "price_source_primary" in open_circuit_names
            
            # Reset a circuit
            response = await client.post("/api/v1/admin/circuits/price_source_primary/reset")
            assert response.status_code == status.HTTP_200_OK
            data = response.json()
            assert data["name"] == "price_source_primary"
            assert data["state"] == "CLOSED"
            
            # Verify it was actually reset
            assert primary_source_cb.state == CircuitState.CLOSED 