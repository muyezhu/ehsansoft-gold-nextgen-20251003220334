"""
Rate limiting middleware for API endpoints.
Uses Redis as a backend for storing rate limit counters.
"""
import time
from typing import Callable, Optional
from fastapi import Depends, HTTPException, Request, status
from app.core.redis import get_redis

# Default rate limits
DEFAULT_MAX_REQUESTS = 100
DEFAULT_PERIOD = 60  # seconds


def get_client_ip(request: Request) -> str:
    """
    Extract the client IP address from the request.
    Handle X-Forwarded-For and other proxy headers.
    """
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        # Get the first IP in the chain, which is the client's
        return forwarded.split(",")[0].strip()
    
    # Fallback to connection info
    return request.client.host if request.client else "unknown"


def rate_limit(
    max_requests: int = DEFAULT_MAX_REQUESTS,
    period: int = DEFAULT_PERIOD,
    key_prefix: str = "ratelimit",
) -> Callable:
    """
    Create a rate limit dependency that can be used in FastAPI endpoints.
    
    Args:
        max_requests: Maximum number of requests allowed in the period
        period: Time period in seconds
        key_prefix: Prefix for Redis keys
        
    Returns:
        Dependency function for FastAPI
    """
    async def rate_limit_dependency(request: Request) -> None:
        """
        Rate limiting dependency that checks if the client has exceeded
        their rate limit and raises an HTTPException if they have.
        
        Each client is identified by their IP address.
        """
        # Get client IP
        client_ip = get_client_ip(request)
        
        # Get current timestamp
        current = int(time.time())
        
        # Create a key that includes the client IP and endpoint
        key = f"{key_prefix}:{client_ip}:{request.url.path}"
        
        # Get Redis client
        redis_client = await get_redis()
        
        # Use Redis pipeline for atomic operations
        pipe = redis_client.pipeline()
        
        # Get the current count
        pipe.get(key)
        
        # Increment the counter
        pipe.incr(key)
        
        # Set expiry if the key is new
        pipe.expire(key, period)
        
        # Execute pipeline
        result = await pipe.execute()
        
        # Check if rate limit exceeded
        current_count = int(result[0] or 0) + 1  # Add 1 for the current request
        
        if current_count > max_requests:
            # Calculate time until reset
            ttl = await redis_client.ttl(key)
            
            # Raise HTTP 429 Too Many Requests
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded. Try again in {ttl} seconds.",
                headers={
                    "Retry-After": str(ttl),
                    "X-RateLimit-Limit": str(max_requests),
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": str(current + ttl),
                },
            )
            
        # Add rate limit headers to response
        request.state.rate_limit_remaining = max_requests - current_count
        request.state.rate_limit_limit = max_requests
        request.state.rate_limit_reset = current + period
        
        # Return None as this is just a dependency
        return None
    
    return rate_limit_dependency


async def add_rate_limit_headers(request: Request, response):
    """
    Middleware to add rate limit headers to responses.
    """
    if hasattr(request.state, "rate_limit_remaining"):
        response.headers["X-RateLimit-Remaining"] = str(request.state.rate_limit_remaining)
    
    if hasattr(request.state, "rate_limit_limit"):
        response.headers["X-RateLimit-Limit"] = str(request.state.rate_limit_limit)
    
    if hasattr(request.state, "rate_limit_reset"):
        response.headers["X-RateLimit-Reset"] = str(request.state.rate_limit_reset) 