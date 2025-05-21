"""
Circuit breaker utility for handling external API calls.

This module provides a circuit breaker implementation that can be used
to prevent cascading failures when external services are experiencing issues.
"""

import asyncio
import logging
import time
from enum import Enum
from functools import wraps
from typing import Any, Callable, Dict, Optional, Type, TypeVar, cast

# Configure logger
logger = logging.getLogger(__name__)

# Type variables for better typing support
T = TypeVar('T')
F = TypeVar('F', bound=Callable[..., Any])


class CircuitState(Enum):
    """Possible states of a circuit breaker."""
    CLOSED = "CLOSED"  # Normal operation, calls pass through
    OPEN = "OPEN"      # Circuit is open, calls fail fast
    HALF_OPEN = "HALF_OPEN"  # Testing if the service is back


class CircuitBreaker:
    """
    Implements the Circuit Breaker pattern.
    
    The circuit breaker wraps a function call and monitors for failures. 
    If the failure count exceeds a threshold, the circuit breaker
    trips and all further calls to the circuit breaker return with an error or fallback
    until a timeout period elapses.
    
    After the timeout period, the next call is allowed through to test if the service
    is back. If this call succeeds, the circuit is reset to closed state.
    """

    def __init__(
        self,
        name: str,
        failure_threshold: int = 5,
        recovery_timeout: float = 60.0,
        exception_types: Optional[tuple[Type[Exception], ...]] = None,
        fallback_function: Optional[Callable[..., Any]] = None
    ):
        """
        Initialize the circuit breaker.
        
        Args:
            name: Identifier for this circuit breaker
            failure_threshold: Number of failures before opening the circuit
            recovery_timeout: Seconds to wait before trying again after circuit opens
            exception_types: Tuple of exception types that should count as failures
            fallback_function: Function to call when circuit is open
        """
        self.name = name
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.exception_types = exception_types or (Exception,)
        self.fallback_function = fallback_function
        
        # State tracking
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.last_failure_time = 0.0
        self.last_success_time = time.time()
        
        # Metrics (could be exported to Prometheus)
        self.metrics = {
            "success_count": 0,
            "failure_count": 0,
            "rejected_count": 0,
            "fallback_count": 0,
            "open_circuits": 0,
        }
        
        logger.info(f"Circuit breaker '{name}' initialized with threshold={failure_threshold}, timeout={recovery_timeout}s")

    def __call__(self, func: F) -> F:
        """
        Decorator that wraps a function with circuit breaker logic.
        
        Args:
            func: The function to wrap
            
        Returns:
            Wrapped function
        """
        @wraps(func)
        async def wrapper(*args: Any, **kwargs: Any) -> Any:
            return await self._call(func, *args, **kwargs)

        return cast(F, wrapper)

    async def _call(self, func: Callable[..., Any], *args: Any, **kwargs: Any) -> Any:
        """
        Execute the wrapped function according to the current circuit state.
        
        Args:
            func: The function to call
            *args: Positional arguments to pass to the function
            **kwargs: Keyword arguments to pass to the function
            
        Returns:
            The return value of the wrapped function
            
        Raises:
            Exception: If circuit is open and no fallback is provided
        """
        # Check if circuit is open
        if self.state == CircuitState.OPEN:
            if self._should_attempt_reset():
                # Try to reset by allowing a single call through
                logger.info(f"Circuit '{self.name}' is attempting reset (half-open state)")
                self.state = CircuitState.HALF_OPEN
            else:
                # Circuit is open, reject the call
                self.metrics["rejected_count"] += 1
                logger.warning(
                    f"Circuit '{self.name}' is OPEN. "
                    f"Rejecting call to {func.__name__}. "
                    f"Will try again in {self._get_remaining_timeout():.1f}s"
                )
                
                # Either use fallback or raise exception
                if self.fallback_function:
                    self.metrics["fallback_count"] += 1
                    return await self.fallback_function(*args, **kwargs)
                    
                raise CircuitBreakerOpenError(
                    f"Circuit '{self.name}' is OPEN. "
                    f"Call rejected for {self._get_remaining_timeout():.1f} more seconds"
                )
        
        # Execute the function
        try:
            result = await func(*args, **kwargs)
            
            # Success, reset failure count if in HALF_OPEN state
            if self.state == CircuitState.HALF_OPEN:
                logger.info(f"Circuit '{self.name}' reset successful, closing circuit")
                self._reset()
            else:
                # Regular success in CLOSED state
                self.failure_count = 0
                self.last_success_time = time.time()
                
            self.metrics["success_count"] += 1
            return result
            
        except self.exception_types as e:
            # Handle failure
            self.failure_count += 1
            self.last_failure_time = time.time()
            self.metrics["failure_count"] += 1
            
            logger.warning(
                f"Call to {func.__name__} failed with {type(e).__name__}: {str(e)}. "
                f"Failure count: {self.failure_count}/{self.failure_threshold}"
            )
            
            # Check if we need to open the circuit
            if self.state == CircuitState.CLOSED and self.failure_count >= self.failure_threshold:
                self._trip()
                
            # If we fail during a reset attempt, immediately re-open circuit
            if self.state == CircuitState.HALF_OPEN:
                logger.info(f"Reset attempt for circuit '{self.name}' failed, reopening circuit")
                self._trip()
                
            # Either use fallback or re-raise the exception
            if self.fallback_function:
                self.metrics["fallback_count"] += 1
                return await self.fallback_function(*args, **kwargs)
                
            raise

    def _trip(self) -> None:
        """Open the circuit due to failures exceeding threshold."""
        logger.warning(f"Circuit '{self.name}' OPENED after {self.failure_count} failures")
        self.state = CircuitState.OPEN
        self.metrics["open_circuits"] += 1

    def _reset(self) -> None:
        """Reset the circuit breaker to closed state."""
        logger.info(f"Circuit '{self.name}' CLOSED after successful reset")
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.last_success_time = time.time()
        self.metrics["open_circuits"] -= 1

    def _should_attempt_reset(self) -> bool:
        """Determine if we should attempt to reset the circuit."""
        return time.time() - self.last_failure_time >= self.recovery_timeout

    def _get_remaining_timeout(self) -> float:
        """Get the time remaining until next reset attempt."""
        elapsed = time.time() - self.last_failure_time
        return max(0.0, self.recovery_timeout - elapsed)
    
    def get_metrics(self) -> Dict[str, int]:
        """Return current metrics for this circuit breaker."""
        return self.metrics.copy()

    def get_state(self) -> Dict[str, Any]:
        """Return the current state of this circuit breaker."""
        return {
            "name": self.name,
            "state": self.state.value,
            "failure_count": self.failure_count,
            "last_failure_time": self.last_failure_time,
            "last_success_time": self.last_success_time,
            "metrics": self.get_metrics(),
        }


class CircuitBreakerOpenError(Exception):
    """Exception raised when a circuit is open."""
    pass 