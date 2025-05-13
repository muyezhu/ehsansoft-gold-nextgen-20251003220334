"""
Rate limiting middleware for sensitive API endpoints.
"""
import time
from typing import Dict, List, Optional, Tuple, Set
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.status import HTTP_429_TOO_MANY_REQUESTS

from app.core.redis import get_redis_client
from app.core.logger import logger
from app.core.config import settings

# Define the sensitive endpoints and their rate limits
# Format: (path_prefix, methods, max_requests, period_seconds)
SENSITIVE_ENDPOINTS: List[Tuple[str, Set[str], int, int]] = [
    # Authentication endpoints - stricter limits
    ("/api/v1/auth/login", {"POST"}, 5, 300),  # 5 login attempts per 5 minutes
    ("/api/v1/auth/register", {"POST"}, 3, 3600),  # 3 registrations per hour
    ("/api/v1/auth/reset-password", {"POST"}, 3, 3600),  # 3 password resets per hour
    
    # KYC endpoints
    ("/api/v1/kyc", {"POST"}, 5, 3600),  # 5 KYC submissions per hour
    
    # Financial endpoints
    ("/api/v1/orders", {"POST"}, 20, 60),  # 20 orders per minute
    ("/api/v1/deposit", {"POST"}, 10, 300),  # 10 deposit attempts per 5 minutes
    ("/api/v1/withdraw", {"POST"}, 5, 300),  # 5 withdrawal attempts per 5 minutes
    
    # Admin endpoints - very strict
    ("/api/v1/admin", {"GET", "POST", "PUT", "DELETE"}, 100, 60),  # 100 admin requests per minute
]

class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Middleware to apply rate limiting to sensitive endpoints.
    Uses Redis to track request counts.
    """
    
    async def dispatch(self, request: Request, call_next) -> Response:
        """
        Process the request and apply rate limiting if needed.
        """
        # Skip rate limiting in development if configured
        if settings.DEBUG and getattr(settings, "DISABLE_RATE_LIMIT", False):
            return await call_next(request)
        
        # Check if the endpoint is rate-limited
        rate_limit_info = self._get_rate_limit_info(request)
        
        if rate_limit_info:
            path_prefix, methods, max_requests, period = rate_limit_info
            
            # Get client identity - use a combination of IP and user ID if available
            client_id = self._get_client_id(request)
            
            # Check if the client has exceeded their rate limit
            is_limited, headers = await self._check_rate_limit(
                client_id=client_id,
                path=path_prefix,
                max_requests=max_requests,
                period=period
            )
            
            if is_limited:
                # Log the rate limit violation
                logger.warning(
                    f"Rate limit exceeded for {path_prefix}",
                    extra={
                        "client_id": client_id,
                        "method": request.method,
                        "path": request.url.path,
                    }
                )
                
                # Return 429 Too Many Requests
                response = Response(
                    content={"detail": "Rate limit exceeded. Try again later."},
                    status_code=HTTP_429_TOO_MANY_REQUESTS,
                    headers=headers,
                )
                return response
        
        # Process the request normally
        response = await call_next(request)
        
        # If we had rate limit info, add headers to the response
        if rate_limit_info and headers:
            for key, value in headers.items():
                response.headers[key] = value
        
        return response
    
    def _get_rate_limit_info(self, request: Request) -> Optional[Tuple[str, Set[str], int, int]]:
        """
        Check if the request path matches any of the rate-limited endpoints.
        
        Returns:
            Tuple of (path_prefix, methods, max_requests, period) if matched, None otherwise
        """
        path = request.url.path
        method = request.method
        
        for path_prefix, methods, max_requests, period in SENSITIVE_ENDPOINTS:
            if path.startswith(path_prefix) and method in methods:
                return (path_prefix, methods, max_requests, period)
        
        return None
    
    def _get_client_id(self, request: Request) -> str:
        """
        Get a unique identifier for the client.
        Uses a combination of IP address and user ID if available.
        """
        # Get IP address
        ip = self._get_client_ip(request)
        
        # Try to get user ID from session if authenticated
        user_id = "anonymous"
        if hasattr(request.state, "user") and hasattr(request.state.user, "id"):
            user_id = str(request.state.user.id)
        
        return f"{ip}:{user_id}"
    
    def _get_client_ip(self, request: Request) -> str:
        """
        Extract the client IP address from the request.
        Handle X-Forwarded-For and other proxy headers.
        """
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            # Get the first IP in the chain, which is the client's
            return forwarded.split(",")[0].strip()
        
        # Fallback to direct client connection
        return request.client.host if request.client else "unknown"
    
    async def _check_rate_limit(
        self, 
        client_id: str, 
        path: str, 
        max_requests: int, 
        period: int
    ) -> Tuple[bool, Dict[str, str]]:
        """
        Check if the client has exceeded the rate limit.
        
        Returns:
            Tuple of (is_limited, headers) where is_limited is a boolean
            indicating if the client has exceeded their rate limit.
        """
        # Create a key for Redis
        key = f"ratelimit:{client_id}:{path}"
        
        # Get current timestamp
        current_time = int(time.time())
        
        try:
            # Get Redis client
            redis = await get_redis_client()
            
            # Use a pipeline for atomic operations
            async with redis.pipeline() as pipe:
                # Get the current count
                pipe.get(key)
                
                # Increment the counter
                pipe.incr(key)
                
                # Set expiration if it's a new key
                pipe.expire(key, period)
                
                # Execute the pipeline
                result = await pipe.execute()
                
            # Parse the results
            count = int(result[0] or 0) + 1  # Add 1 for the current request
            ttl = await redis.ttl(key)
            
            # Prepare headers
            headers = {
                "X-RateLimit-Limit": str(max_requests),
                "X-RateLimit-Remaining": str(max(0, max_requests - count)),
                "X-RateLimit-Reset": str(current_time + ttl),
            }
            
            # Check if rate limit exceeded
            if count > max_requests:
                headers["Retry-After"] = str(ttl)
                return True, headers
            
            return False, headers
            
        except Exception as e:
            # If Redis fails, log the error but allow the request to proceed
            logger.error(f"Rate limit check failed: {str(e)}")
            return False, {} 