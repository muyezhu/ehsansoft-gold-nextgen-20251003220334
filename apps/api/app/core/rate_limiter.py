"""
Advanced Rate Limiting System for FastAPI.

This module provides a comprehensive rate limiting system for protecting
sensitive API endpoints from abuse. It uses Redis as a backend for
tracking and enforcing rate limits based on client IP, user ID, and endpoint.
"""

import logging
import time
import ipaddress
from typing import Dict, List, Tuple, Optional, Set, Callable, Any, Union
from datetime import datetime
from fastapi import Depends, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from pydantic import BaseModel

from app.services.redis import get_redis
from app.dependencies.authenticated_user import get_current_user
from app.models.user import User

# Setup logger
logger = logging.getLogger(__name__)

# Rate limiting configuration for different endpoint types
# Format: (path_prefix, methods, max_requests, period_seconds)
RATE_LIMIT_CONFIG: List[Tuple[str, Set[str], int, int]] = [
    # Authentication endpoints
    ("/api/v1/auth/login", {"POST"}, 10, 300),  # 10 login attempts per 5 minutes
    ("/api/v1/auth/register", {"POST"}, 5, 3600),  # 5 registrations per hour
    ("/api/v1/auth/reset-password", {"POST"}, 5, 3600),  # 5 password resets per hour
    ("/api/v1/auth/verify-otp", {"POST"}, 10, 300),  # 10 OTP verifications per 5 minutes
    
    # Financial endpoints (higher security)
    ("/api/v1/wallet/withdraw", {"POST"}, 10, 300),  # 10 withdrawal attempts per 5 minutes
    ("/api/v1/wallet/deposit", {"POST"}, 20, 300),  # 20 deposit attempts per 5 minutes
    ("/api/v1/orders", {"POST"}, 50, 60),  # 50 order creations per minute
    ("/api/v1/orders/cancel", {"POST"}, 20, 60),  # 20 order cancellations per minute
    
    # KYC and sensitive user data
    ("/api/v1/kyc", {"POST", "PUT"}, 10, 3600),  # 10 KYC submissions per hour
    ("/api/v1/profile", {"PUT"}, 20, 300),  # 20 profile updates per 5 minutes
    
    # Admin endpoints (higher limits but still protected)
    ("/api/v1/admin", {"GET", "POST", "PUT", "DELETE"}, 300, 60),  # 300 admin requests per minute
    
    # General API rate limits - for other endpoints
    ("/api/v1", {"GET"}, 300, 60),  # 300 GET requests per minute (general API)
    ("/api/v1", {"POST", "PUT", "DELETE", "PATCH"}, 100, 60),  # 100 write operations per minute
]

# Whitelist of IPs that bypass rate limiting (e.g., internal services, monitoring)
WHITELISTED_IPS: List[str] = [
    "127.0.0.1",         # Localhost
    "::1",               # IPv6 localhost
    "10.0.0.0/8",        # Private IP range
    "172.16.0.0/12",     # Private IP range
    "192.168.0.0/16",    # Private IP range
]

# Convert string IPs/CIDRs to network objects
WHITELISTED_NETWORKS = [
    ipaddress.ip_network(ip) if "/" in ip else ipaddress.ip_network(f"{ip}/32")
    for ip in WHITELISTED_IPS
]


class RateLimitKey(BaseModel):
    """Configuration for a rate limit key."""
    prefix: str = "ratelimit"
    path: str
    client_id: str
    method: str
    
    def get_key(self) -> str:
        """Get the Redis key for this rate limit."""
        return f"{self.prefix}:{self.client_id}:{self.path}:{self.method}"


class RateLimitConfig(BaseModel):
    """Configuration for rate limiting."""
    max_requests: int
    period: int
    key: RateLimitKey


async def is_rate_limited(
    config: RateLimitConfig,
    redis_client = None
) -> Tuple[bool, Dict[str, str]]:
    """
    Check if a request should be rate limited.
    
    Args:
        config: Rate limit configuration
        redis_client: Redis client (if None, a new client will be created)
        
    Returns:
        Tuple of (is_limited, headers) where is_limited is a boolean indicating
        if the request should be rate limited, and headers are the rate limit headers.
    """
    if redis_client is None:
        redis_client = await get_redis()
    
    # Get the Redis key
    key = config.key.get_key()
    
    # Get current timestamp
    current_time = int(time.time())
    
    try:
        # Use a pipeline for atomic operations
        pipe = redis_client.pipeline()
        
        # Get the current count
        pipe.get(key)
        
        # Increment the counter
        pipe.incr(key)
        
        # Set expiration if it's a new key
        pipe.expire(key, config.period)
        
        # Execute the pipeline
        result = await pipe.execute()
        
        # Parse the results
        count = int(result[0] or 0) + 1  # Add 1 for the current request
        ttl = await redis_client.ttl(key)
        
        # Prepare headers
        headers = {
            "X-RateLimit-Limit": str(config.max_requests),
            "X-RateLimit-Remaining": str(max(0, config.max_requests - count)),
            "X-RateLimit-Reset": str(current_time + ttl),
        }
        
        # Check if rate limit exceeded
        if count > config.max_requests:
            headers["Retry-After"] = str(ttl)
            return True, headers
        
        return False, headers
        
    except Exception as e:
        # If Redis fails, log the error but allow the request to proceed
        logger.error(f"Rate limit check failed: {str(e)}")
        return False, {}


def get_client_ip(request: Request) -> str:
    """
    Get the client IP address from a request.
    
    Args:
        request: FastAPI request
        
    Returns:
        str: Client IP address
    """
    # Check X-Forwarded-For header (for requests behind a proxy/load balancer)
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        # Get the first IP in the chain (client IP)
        return forwarded_for.split(",")[0].strip()
    
    # Fall back to direct client IP
    client_host = request.client.host if request.client else "unknown"
    return client_host


def is_ip_whitelisted(ip: str) -> bool:
    """
    Check if an IP is in the whitelist.
    
    Args:
        ip: IP address to check
        
    Returns:
        bool: True if IP is whitelisted
    """
    try:
        # Parse the IP address
        ip_obj = ipaddress.ip_address(ip)
        
        # Check if it's in any of the whitelisted networks
        for network in WHITELISTED_NETWORKS:
            if ip_obj in network:
                return True
                
        return False
    except ValueError:
        # If we can't parse the IP, assume it's not whitelisted
        logger.warning(f"Could not parse IP address: {ip}")
        return False


def get_rate_limit_config(request: Request) -> Optional[Tuple[str, Set[str], int, int]]:
    """
    Get the rate limit configuration for a request.
    
    Args:
        request: FastAPI request
        
    Returns:
        Optional[Tuple]: (path_prefix, methods, max_requests, period_seconds) if matched, None otherwise
    """
    path = request.url.path
    method = request.method
    
    # Sort by path length to match most specific first
    for path_prefix, methods, max_requests, period in sorted(
        RATE_LIMIT_CONFIG, 
        key=lambda x: len(x[0]), 
        reverse=True
    ):
        if path.startswith(path_prefix) and method in methods:
            return (path_prefix, methods, max_requests, period)
    
    # No match found
    return None


def get_client_id(request: Request, user: Optional[User] = None) -> str:
    """
    Get a client identifier for rate limiting.
    Uses user ID if available, falls back to IP address.
    
    Args:
        request: FastAPI request
        user: Authenticated user (if available)
        
    Returns:
        str: Client identifier for rate limiting
    """
    # If user is authenticated, use their ID
    if user:
        return f"user:{user.id}"
    
    # Otherwise use IP address
    ip = get_client_ip(request)
    return f"ip:{ip}"


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Middleware for rate limiting API requests.
    """
    
    async def dispatch(self, request: Request, call_next) -> Response:
        """
        Process a request through the rate limiting middleware.
        
        Args:
            request: FastAPI request
            call_next: Next middleware/handler in the chain
            
        Returns:
            Response: HTTP response
        """
        # Skip rate limiting for non-API paths
        if not request.url.path.startswith("/api/"):
            return await call_next(request)
        
        # Get client IP
        client_ip = get_client_ip(request)
        
        # Skip rate limiting for whitelisted IPs
        if is_ip_whitelisted(client_ip):
            return await call_next(request)
        
        # Get rate limit config for this path
        rate_limit_info = get_rate_limit_config(request)
        
        # If no config found, don't rate limit
        if not rate_limit_info:
            return await call_next(request)
        
        # Extract config
        path_prefix, methods, max_requests, period = rate_limit_info
        
        # Try to get user from request state if already authenticated
        user = getattr(request.state, "user", None)
        
        # Get client ID (user ID or IP)
        client_id = get_client_id(request, user)
        
        # Build rate limit config
        config = RateLimitConfig(
            max_requests=max_requests,
            period=period,
            key=RateLimitKey(
                prefix="ratelimit",
                path=path_prefix,
                client_id=client_id,
                method=request.method
            )
        )
        
        # Check if rate limited
        is_limited, headers = await is_rate_limited(config)
        
        if is_limited:
            # Log rate limit violation
            logger.warning(
                f"Rate limit exceeded for {path_prefix}",
                extra={
                    "client_id": client_id,
                    "ip": client_ip,
                    "method": request.method,
                    "path": request.url.path,
                    "user_id": str(user.id) if user else None,
                }
            )
            
            # Return 429 Too Many Requests
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": "Rate limit exceeded. Try again later."},
                headers=headers
            )
        
        # Process the request normally
        response = await call_next(request)
        
        # Add rate limit headers to the response
        for key, value in headers.items():
            response.headers[key] = value
        
        return response


def rate_limit(
    max_requests: int,
    period: int,
    key_func: Optional[Callable[[Request], str]] = None
):
    """
    Create a rate limit dependency for FastAPI endpoints.
    
    Args:
        max_requests: Maximum number of requests allowed in the period
        period: Time period in seconds
        key_func: Function to generate the rate limit key (defaults to IP-based)
        
    Returns:
        Callable: Dependency function for FastAPI
    """
    async def rate_limit_dependency(request: Request) -> None:
        """
        Check if a request should be rate limited.
        
        Args:
            request: FastAPI request
            
        Raises:
            HTTPException: If rate limit is exceeded
        """
        # Get client IP
        client_ip = get_client_ip(request)
        
        # Skip rate limiting for whitelisted IPs
        if is_ip_whitelisted(client_ip):
            return
        
        # Get client ID
        if key_func:
            client_id = key_func(request)
        else:
            user = getattr(request.state, "user", None)
            client_id = get_client_id(request, user)
        
        # Build rate limit config
        config = RateLimitConfig(
            max_requests=max_requests,
            period=period,
            key=RateLimitKey(
                prefix="ratelimit",
                path=request.url.path,
                client_id=client_id,
                method=request.method
            )
        )
        
        # Check if rate limited
        is_limited, headers = await is_rate_limited(config)
        
        if is_limited:
            # Log rate limit violation
            logger.warning(
                f"Rate limit exceeded for {request.url.path}",
                extra={
                    "client_id": client_id,
                    "ip": client_ip,
                    "method": request.method,
                    "path": request.url.path,
                }
            )
            
            # Raise HTTP 429 Too Many Requests
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Try again later.",
                headers=headers
            )
        
        # Add rate limit info to request state for header generation
        request.state.rate_limit_headers = headers
        
    return rate_limit_dependency


# Convenience rate limit factories for common scenarios
def auth_rate_limit():
    """Rate limit for authentication endpoints (10 requests per 5 minutes)."""
    return rate_limit(max_requests=10, period=300)

def sensitive_rate_limit():
    """Rate limit for sensitive operations (20 requests per 5 minutes)."""
    return rate_limit(max_requests=20, period=300)

def standard_rate_limit():
    """Standard rate limit for general API endpoints (100 requests per minute)."""
    return rate_limit(max_requests=100, period=60) 