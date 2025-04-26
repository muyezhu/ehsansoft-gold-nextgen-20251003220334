"""
Rate limiting middleware for API requests.

This module implements a Redis-based rate limiting middleware that can be
integrated with various web frameworks like Flask, FastAPI, or Express.js
through adapter functions.

The middleware supports:
- Multiple time window rate limits (e.g., per minute, hour, day)
- Per-path rate limits
- IP-based rate limiting
- Exclusion of specific paths
- Trusted IP addresses
- Configurable burst limits
"""

import time
import json
import ipaddress
from typing import Dict, List, Tuple, Optional, Union, Any
import redis
from dataclasses import dataclass

@dataclass
class RateLimitConfig:
    """Configuration for the rate limit middleware."""
    
    # Redis connection URL for storing rate limit data
    redis_url: str
    
    # Default limits for [requests_per_minute, requests_per_hour, requests_per_day]
    # Use 0 to disable a specific window
    default_limits: List[int] = None
    
    # Allow burst of traffic with higher limits for short periods
    # Format: [requests_per_minute, requests_per_hour, requests_per_day]
    burst_limits: List[int] = None
    
    # Per-path rate limits, overriding default limits
    # Format: {"/api/path": [req_per_min, req_per_hour, req_per_day]}
    path_limits: Dict[str, List[int]] = None
    
    # Paths to exclude from rate limiting
    excluded_paths: List[str] = None
    
    # IP addresses or ranges that are exempt from rate limiting
    trusted_ips: List[str] = None
    
    # Redis key expiration time in seconds (default: 1 day)
    expiry: int = 86400
    
    def __post_init__(self):
        """Set default values for optional fields."""
        if self.default_limits is None:
            self.default_limits = [60, 1000, 10000]  # default limits
            
        if self.burst_limits is None:
            self.burst_limits = [0, 0, 0]  # no burst by default
            
        if self.path_limits is None:
            self.path_limits = {}
            
        if self.excluded_paths is None:
            self.excluded_paths = []
            
        if self.trusted_ips is None:
            self.trusted_ips = []


class RateLimitMiddleware:
    """Redis-based rate limiting middleware."""
    
    # Time window durations in seconds
    WINDOWS = [60, 3600, 86400]  # 1 minute, 1 hour, 1 day
    WINDOW_NAMES = ["minute", "hour", "day"]
    
    def __init__(self, config: RateLimitConfig):
        """Initialize the rate limit middleware with the given configuration."""
        self.config = config
        self.redis = redis.from_url(config.redis_url)
        
        # Preprocess IP ranges for faster lookup
        self.trusted_networks = []
        for ip_range in config.trusted_ips:
            try:
                self.trusted_networks.append(ipaddress.ip_network(ip_range))
            except ValueError:
                # Log invalid IP range
                print(f"WARNING: Invalid IP range in trusted_ips: {ip_range}")
    
    def _get_limits_for_path(self, path: str) -> List[int]:
        """Get the rate limits for a specific path."""
        # Check if there are specific limits for this path
        if path in self.config.path_limits:
            return self.config.path_limits[path]
        
        # Otherwise use default limits
        return self.config.default_limits
    
    def _is_path_excluded(self, path: str) -> bool:
        """Check if a path is excluded from rate limiting."""
        return any(path.startswith(excluded) for excluded in self.config.excluded_paths)
    
    def _is_trusted_ip(self, ip: str) -> bool:
        """Check if an IP address is in the trusted networks list."""
        if not ip:
            return False
            
        try:
            client_ip = ipaddress.ip_address(ip)
            for network in self.trusted_networks:
                if client_ip in network:
                    return True
        except ValueError:
            # Invalid IP address
            return False
            
        return False
    
    def _get_rate_limit_keys(self, client_ip: str, path: str) -> List[str]:
        """Generate Redis keys for rate limiting."""
        now = int(time.time())
        
        # Generate keys for each time window
        keys = []
        for i, window in enumerate(self.WINDOWS):
            # Round to the start of the window
            window_start = now - (now % window)
            keys.append(f"rate:ip:{client_ip}:{path}:{window_start}:{window}")
        
        return keys
    
    def _increment_counters(self, keys: List[str]) -> List[int]:
        """Increment and return the counters for the rate limit keys."""
        pipeline = self.redis.pipeline()
        
        # Increment all counters
        for key in keys:
            pipeline.incr(key)
            pipeline.expire(key, self.config.expiry)
        
        # Execute pipeline and get results
        results = pipeline.execute()
        
        # Extract just the counter values (every other result)
        return [results[i] for i in range(0, len(results), 2)]
    
    def _check_rate_limits(self, counters: List[int], limits: List[int]) -> Optional[Tuple[int, str]]:
        """
        Check if any rate limits are exceeded.
        
        Returns:
            None if no limits exceeded, or (window_index, error_message) if exceeded.
        """
        for i, (count, limit) in enumerate(zip(counters, limits)):
            # Skip if limit is 0 (disabled)
            if limit == 0:
                continue
                
            # Check if burst limit applies (for first window only)
            if i == 0 and self.config.burst_limits[i] > 0:
                # Use burst limit instead
                effective_limit = self.config.burst_limits[i]
            else:
                effective_limit = limit
                
            if count > effective_limit:
                window_name = self.WINDOW_NAMES[i]
                return i, f"Rate limit exceeded: {count}/{effective_limit} requests per {window_name}"
        
        return None
    
    def _get_window_reset_time(self, window_index: int) -> int:
        """Get the time when the rate limit window resets."""
        now = int(time.time())
        window = self.WINDOWS[window_index]
        
        # Calculate time until next window
        current_window_start = now - (now % window)
        next_window_start = current_window_start + window
        
        return next_window_start
    
    def _create_rate_limit_headers(self, 
                                 counters: List[int], 
                                 limits: List[int], 
                                 window_index: Optional[int] = None) -> Dict[str, str]:
        """
        Create rate limit headers based on current counters and limits.
        
        Args:
            counters: List of current counter values
            limits: List of limit values
            window_index: Index of the window that was exceeded (if any)
            
        Returns:
            Dictionary of HTTP headers
        """
        headers = {}
        
        # Only include headers for enabled limits (non-zero)
        active_limits = [(i, limit) for i, limit in enumerate(limits) if limit > 0]
        
        if not active_limits:
            return headers
            
        # If a specific window was exceeded, use that for the Retry-After header
        if window_index is not None:
            reset_time = self._get_window_reset_time(window_index)
            retry_after = max(1, reset_time - int(time.time()))
            headers["Retry-After"] = str(retry_after)
        
        # Standard rate limit headers
        headers["X-RateLimit-Limit"] = str(limits[0])
        headers["X-RateLimit-Remaining"] = str(max(0, limits[0] - counters[0]))
        
        # Add detailed headers for each time window
        for i, (count, limit) in enumerate(zip(counters, limits)):
            if limit > 0:  # Only include enabled windows
                window_name = self.WINDOW_NAMES[i]
                reset_time = self._get_window_reset_time(i)
                
                headers[f"X-RateLimit-Limit-{window_name}"] = str(limit)
                headers[f"X-RateLimit-Remaining-{window_name}"] = str(max(0, limit - count))
                headers[f"X-RateLimit-Reset-{window_name}"] = str(reset_time)
        
        return headers
    
    def check_rate_limit(self, request: Any) -> Optional[Tuple[Dict, int, Dict]]:
        """
        Check if a request exceeds the rate limit.
        
        Args:
            request: The HTTP request object (framework-specific)
            
        Returns:
            None if request is allowed, or (response_body, status_code, headers) if rate limited
        """
        # Extract information from the request
        # This needs to be adapted based on the web framework
        client_ip = self._get_client_ip(request)
        path = self._get_request_path(request)
        
        # Skip rate limiting for excluded paths or trusted IPs
        if self._is_path_excluded(path) or self._is_trusted_ip(client_ip):
            return None
        
        # Get rate limits for this path
        limits = self._get_limits_for_path(path)
        
        # Get Redis keys for rate limit counters
        keys = self._get_rate_limit_keys(client_ip, path)
        
        # Increment and check counters
        counters = self._increment_counters(keys)
        rate_limit_check = self._check_rate_limits(counters, limits)
        
        # If rate limit is exceeded, return error response
        if rate_limit_check:
            window_index, error_message = rate_limit_check
            
            # Create response with appropriate headers
            headers = self._create_rate_limit_headers(counters, limits, window_index)
            response_body = {
                "error": "Rate limit exceeded",
                "message": error_message,
                "status_code": 429
            }
            
            return response_body, 429, headers
        
        return None
    
    def add_rate_limit_headers(self, request: Any, response: Any) -> Any:
        """
        Add rate limit headers to a response.
        
        Args:
            request: The HTTP request object
            response: The HTTP response object
            
        Returns:
            Response object with added headers
        """
        # Skip for requests that didn't pass through check_rate_limit
        if response.status_code == 429:
            return response
            
        # Extract info from request
        client_ip = self._get_client_ip(request)
        path = self._get_request_path(request)
        
        # Skip for excluded paths or trusted IPs
        if self._is_path_excluded(path) or self._is_trusted_ip(client_ip):
            return response
            
        # Get rate limits and current counters
        limits = self._get_limits_for_path(path)
        keys = self._get_rate_limit_keys(client_ip, path)
        
        # Get current counter values without incrementing
        pipeline = self.redis.pipeline()
        for key in keys:
            pipeline.get(key)
        counter_values = pipeline.execute()
        
        # Convert to integers, defaulting to 0 for missing keys
        counters = [int(val) if val else 0 for val in counter_values]
        
        # Create and add headers
        headers = self._create_rate_limit_headers(counters, limits)
        
        # Add headers to response (framework-specific)
        for key, value in headers.items():
            response = self._set_response_header(response, key, value)
            
        return response
    
    # Framework adapter methods - these need to be implemented
    # for specific web frameworks
    
    def _get_client_ip(self, request: Any) -> str:
        """
        Extract client IP from request.
        
        This is a stub method that should be overridden or adapted
        for specific web frameworks.
        """
        # Flask example
        return getattr(request, "remote_addr", "")
    
    def _get_request_path(self, request: Any) -> str:
        """
        Extract path from request.
        
        This is a stub method that should be overridden or adapted
        for specific web frameworks.
        """
        # Flask example
        return getattr(request, "path", "")
    
    def _set_response_header(self, response: Any, header: str, value: str) -> Any:
        """
        Set header on response.
        
        This is a stub method that should be overridden or adapted
        for specific web frameworks.
        """
        # Flask example
        if hasattr(response, "headers"):
            response.headers[header] = value
        return response


# Framework-specific adapters

class FlaskRateLimitMiddleware(RateLimitMiddleware):
    """Flask-specific implementation of rate limit middleware."""
    
    def _get_client_ip(self, request: Any) -> str:
        """Get client IP from Flask request."""
        # Check X-Forwarded-For header first (common with proxies)
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            # Use the first IP in the list
            return forwarded_for.split(",")[0].strip()
        
        # Otherwise use remote_addr
        return request.remote_addr
    
    def _get_request_path(self, request: Any) -> str:
        """Get path from Flask request."""
        return request.path
    
    def _set_response_header(self, response: Any, header: str, value: str) -> Any:
        """Set header on Flask response."""
        response.headers[header] = value
        return response


class FastAPIRateLimitMiddleware(RateLimitMiddleware):
    """FastAPI-specific implementation of rate limit middleware."""
    
    def _get_client_ip(self, request: Any) -> str:
        """Get client IP from FastAPI request."""
        # Check X-Forwarded-For header first
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            return forwarded_for.split(",")[0].strip()
        
        # Otherwise use client.host
        return request.client.host if request.client else ""
    
    def _get_request_path(self, request: Any) -> str:
        """Get path from FastAPI request."""
        return request.url.path
    
    def _set_response_header(self, response: Any, header: str, value: str) -> Any:
        """Set header on FastAPI response."""
        response.headers[header] = value
        return response


# Express.js adapter would be implemented in JavaScript
# This is just a placeholder for documentation
"""
class ExpressRateLimitMiddleware:
    Constructor would take the same config format and initialize Redis
    
    middleware function would:
    1. Check if request exceeds rate limit
    2. If yes, return 429 with appropriate headers
    3. If no, call next() and add rate limit headers in a response listener
""" 