"""
External API Failure Handling Framework

This module provides a comprehensive solution for handling external API failures
with circuit breaker, fallback mechanisms, retry strategies, and monitoring.

Key features:
1. Circuit breaker pattern to prevent cascading failures
2. Configurable retry strategies with exponential backoff
3. Fallback mechanisms for graceful degradation
4. Monitoring and health check capabilities
5. Timeout handling and request cancellation
"""

import asyncio
import enum
import functools
import inspect
import json
import logging
import random
import time
import traceback
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from enum import Enum
from typing import Any, Callable, Dict, List, Optional, Set, Tuple, Type, TypeVar, Union, cast

import httpx
from pydantic import BaseModel

# Configure logger
logger = logging.getLogger("app.external")

# Type variables for generic functions
T = TypeVar('T')
F = TypeVar('F', bound=Callable[..., Any])

# Constants
DEFAULT_TIMEOUT = 10.0  # Default timeout in seconds
DEFAULT_RETRY_ATTEMPTS = 3  # Default number of retry attempts
DEFAULT_RETRY_DELAY = 1.0  # Default initial delay between retries in seconds
DEFAULT_CIRCUIT_TIMEOUT = 60.0  # Default circuit breaker timeout in seconds
DEFAULT_FAILURE_THRESHOLD = 5  # Default number of failures to trip circuit breaker


class CircuitState(str, Enum):
    """Circuit breaker states."""
    CLOSED = "closed"  # Normal operation, requests pass through
    OPEN = "open"  # Circuit is open, requests fail fast
    HALF_OPEN = "half_open"  # Testing if service is healthy again


class RetryStrategy(str, Enum):
    """Retry strategies."""
    NONE = "none"  # No retry
    FIXED = "fixed"  # Fixed delay between retries
    EXPONENTIAL = "exponential"  # Exponential backoff
    EXPONENTIAL_JITTER = "exponential_jitter"  # Exponential backoff with jitter


class ExternalServiceType(str, Enum):
    """Types of external services."""
    PAYMENT = "payment"
    KYC = "kyc"
    SMS = "sms"
    EMAIL = "email"
    PRICE = "price"
    EXCHANGE = "exchange"
    GENERAL = "general"


class FailureType(str, Enum):
    """Types of failures."""
    TIMEOUT = "timeout"
    CONNECTION_ERROR = "connection_error"
    RATE_LIMIT = "rate_limit"
    SERVER_ERROR = "server_error"
    AUTHENTICATION_ERROR = "authentication_error"
    VALIDATION_ERROR = "validation_error"
    UNEXPECTED_RESPONSE = "unexpected_response"
    UNKNOWN = "unknown"


class ExternalAPIError(Exception):
    """Base exception for external API errors."""
    
    def __init__(
        self, 
        message: str, 
        service: str,
        failure_type: FailureType = FailureType.UNKNOWN,
        status_code: Optional[int] = None,
        response: Optional[Any] = None,
        original_error: Optional[Exception] = None
    ):
        self.message = message
        self.service = service
        self.failure_type = failure_type
        self.status_code = status_code
        self.response = response
        self.original_error = original_error
        super().__init__(message)


@dataclass
class CircuitBreaker:
    """Circuit breaker for external API calls."""
    
    name: str
    failure_threshold: int = DEFAULT_FAILURE_THRESHOLD
    recovery_timeout: float = DEFAULT_CIRCUIT_TIMEOUT
    state: CircuitState = CircuitState.CLOSED
    failure_count: int = 0
    last_failure_time: float = 0
    last_success_time: float = 0
    excluded_exceptions: Set[Type[Exception]] = field(default_factory=set)
    
    def record_success(self):
        """Record a successful call."""
        self.failure_count = 0
        self.last_success_time = time.time()
        
        if self.state == CircuitState.HALF_OPEN:
            self.state = CircuitState.CLOSED
            logger.info(f"Circuit {self.name} closed after successful test call")
    
    def record_failure(self, exception: Exception):
        """Record a failed call."""
        # If exception is in excluded list, don't count it
        if any(isinstance(exception, exc_type) for exc_type in self.excluded_exceptions):
            return
            
        self.failure_count += 1
        self.last_failure_time = time.time()
        
        if self.state == CircuitState.CLOSED and self.failure_count >= self.failure_threshold:
            self.state = CircuitState.OPEN
            logger.warning(f"Circuit {self.name} opened after {self.failure_count} failures")
    
    def allow_request(self) -> bool:
        """Check if a request should be allowed through the circuit breaker."""
        if self.state == CircuitState.CLOSED:
            return True
            
        if self.state == CircuitState.OPEN:
            # Check if recovery timeout has elapsed
            if time.time() - self.last_failure_time > self.recovery_timeout:
                self.state = CircuitState.HALF_OPEN
                logger.info(f"Circuit {self.name} half-open, testing service availability")
                return True
            return False
            
        # Half-open state: allow exactly one request for testing
        return True


# Global circuit breaker registry
_circuit_breakers: Dict[str, CircuitBreaker] = {}


def get_circuit_breaker(name: str) -> CircuitBreaker:
    """Get or create a circuit breaker by name."""
    if name not in _circuit_breakers:
        _circuit_breakers[name] = CircuitBreaker(name=name)
    return _circuit_breakers[name]


def configure_circuit_breaker(
    name: str,
    failure_threshold: int = DEFAULT_FAILURE_THRESHOLD,
    recovery_timeout: float = DEFAULT_CIRCUIT_TIMEOUT,
    excluded_exceptions: Optional[List[Type[Exception]]] = None
) -> CircuitBreaker:
    """Configure a circuit breaker."""
    if name not in _circuit_breakers:
        _circuit_breakers[name] = CircuitBreaker(name=name)
        
    cb = _circuit_breakers[name]
    cb.failure_threshold = failure_threshold
    cb.recovery_timeout = recovery_timeout
    
    if excluded_exceptions:
        cb.excluded_exceptions = set(excluded_exceptions)
        
    return cb


async def circuit_breaker(
    func: Callable[..., Any],
    name: str,
    failure_threshold: int = DEFAULT_FAILURE_THRESHOLD,
    recovery_timeout: float = DEFAULT_CIRCUIT_TIMEOUT,
    fallback: Optional[Callable[..., Any]] = None,
    excluded_exceptions: Optional[List[Type[Exception]]] = None
) -> Any:
    """
    Circuit breaker decorator for external API calls.
    
    Args:
        func: The function to wrap
        name: Name of the circuit breaker
        failure_threshold: Number of failures to trip the circuit
        recovery_timeout: Time in seconds before retrying after circuit opens
        fallback: Function to call when circuit is open
        excluded_exceptions: Exceptions that don't count as failures
        
    Returns:
        The result of the function call or fallback
    """
    # Get or create circuit breaker
    cb = get_circuit_breaker(name)
    cb.failure_threshold = failure_threshold
    cb.recovery_timeout = recovery_timeout
    
    if excluded_exceptions:
        cb.excluded_exceptions = set(excluded_exceptions)
    
    # Check if circuit allows request
    if not cb.allow_request():
        logger.warning(f"Circuit {name} is open, request rejected")
        
        if fallback:
            # Get the original function arguments
            if inspect.iscoroutinefunction(fallback):
                return await fallback()
            return fallback()
            
        raise ExternalAPIError(
            message=f"Service {name} is unavailable (circuit open)",
            service=name,
            failure_type=FailureType.CONNECTION_ERROR
        )
    
    try:
        # Call the function
        if inspect.iscoroutinefunction(func):
            result = await func()
        else:
            result = func()
            
        # Record success
        cb.record_success()
        return result
        
    except Exception as e:
        # Record failure
        cb.record_failure(e)
        
        # If in half-open state, reopen the circuit
        if cb.state == CircuitState.HALF_OPEN:
            cb.state = CircuitState.OPEN
            logger.warning(f"Circuit {name} reopened after test call failed")
        
        # Try fallback if provided
        if fallback:
            logger.info(f"Using fallback for {name} after failure: {str(e)}")
            if inspect.iscoroutinefunction(fallback):
                return await fallback()
            return fallback()
            
        # Re-raise the exception
        raise


def with_circuit_breaker(
    name: str,
    failure_threshold: int = DEFAULT_FAILURE_THRESHOLD,
    recovery_timeout: float = DEFAULT_CIRCUIT_TIMEOUT,
    fallback: Optional[Callable[..., Any]] = None,
    excluded_exceptions: Optional[List[Type[Exception]]] = None
) -> Callable[[F], F]:
    """
    Decorator to apply circuit breaker pattern to a function.
    
    Args:
        name: Name of the circuit breaker
        failure_threshold: Number of failures to trip the circuit
        recovery_timeout: Time in seconds before retrying after circuit opens
        fallback: Function to call when circuit is open
        excluded_exceptions: Exceptions that don't count as failures
        
    Returns:
        Decorated function
    """
    def decorator(func: F) -> F:
        @functools.wraps(func)
        async def async_wrapper(*args: Any, **kwargs: Any) -> Any:
            async def wrapped_func() -> Any:
                return await func(*args, **kwargs)
                
            async def wrapped_fallback() -> Any:
                if fallback:
                    if inspect.iscoroutinefunction(fallback):
                        return await fallback(*args, **kwargs)
                    return fallback(*args, **kwargs)
                raise ExternalAPIError(
                    message=f"Service {name} is unavailable (circuit open)",
                    service=name,
                    failure_type=FailureType.CONNECTION_ERROR
                )
                
            return await circuit_breaker(
                wrapped_func,
                name,
                failure_threshold,
                recovery_timeout,
                wrapped_fallback,
                excluded_exceptions
            )
            
        @functools.wraps(func)
        def sync_wrapper(*args: Any, **kwargs: Any) -> Any:
            def wrapped_func() -> Any:
                return func(*args, **kwargs)
                
            def wrapped_fallback() -> Any:
                if fallback:
                    return fallback(*args, **kwargs)
                raise ExternalAPIError(
                    message=f"Service {name} is unavailable (circuit open)",
                    service=name,
                    failure_type=FailureType.CONNECTION_ERROR
                )
                
            loop = asyncio.get_event_loop()
            return loop.run_until_complete(circuit_breaker(
                wrapped_func,
                name,
                failure_threshold,
                recovery_timeout,
                wrapped_fallback,
                excluded_exceptions
            ))
            
        if inspect.iscoroutinefunction(func):
            return cast(F, async_wrapper)
        return cast(F, sync_wrapper)
        
    return decorator


async def retry_async(
    func: Callable[..., Any],
    retry_strategy: RetryStrategy = RetryStrategy.EXPONENTIAL_JITTER,
    max_attempts: int = DEFAULT_RETRY_ATTEMPTS,
    initial_delay: float = DEFAULT_RETRY_DELAY,
    max_delay: float = 30.0,
    retryable_exceptions: Optional[List[Type[Exception]]] = None,
    on_retry: Optional[Callable[[Exception, int], Any]] = None
) -> Any:
    """
    Retry an async function with configurable strategy.
    
    Args:
        func: The function to retry
        retry_strategy: The retry strategy to use
        max_attempts: Maximum number of attempts
        initial_delay: Initial delay between retries in seconds
        max_delay: Maximum delay between retries in seconds
        retryable_exceptions: Exceptions to retry on (defaults to network-related errors)
        on_retry: Callback function on retry
        
    Returns:
        The result of the function call
    """
    if retryable_exceptions is None:
        retryable_exceptions = [
            httpx.ConnectTimeout, 
            httpx.ReadTimeout, 
            httpx.ConnectError,
            httpx.NetworkError,
            ExternalAPIError
        ]
    
    attempt = 0
    last_exception = None
    
    while attempt < max_attempts:
        try:
            return await func()
        except tuple(retryable_exceptions) as e:
            last_exception = e
            attempt += 1
            
            if attempt >= max_attempts:
                logger.warning(f"Max retry attempts ({max_attempts}) reached")
                break
                
            # Calculate delay based on retry strategy
            if retry_strategy == RetryStrategy.NONE:
                delay = 0
            elif retry_strategy == RetryStrategy.FIXED:
                delay = initial_delay
            elif retry_strategy == RetryStrategy.EXPONENTIAL:
                delay = min(initial_delay * (2 ** (attempt - 1)), max_delay)
            elif retry_strategy == RetryStrategy.EXPONENTIAL_JITTER:
                # Add randomness to avoid thundering herd problem
                delay = min(initial_delay * (2 ** (attempt - 1)), max_delay)
                delay = random.uniform(delay * 0.5, delay * 1.5)
            else:
                delay = initial_delay
                
            # Log retry
            logger.info(f"Retry attempt {attempt}/{max_attempts} after {delay:.2f}s: {str(e)}")
            
            # Call on_retry callback if provided
            if on_retry:
                if inspect.iscoroutinefunction(on_retry):
                    await on_retry(e, attempt)
                else:
                    on_retry(e, attempt)
                    
            # Wait for delay
            await asyncio.sleep(delay)
        except Exception as e:
            # Non-retryable exception
            logger.warning(f"Non-retryable exception: {str(e)}")
            raise
            
    # If we reach here, all retries failed
    if last_exception:
        raise last_exception
    
    # This should not be reached, but just in case
    raise ExternalAPIError(
        message="All retry attempts failed",
        service="unknown",
        failure_type=FailureType.UNKNOWN
    )


def with_retry(
    retry_strategy: RetryStrategy = RetryStrategy.EXPONENTIAL_JITTER,
    max_attempts: int = DEFAULT_RETRY_ATTEMPTS,
    initial_delay: float = DEFAULT_RETRY_DELAY,
    max_delay: float = 30.0,
    retryable_exceptions: Optional[List[Type[Exception]]] = None,
    on_retry: Optional[Callable[[Exception, int], Any]] = None
) -> Callable[[F], F]:
    """
    Decorator to retry a function with configurable strategy.
    
    Args:
        retry_strategy: The retry strategy to use
        max_attempts: Maximum number of attempts
        initial_delay: Initial delay between retries in seconds
        max_delay: Maximum delay between retries in seconds
        retryable_exceptions: Exceptions to retry on (defaults to network-related errors)
        on_retry: Callback function on retry
        
    Returns:
        Decorated function
    """
    def decorator(func: F) -> F:
        @functools.wraps(func)
        async def async_wrapper(*args: Any, **kwargs: Any) -> Any:
            async def wrapped_func() -> Any:
                return await func(*args, **kwargs)
                
            return await retry_async(
                wrapped_func,
                retry_strategy,
                max_attempts,
                initial_delay,
                max_delay,
                retryable_exceptions,
                on_retry
            )
            
        @functools.wraps(func)
        def sync_wrapper(*args: Any, **kwargs: Any) -> Any:
            def wrapped_func() -> Any:
                return func(*args, **kwargs)
                
            loop = asyncio.get_event_loop()
            return loop.run_until_complete(retry_async(
                wrapped_func,
                retry_strategy,
                max_attempts,
                initial_delay,
                max_delay,
                retryable_exceptions,
                on_retry
            ))
            
        if inspect.iscoroutinefunction(func):
            return cast(F, async_wrapper)
        return cast(F, sync_wrapper)
        
    return decorator


class FailureRecord(BaseModel):
    """Record of a service failure."""
    service: str
    failure_type: FailureType
    timestamp: float
    error_message: str
    status_code: Optional[int] = None
    request_path: Optional[str] = None
    

class ServiceHealthStatus(BaseModel):
    """Health status of an external service."""
    service: str
    status: str  # "healthy", "degraded", "unhealthy"
    last_checked: float
    last_successful_call: Optional[float] = None
    failure_count: int = 0
    circuit_state: Optional[str] = None
    details: Optional[str] = None


# Global service health registry
_service_health: Dict[str, ServiceHealthStatus] = {}
_failure_history: Dict[str, List[FailureRecord]] = {}
_failure_history_max_size = 100


def record_failure(failure: FailureRecord):
    """Record a service failure for monitoring."""
    service = failure.service
    
    # Update failure history
    if service not in _failure_history:
        _failure_history[service] = []
        
    history = _failure_history[service]
    history.append(failure)
    
    # Trim history if needed
    if len(history) > _failure_history_max_size:
        _failure_history[service] = history[-_failure_history_max_size:]
    
    # Update service health
    if service not in _service_health:
        _service_health[service] = ServiceHealthStatus(
            service=service,
            status="degraded",
            last_checked=time.time(),
            failure_count=1
        )
    else:
        health = _service_health[service]
        health.last_checked = time.time()
        health.failure_count += 1
        
        # Update status based on failure count
        if health.failure_count >= 5:
            health.status = "unhealthy"
        else:
            health.status = "degraded"
            
        # Add circuit breaker state if available
        if service in _circuit_breakers:
            health.circuit_state = _circuit_breakers[service].state.value
            
    # Log the failure
    logger.warning(
        f"External service failure: {service} - {failure.failure_type.value} - {failure.error_message}"
    )


def record_success(service: str, details: Optional[str] = None):
    """Record a successful service call for monitoring."""
    now = time.time()
    
    # Update service health
    if service not in _service_health:
        _service_health[service] = ServiceHealthStatus(
            service=service,
            status="healthy",
            last_checked=now,
            last_successful_call=now,
            failure_count=0,
            details=details
        )
    else:
        health = _service_health[service]
        health.last_checked = now
        health.last_successful_call = now
        health.failure_count = 0
        health.status = "healthy"
        health.details = details
        
        # Add circuit breaker state if available
        if service in _circuit_breakers:
            health.circuit_state = _circuit_breakers[service].state.value


def get_service_health(service: Optional[str] = None) -> Union[Dict[str, ServiceHealthStatus], Optional[ServiceHealthStatus]]:
    """Get health status of external services."""
    if service:
        return _service_health.get(service)
    return _service_health


def get_failure_history(service: Optional[str] = None) -> Dict[str, List[FailureRecord]]:
    """Get failure history of external services."""
    if service:
        return {service: _failure_history.get(service, [])}
    return _failure_history


async def external_request(
    method: str,
    url: str,
    service_name: str,
    circuit_name: Optional[str] = None,
    headers: Optional[Dict[str, str]] = None,
    params: Optional[Dict[str, Any]] = None,
    json_data: Optional[Dict[str, Any]] = None,
    timeout: float = DEFAULT_TIMEOUT,
    retry_strategy: RetryStrategy = RetryStrategy.EXPONENTIAL_JITTER,
    max_attempts: int = DEFAULT_RETRY_ATTEMPTS,
    fallback_function: Optional[Callable[..., Any]] = None,
    error_handler: Optional[Callable[[Exception], Any]] = None
) -> httpx.Response:
    """
    Make an external HTTP request with circuit breaker and retry.
    
    Args:
        method: HTTP method (GET, POST, etc.)
        url: URL to request
        service_name: Name of the service for logging/monitoring
        circuit_name: Name of the circuit breaker (defaults to service_name)
        headers: HTTP headers
        params: URL parameters
        json_data: JSON body data
        timeout: Request timeout in seconds
        retry_strategy: Retry strategy to use
        max_attempts: Maximum number of retry attempts
        fallback_function: Function to call if all retries fail
        error_handler: Function to handle specific errors
        
    Returns:
        HTTP response
        
    Raises:
        ExternalAPIError: If the request fails after all retries
    """
    circuit_name = circuit_name or service_name
    
    # Function to be retried
    async def make_request() -> httpx.Response:
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.request(
                    method=method,
                    url=url,
                    headers=headers,
                    params=params,
                    json=json_data
                )
                
                # Check for error status codes
                if response.status_code >= 400:
                    failure_type = get_failure_type_from_status(response.status_code)
                    
                    # Record the failure for monitoring
                    record_failure(FailureRecord(
                        service=service_name,
                        failure_type=failure_type,
                        timestamp=time.time(),
                        error_message=f"HTTP {response.status_code}: {response.text[:200]}",
                        status_code=response.status_code,
                        request_path=url
                    ))
                    
                    # For client errors, we generally don't want to retry
                    # (except for rate limiting)
                    if 400 <= response.status_code < 500 and response.status_code != 429:
                        if error_handler:
                            return error_handler(ExternalAPIError(
                                message=f"HTTP {response.status_code}: {response.text[:200]}",
                                service=service_name,
                                failure_type=failure_type,
                                status_code=response.status_code,
                                response=response
                            ))
                        
                        if failure_type == FailureType.RATE_LIMIT:
                            # For rate limiting, we'll retry
                            raise ExternalAPIError(
                                message=f"Rate limit exceeded: {response.status_code}",
                                service=service_name,
                                failure_type=failure_type,
                                status_code=response.status_code,
                                response=response
                            )
                            
                        # For other client errors, don't retry
                        raise ExternalAPIError(
                            message=f"Client error: {response.status_code}",
                            service=service_name,
                            failure_type=failure_type,
                            status_code=response.status_code,
                            response=response
                        )
                        
                    # For server errors, raise exception for retry
                    raise ExternalAPIError(
                        message=f"Server error: {response.status_code}",
                        service=service_name,
                        failure_type=failure_type,
                        status_code=response.status_code,
                        response=response
                    )
                
                # Record successful call for monitoring
                record_success(service_name)
                return response
                
        except httpx.TimeoutException as e:
            # Record the failure for monitoring
            record_failure(FailureRecord(
                service=service_name,
                failure_type=FailureType.TIMEOUT,
                timestamp=time.time(),
                error_message=f"Request timeout: {str(e)}",
                request_path=url
            ))
            
            # Re-raise as ExternalAPIError for retry
            raise ExternalAPIError(
                message=f"Request timeout: {str(e)}",
                service=service_name,
                failure_type=FailureType.TIMEOUT,
                original_error=e
            )
            
        except httpx.NetworkError as e:
            # Record the failure for monitoring
            record_failure(FailureRecord(
                service=service_name,
                failure_type=FailureType.CONNECTION_ERROR,
                timestamp=time.time(),
                error_message=f"Network error: {str(e)}",
                request_path=url
            ))
            
            # Re-raise as ExternalAPIError for retry
            raise ExternalAPIError(
                message=f"Network error: {str(e)}",
                service=service_name,
                failure_type=FailureType.CONNECTION_ERROR,
                original_error=e
            )
            
        except Exception as e:
            # Record the failure for monitoring
            record_failure(FailureRecord(
                service=service_name,
                failure_type=FailureType.UNKNOWN,
                timestamp=time.time(),
                error_message=f"Unexpected error: {str(e)}",
                request_path=url
            ))
            
            # Re-raise the exception
            raise
    
    # Apply circuit breaker pattern
    async def circuit_breaker_function():
        return await retry_async(
            make_request,
            retry_strategy=retry_strategy,
            max_attempts=max_attempts
        )
    
    # Apply circuit breaker pattern
    try:
        return await circuit_breaker(
            circuit_breaker_function,
            name=circuit_name,
            fallback=fallback_function
        )
    except Exception as e:
        # If error handler is provided, use it
        if error_handler:
            return error_handler(e)
        # Otherwise, re-raise the exception
        raise


def get_failure_type_from_status(status_code: int) -> FailureType:
    """Map HTTP status code to failure type."""
    if status_code == 429:
        return FailureType.RATE_LIMIT
    elif 400 <= status_code < 500:
        if status_code == 401 or status_code == 403:
            return FailureType.AUTHENTICATION_ERROR
        elif status_code == 422:
            return FailureType.VALIDATION_ERROR
        return FailureType.UNEXPECTED_RESPONSE
    elif 500 <= status_code < 600:
        return FailureType.SERVER_ERROR
    return FailureType.UNKNOWN


class ExternalServiceHealth(BaseModel):
    """Health check for external services."""
    service: str
    is_healthy: bool
    last_check: datetime
    latency_ms: Optional[float] = None
    details: Optional[str] = None
    circuit_state: Optional[str] = None


async def check_service_health(
    service_name: str,
    health_check_url: str,
    method: str = "GET",
    headers: Optional[Dict[str, str]] = None,
    expected_status: int = 200,
    timeout: float = 5.0
) -> ExternalServiceHealth:
    """
    Check the health of an external service.
    
    Args:
        service_name: Name of the service
        health_check_url: URL to check
        method: HTTP method
        headers: HTTP headers
        expected_status: Expected HTTP status code
        timeout: Request timeout in seconds
        
    Returns:
        Health check result
    """
    is_healthy = False
    latency_ms = None
    details = None
    circuit_state = None
    
    # Get circuit breaker state if available
    if service_name in _circuit_breakers:
        circuit_state = _circuit_breakers[service_name].state.value
    
    try:
        start_time = time.time()
        
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.request(
                method=method,
                url=health_check_url,
                headers=headers
            )
            
            end_time = time.time()
            latency_ms = (end_time - start_time) * 1000
            
            is_healthy = response.status_code == expected_status
            details = f"HTTP {response.status_code}"
            
    except Exception as e:
        details = f"Error: {str(e)}"
    
    health = ExternalServiceHealth(
        service=service_name,
        is_healthy=is_healthy,
        last_check=datetime.now(),
        latency_ms=latency_ms,
        details=details,
        circuit_state=circuit_state
    )
    
    # Update service health registry
    if is_healthy:
        record_success(service_name, details)
    else:
        record_failure(FailureRecord(
            service=service_name,
            failure_type=FailureType.UNKNOWN,
            timestamp=time.time(),
            error_message=details or "Health check failed",
            request_path=health_check_url
        ))
    
    return health 