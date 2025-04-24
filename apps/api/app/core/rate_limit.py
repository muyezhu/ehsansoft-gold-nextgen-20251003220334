"""
Rate limiting middleware for FastAPI
"""
import time
from fastapi import HTTPException, Request
from functools import wraps
from typing import Dict, List, Callable, Optional
import asyncio

# In-memory store for rate limiting
# In production, this should be replaced with Redis
class RateLimitStore:
    def __init__(self):
        self.requests: Dict[str, List[float]] = {}
        self._lock = asyncio.Lock()
    
    async def add_request(self, key: str, timestamp: float) -> None:
        async with self._lock:
            if key not in self.requests:
                self.requests[key] = []
            self.requests[key].append(timestamp)
    
    async def clean_old_requests(self, key: str, expiry: float) -> None:
        """Remove requests older than expiry time"""
        async with self._lock:
            if key in self.requests:
                self.requests[key] = [t for t in self.requests[key] if t > expiry]
    
    async def get_request_count(self, key: str) -> int:
        async with self._lock:
            return len(self.requests.get(key, []))


# Singleton instance of rate limit store
_store = RateLimitStore()

def rate_limit(max_requests: int, period: int, key_func: Optional[Callable[[Request], str]] = None):
    """
    Rate limiting dependency for FastAPI endpoints
    
    Args:
        max_requests: Maximum number of requests allowed in the period
        period: Time period in seconds
        key_func: Function to generate a key from the request, defaults to IP address
    
    Returns:
        Dependency function for FastAPI
    """
    
    async def _rate_limit(request: Request):
        # Generate key (default to client IP)
        if key_func:
            key = key_func(request)
        else:
            key = request.client.host
            
        # Add some context to the key to separate different rate limit rules
        key = f"{key}:{max_requests}:{period}"
        
        # Current time
        now = time.time()
        
        # Clean old requests
        expiry = now - period
        await _store.clean_old_requests(key, expiry)
        
        # Check if rate limit is exceeded
        request_count = await _store.get_request_count(key)
        if request_count >= max_requests:
            retry_after = int(period - (now - expiry))
            headers = {"Retry-After": str(retry_after)}
            raise HTTPException(
                status_code=429, 
                detail=f"Rate limit exceeded. Try again in {retry_after} seconds.",
                headers=headers
            )
        
        # Add current request
        await _store.add_request(key, now)
        
        return None
    
    return _rate_limit 