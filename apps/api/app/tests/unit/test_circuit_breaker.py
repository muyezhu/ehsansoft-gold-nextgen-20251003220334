"""
Unit tests for the circuit breaker implementation.
"""

import asyncio
import pytest
import time
from unittest.mock import AsyncMock, MagicMock, patch

from app.utils.circuit_breaker import CircuitBreaker, CircuitBreakerOpenError, CircuitState
from app.utils.circuit_registry import CircuitRegistry


class TestCircuitBreaker:
    """Tests for CircuitBreaker class."""
    
    @pytest.fixture
    def circuit_breaker(self):
        """Create a circuit breaker fixture."""
        return CircuitBreaker(
            name="test_circuit",
            failure_threshold=3,
            recovery_timeout=0.1
        )
    
    @pytest.mark.asyncio
    async def test_successful_call(self, circuit_breaker):
        """Test successful function call."""
        # Create a test function that always succeeds
        @circuit_breaker
        async def test_func():
            return "success"
        
        # Call should succeed
        assert await test_func() == "success"
        
        # Check state
        assert circuit_breaker.state == CircuitState.CLOSED
        assert circuit_breaker.failure_count == 0
        assert circuit_breaker.metrics["success_count"] == 1
        assert circuit_breaker.metrics["failure_count"] == 0
    
    @pytest.mark.asyncio
    async def test_failure_under_threshold(self, circuit_breaker):
        """Test function failure but under threshold."""
        # Create a test function that always fails
        @circuit_breaker
        async def test_func():
            raise ValueError("test error")
        
        # Function will fail, but circuit remains closed
        for i in range(circuit_breaker.failure_threshold - 1):
            with pytest.raises(ValueError):
                await test_func()
        
        # Check state
        assert circuit_breaker.state == CircuitState.CLOSED
        assert circuit_breaker.failure_count == circuit_breaker.failure_threshold - 1
        assert circuit_breaker.metrics["success_count"] == 0
        assert circuit_breaker.metrics["failure_count"] == circuit_breaker.failure_threshold - 1
    
    @pytest.mark.asyncio
    async def test_circuit_opens_after_threshold(self, circuit_breaker):
        """Test circuit opens after threshold failures."""
        # Create a test function that always fails
        @circuit_breaker
        async def test_func():
            raise ValueError("test error")
        
        # Cause failures to hit threshold
        for i in range(circuit_breaker.failure_threshold):
            with pytest.raises(ValueError):
                await test_func()
        
        # Now circuit should be open
        assert circuit_breaker.state == CircuitState.OPEN
        assert circuit_breaker.failure_count == circuit_breaker.failure_threshold
        
        # Next call should raise CircuitBreakerOpenError
        with pytest.raises(CircuitBreakerOpenError):
            await test_func()
        
        # Check metrics
        assert circuit_breaker.metrics["rejected_count"] == 1
    
    @pytest.mark.asyncio
    async def test_half_open_after_timeout(self, circuit_breaker):
        """Test circuit goes to half-open state after timeout."""
        # Create a test function that always fails
        @circuit_breaker
        async def test_func():
            raise ValueError("test error")
        
        # Cause failures to hit threshold
        for i in range(circuit_breaker.failure_threshold):
            with pytest.raises(ValueError):
                await test_func()
        
        # Circuit is now open
        assert circuit_breaker.state == CircuitState.OPEN
        
        # Wait for recovery timeout
        await asyncio.sleep(circuit_breaker.recovery_timeout + 0.05)
        
        # Next call should go through (half-open state)
        try:
            await test_func()
        except ValueError:
            pass  # Expected to fail with original error
        
        # Circuit should have been in HALF_OPEN state temporarily
        assert circuit_breaker.state == CircuitState.OPEN  # Back to open after failing
    
    @pytest.mark.asyncio
    async def test_circuit_reset_after_success(self, circuit_breaker):
        """Test circuit resets after successful call in half-open state."""
        # Create a stateful mock that fails until we want it to succeed
        mock_func = AsyncMock()
        should_succeed = False
        
        @circuit_breaker
        async def test_func():
            nonlocal should_succeed
            if should_succeed:
                mock_func.return_value = "success"
                return "success"
            else:
                mock_func.side_effect = ValueError("test error")
                raise ValueError("test error")
        
        # Cause failures to hit threshold
        for i in range(circuit_breaker.failure_threshold):
            with pytest.raises(ValueError):
                await test_func()
        
        # Circuit is now open
        assert circuit_breaker.state == CircuitState.OPEN
        
        # Wait for recovery timeout
        await asyncio.sleep(circuit_breaker.recovery_timeout + 0.05)
        
        # Make the next call succeed
        should_succeed = True
        
        # Call should succeed and reset the circuit
        assert await test_func() == "success"
        
        # Circuit should be closed again
        assert circuit_breaker.state == CircuitState.CLOSED
        assert circuit_breaker.failure_count == 0
    
    @pytest.mark.asyncio
    async def test_fallback_function(self):
        """Test fallback function is called when circuit is open."""
        fallback_mock = AsyncMock(return_value="fallback result")
        circuit_breaker = CircuitBreaker(
            name="test_circuit",
            failure_threshold=2,
            recovery_timeout=60.0,
            fallback_function=fallback_mock
        )
        
        # Create a test function that always fails
        @circuit_breaker
        async def test_func():
            raise ValueError("test error")
        
        # Cause failures to hit threshold
        for i in range(circuit_breaker.failure_threshold):
            with pytest.raises(ValueError):
                await test_func()
        
        # Circuit is now open, next call should use fallback
        result = await test_func()
        assert result == "fallback result"
        
        # Check metrics
        assert circuit_breaker.metrics["fallback_count"] == 1


class TestCircuitRegistry:
    """Tests for CircuitRegistry."""
    
    def test_singleton_pattern(self):
        """Test registry is a singleton."""
        registry1 = CircuitRegistry()
        registry2 = CircuitRegistry()
        assert registry1 is registry2
    
    def test_register_and_get(self):
        """Test registering and retrieving circuit breakers."""
        registry = CircuitRegistry()
        # Clear any existing circuit breakers for clean test
        registry._circuit_breakers = {}
        
        cb = CircuitBreaker(name="test_circuit")
        registry.register(cb)
        
        assert registry.get_circuit_breaker("test_circuit") is cb
        assert "test_circuit" in registry.get_all_circuits()
    
    def test_get_all_states(self):
        """Test getting states of all circuit breakers."""
        registry = CircuitRegistry()
        # Clear any existing circuit breakers for clean test
        registry._circuit_breakers = {}
        
        cb1 = CircuitBreaker(name="circuit1")
        cb2 = CircuitBreaker(name="circuit2")
        registry.register(cb1)
        registry.register(cb2)
        
        states = registry.get_all_states()
        assert len(states) == 2
        assert any(s["name"] == "circuit1" for s in states)
        assert any(s["name"] == "circuit2" for s in states)
    
    def test_reset_circuit(self):
        """Test manually resetting a circuit."""
        registry = CircuitRegistry()
        # Clear any existing circuit breakers for clean test
        registry._circuit_breakers = {}
        
        # Create circuit and trip it
        cb = CircuitBreaker(name="test_circuit", failure_threshold=1)
        registry.register(cb)
        
        # Mock _trip to force open state
        cb._trip()
        assert cb.state == CircuitState.OPEN
        
        # Reset the circuit
        success = registry.reset_circuit("test_circuit")
        assert success
        assert cb.state == CircuitState.CLOSED
        
        # Try resetting non-existent circuit
        success = registry.reset_circuit("non_existent")
        assert not success 