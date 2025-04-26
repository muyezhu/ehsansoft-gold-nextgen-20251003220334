"""
Rate limiting middleware for FastAPI application.
Uses Redis sliding window algorithm to implement rate limiting.
"""
from typing import Optional, Callable, Dict
import time
from fastapi import Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp

from core.redis import RateLimitConfig, get_redis_client
from core.logger import get_logger

logger = get_logger(__name__)


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Middleware for rate limiting API requests using Redis.
    Implements a sliding window algorithm for accurate rate limiting.
    """
    
    def __init__(
        self, 
        app: ASGIApp, 
        config: Optional[RateLimitConfig] = None,
        exclude_paths: Optional[list[str]] = None,
        rate_limit_key_func: Optional[Callable[[Request], str]] = None,
        is_exempt_func: Optional[Callable[[Request], bool]] = None,
    ):
        """
        Initialize rate limit middleware.
        
        Args:
            app: The ASGI application
            config: Rate limit configuration
            exclude_paths: List of paths to exclude from rate limiting
            rate_limit_key_func: Function to generate the rate limit key from a request
            is_exempt_func: Function to determine if a request is exempt from rate limiting
        """
        super().__init__(app)
        self.config = config or RateLimitConfig()
        self.exclude_paths = exclude_paths or [
            "/docs", 
            "/redoc", 
            "/openapi.json", 
            "/metrics", 
            "/health",
        ]
        self.rate_limit_key_func = rate_limit_key_func or self._default_rate_limit_key
        self.is_exempt_func = is_exempt_func or self._default_is_exempt
        
    async def dispatch(self, request: Request, call_next) -> Response:
        """Process the request through rate limiting middleware."""
        # Skip rate limiting for excluded paths
        if self._should_skip_rate_limiting(request):
            return await call_next(request)
        
        # Check if request is exempt from rate limiting
        if await self.is_exempt_func(request):
            return await call_next(request)
        
        # Get rate limit key for this request
        rate_limit_key = await self.rate_limit_key_func(request)
        
        # Get Redis client
        redis_client = await get_redis_client()
        
        # Check rate limiting for different time windows
        for window in [60, 3600, 86400]:  # 1 minute, 1 hour, 1 day
            is_limited, current, limit = await redis_client.is_rate_limited(
                rate_limit_key,
                self.config,
                window_size_seconds=window
            )
            
            if is_limited:
                # Calculate retry-after value
                retry_after = self._calculate_retry_after(window)
                
                # Return rate limit exceeded response
                return self._create_rate_limit_response(current, limit, retry_after)
        
        # Process the request if not rate limited
        start_time = time.time()
        response = await call_next(request)
        process_time = time.time() - start_time
        
        # Add rate limit headers to the response
        self._add_rate_limit_headers(response, current, limit)
        
        # Add request timing header
        response.headers["X-Process-Time"] = str(process_time)
        
        return response
    
    def _should_skip_rate_limiting(self, request: Request) -> bool:
        """Check if rate limiting should be skipped for this path."""
        path = request.url.path
        return any(path.startswith(excluded) for excluded in self.exclude_paths)
    
    async def _default_rate_limit_key(self, request: Request) -> str:
        """
        Default function to generate rate limit key from request.
        Uses IP address or user ID if authenticated.
        """
        # Try to get user ID from request state if user is authenticated
        user_id = getattr(request.state, "user_id", None)
        if user_id:
            return f"user:{user_id}"
        
        # Fall back to client IP address
        client_ip = self._get_client_ip(request)
        return f"ip:{client_ip}"
    
    async def _default_is_exempt(self, request: Request) -> bool:
        """
        Default function to determine if a request is exempt from rate limiting.
        Exempts trusted IPs and admin users if configured to do so.
        """
        # Check if client IP is in trusted IPs list
        client_ip = self._get_client_ip(request)
        if client_ip in self.config.trusted_ips:
            return True
        
        # Check if user is admin and admins are exempt
        if self.config.admin_exempt:
            is_admin = getattr(request.state, "is_admin", False)
            if is_admin:
                return True
        
        return False
    
    def _get_client_ip(self, request: Request) -> str:
        """Get client IP address from request headers or client host."""
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            # Get the first IP in case of multiple proxies
            return forwarded.split(",")[0].strip()
        
        return request.client.host if request.client else "unknown"
    
    def _calculate_retry_after(self, window_size: int) -> int:
        """Calculate retry-after value in seconds."""
        if window_size == 60:
            return 60  # Retry after 1 minute
        elif window_size == 3600:
            return 300  # Retry after 5 minutes
        else:
            return 3600  # Retry after 1 hour
    
    def _create_rate_limit_response(self, current: int, limit: int, retry_after: int) -> Response:
        """Create JSON response for rate limit exceeded."""
        response = JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={
                "error": "Rate limit exceeded",
                "detail": f"Request rate limit reached: {current}/{limit}",
                "retry_after_seconds": retry_after
            }
        )
        
        # Add standard rate limit headers
        self._add_rate_limit_headers(response, current, limit)
        response.headers["Retry-After"] = str(retry_after)
        
        return response
    
    def _add_rate_limit_headers(self, response: Response, current: int, limit: int) -> None:
        """Add rate limit headers to response."""
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(max(0, limit - current))
        response.headers["X-RateLimit-Reset"] = str(int(time.time() + 60))  # Reset in 60 seconds 