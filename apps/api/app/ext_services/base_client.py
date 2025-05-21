"""
Base client for external services with circuit breaker pattern.

This module provides a base class for all external service clients
with built-in circuit breaker, retry logic, and error handling.
"""
import asyncio
import json
import logging
import time
from datetime import datetime
from typing import Any, Callable, Dict, List, Optional, Tuple, Type, Union

import httpx
from pydantic import BaseModel

from app.core.config import settings
from app.core.failure_handling import (
    ExternalAPIError, 
    FailureType,
    RetryStrategy,
    external_request,
    with_circuit_breaker
)

# Configure logger
logger = logging.getLogger(__name__)


class ServiceResponse(BaseModel):
    """Base model for external service responses."""
    success: bool
    data: Optional[Dict[str, Any]] = None
    error: Optional[str] = None


class BaseServiceClient:
    """
    Base class for external service clients.
    
    Provides:
    - Circuit breaker pattern to prevent cascading failures
    - Configurable retry with exponential backoff
    - Unified error handling
    - Monitoring and metrics
    """
    
    def __init__(
        self, 
        service_name: str,
        base_url: Optional[str] = None,
        timeout: float = 10.0,
        retry_attempts: int = 3,
        failure_threshold: int = 5,
        recovery_timeout: float = 60.0,
    ):
        """
        Initialize the service client.
        
        Args:
            service_name: Identifier for this service
            base_url: Base URL for API requests (can be overridden by settings)
            timeout: Request timeout in seconds
            retry_attempts: Maximum number of retry attempts
            failure_threshold: Number of failures before opening circuit
            recovery_timeout: Seconds to wait before attempting reset
        """
        self.service_name = service_name
        
        # Get base URL from settings if available and not explicitly provided
        setting_name = f"{service_name.upper()}_API_URL"
        self.base_url = base_url or getattr(settings, setting_name, None)
        
        if not self.base_url:
            logger.warning(f"No base URL provided for {service_name} service")
            
        # Get API key from settings if available
        api_key_setting = f"{service_name.upper()}_API_KEY"
        self.api_key = getattr(settings, api_key_setting, None)
        
        # Configuration
        self.timeout = timeout
        self.retry_attempts = retry_attempts
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        
        # Client settings
        self._client_kwargs = {
            "timeout": timeout,
            "follow_redirects": True,
        }
        
        # Circuit name is used as the key in the circuit breaker registry
        self.circuit_name = f"ext_{service_name}"

    async def request(
        self,
        method: str,
        path: str,
        headers: Optional[Dict[str, str]] = None,
        params: Optional[Dict[str, Any]] = None,
        json_data: Optional[Dict[str, Any]] = None,
        timeout: Optional[float] = None,
        retry_strategy: RetryStrategy = RetryStrategy.EXPONENTIAL_JITTER,
        circuit_name: Optional[str] = None,
    ) -> ServiceResponse:
        """
        Make an HTTP request to the external service with circuit breaker pattern.
        
        Args:
            method: HTTP method (GET, POST, etc.)
            path: Request path (will be appended to base_url)
            headers: HTTP headers
            params: Query parameters
            json_data: JSON request body
            timeout: Request timeout in seconds (overrides default)
            retry_strategy: Strategy for retrying failed requests
            circuit_name: Override circuit name for specific endpoint
            
        Returns:
            ServiceResponse containing the parsed response
            
        Raises:
            ExternalAPIError: On API errors after retries exhausted
        """
        # Construct full URL
        url = f"{self.base_url.rstrip('/')}/{path.lstrip('/')}"
        
        # Use provided circuit name or fallback to service circuit
        circuit = circuit_name or self.circuit_name
        
        # Prepare default headers
        default_headers = {"Accept": "application/json"}
        if self.api_key:
            default_headers["Authorization"] = f"Bearer {self.api_key}"
            
        # Merge with provided headers
        request_headers = {**default_headers, **(headers or {})}
        
        try:
            # Make request with circuit breaker
            response = await external_request(
                method=method,
                url=url,
                service_name=self.service_name,
                circuit_name=circuit,
                headers=request_headers,
                params=params,
                json_data=json_data,
                timeout=timeout or self.timeout,
                retry_strategy=retry_strategy,
                max_attempts=self.retry_attempts,
                fallback_function=self._get_fallback(method, path)
            )
            
            # Parse the response
            return await self._parse_response(response)
            
        except ExternalAPIError as e:
            # Log the error
            logger.error(
                f"Error calling {self.service_name} service ({method} {path}): "
                f"{e.failure_type.value} - {e.message}"
            )
            
            # Return error response
            return ServiceResponse(
                success=False,
                error=f"Service error: {e.message}"
            )
    
    async def get(
        self, 
        path: str, 
        params: Optional[Dict[str, Any]] = None,
        **kwargs
    ) -> ServiceResponse:
        """
        Make a GET request to the external service.
        
        Args:
            path: Request path
            params: Query parameters
            **kwargs: Additional arguments to pass to request()
            
        Returns:
            ServiceResponse containing the parsed response
        """
        return await self.request(
            method="GET",
            path=path,
            params=params,
            **kwargs
        )
    
    async def post(
        self, 
        path: str, 
        json_data: Optional[Dict[str, Any]] = None,
        **kwargs
    ) -> ServiceResponse:
        """
        Make a POST request to the external service.
        
        Args:
            path: Request path
            json_data: JSON request body
            **kwargs: Additional arguments to pass to request()
            
        Returns:
            ServiceResponse containing the parsed response
        """
        return await self.request(
            method="POST",
            path=path,
            json_data=json_data,
            **kwargs
        )
        
    async def _parse_response(self, response: httpx.Response) -> ServiceResponse:
        """
        Parse an HTTP response into a ServiceResponse.
        
        Args:
            response: HTTP response from the service
            
        Returns:
            ServiceResponse containing the parsed response
        """
        try:
            # Check if the response is JSON
            content_type = response.headers.get("Content-Type", "")
            if "application/json" in content_type:
                data = response.json()
                
                # Check if successful response (2xx status code)
                if 200 <= response.status_code < 300:
                    return ServiceResponse(
                        success=True,
                        data=data
                    )
                else:
                    # Handle API error response
                    error_message = data.get("error") or data.get("message") or str(data)
                    return ServiceResponse(
                        success=False,
                        error=f"API error ({response.status_code}): {error_message}"
                    )
            else:
                # Non-JSON response
                if 200 <= response.status_code < 300:
                    return ServiceResponse(
                        success=True,
                        data={"content": response.text}
                    )
                else:
                    # Non-JSON error response
                    return ServiceResponse(
                        success=False,
                        error=f"API error ({response.status_code}): {response.text[:100]}"
                    )
                    
        except Exception as e:
            logger.error(f"Error parsing {self.service_name} response: {str(e)}")
            return ServiceResponse(
                success=False,
                error=f"Error parsing response: {str(e)}"
            )
    
    def _get_fallback(self, method: str, path: str) -> Optional[Callable]:
        """
        Get a fallback function for a specific endpoint.
        
        Args:
            method: HTTP method
            path: Request path
            
        Returns:
            Fallback function if available, None otherwise
        """
        # This method can be overridden in subclasses to provide
        # endpoint-specific fallbacks
        
        # Default implementation returns a generic fallback
        async def default_fallback(*args, **kwargs):
            return ServiceResponse(
                success=False,
                error=f"Service {self.service_name} is unavailable - request {method} {path} could not be completed"
            )
            
        return default_fallback 