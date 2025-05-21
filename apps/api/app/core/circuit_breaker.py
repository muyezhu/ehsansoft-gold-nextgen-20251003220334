"""
Circuit Breaker Pattern Implementation

This module implements the Circuit Breaker pattern for handling failures
when calling external services and APIs. It helps prevent cascading failures
by "breaking the circuit" after a threshold of failures is reached.
"""

import time
import logging
from enum import Enum
from typing import Optional

# Configure logger
logger = logging.getLogger(__name__)


class CircuitStatus(str, Enum):
    """Status of a circuit breaker."""
    CLOSED = "closed"  # Normal operation, requests flow through
    OPEN = "open"      # Circuit is broken, requests are prevented
    HALF_OPEN = "half_open"  # Testing if service is recovered


class CircuitBreaker:
    """
    Circuit Breaker implementation to handle external service failures.
    
    When a service fails repeatedly, the circuit breaker "opens" and
    prevents further requests for a period of time, allowing the service
    to recover without being flooded with requests.
    """
    
    def __init__(
        self,
        name: str,
        failure_threshold: int = 5,
        recovery_timeout: float = 60.0,
        half_open_timeout: float = 30.0
    ):
        """
        Initialize a circuit breaker.
        
        Args:
            name: Name of the circuit (for logging)
            failure_threshold: Number of failures before opening circuit
            recovery_timeout: Time to wait before trying again (seconds)
            half_open_timeout: Time to wait in half-open state (seconds)
        """
        self.name = name
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.half_open_timeout = half_open_timeout
        
        # Initialize state
        self.status = CircuitStatus.CLOSED
        self.failure_count = 0
        self.last_failure_time: Optional[float] = None
        self.opened_at: Optional[float] = None
        
        logger.info(f"Circuit {name} initialized with threshold {failure_threshold}")
    
    @property
    def status(self) -> CircuitStatus:
        """
        Get the current circuit status, updated based on timeouts.
        
        This property checks if enough time has passed to change
        from OPEN to HALF_OPEN state automatically.
        
        Returns:
            Current circuit status
        """
        # Check if circuit should transition from OPEN to HALF_OPEN
        if self._status == CircuitStatus.OPEN and self.opened_at is not None:
            time_since_open = time.time() - self.opened_at
            if time_since_open >= self.recovery_timeout:
                self._status = CircuitStatus.HALF_OPEN
                logger.info(f"Circuit {self.name} transitioned from OPEN to HALF_OPEN after {time_since_open:.1f}s")
        
        return self._status
    
    @status.setter
    def status(self, value: CircuitStatus) -> None:
        """Set the circuit status."""
        self._status = value
        
        # Record time when circuit opens
        if value == CircuitStatus.OPEN:
            self.opened_at = time.time()
    
    def success(self) -> None:
        """
        Record a successful operation.
        
        This resets the failure count and closes the circuit if in HALF_OPEN state.
        """
        if self.status == CircuitStatus.HALF_OPEN:
            logger.info(f"Circuit {self.name} closing after successful half-open request")
            self.status = CircuitStatus.CLOSED
        
        self.failure_count = 0
    
    def failure(self) -> None:
        """
        Record a failed operation.
        
        This increments the failure count and may open the circuit if
        the threshold is reached.
        """
        now = time.time()
        self.last_failure_time = now
        
        if self.status == CircuitStatus.CLOSED:
            self.failure_count += 1
            
            if self.failure_count >= self.failure_threshold:
                logger.warning(
                    f"Circuit {self.name} opening after {self.failure_count} "
                    f"failures (threshold: {self.failure_threshold})"
                )
                self.status = CircuitStatus.OPEN
        
        elif self.status == CircuitStatus.HALF_OPEN:
            logger.warning(f"Circuit {self.name} reopening after failed half-open request")
            self.status = CircuitStatus.OPEN
    
    def reset(self) -> None:
        """
        Reset the circuit breaker to closed state.
        
        This can be called manually to force the circuit closed.
        """
        logger.info(f"Circuit {self.name} manually reset to CLOSED")
        self.status = CircuitStatus.CLOSED
        self.failure_count = 0
        self.last_failure_time = None
        self.opened_at = None 