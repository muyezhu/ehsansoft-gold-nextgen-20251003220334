"""
Caching utilities for FastAPI endpoints.

This module provides functions for caching responses with Redis and setting
appropriate cache headers for CDN edge caching.
"""
import json
import time
from typing import Any, Callable, Dict, Optional, TypeVar, Union, Awaitable, cast
import inspect
from functools import wraps

from fastapi import Response
from fastapi.responses import JSONResponse

from app.core.redis import get_redis_client

# Type variables for better typing support
T = TypeVar('T')
ResponseType = TypeVar('ResponseType', bound=Response)
EndpointFunc = TypeVar('EndpointFunc', bound=Callable[..., Awaitable[Any]])

async def cache_response(
    cache_key: str,
    response_data: Any,
    expires_in: int = 5,
    include_timestamp: bool = True
) -> None:
    """
    Cache a response in Redis.
    
    Args:
        cache_key: Redis key for the cached data
        response_data: Data to cache
        expires_in: Expiration time in seconds (default: 5)
        include_timestamp: Whether to include a timestamp (default: True)
    """
    redis_client = await get_redis_client()
    
    # Prepare data with timestamp if needed
    if include_timestamp:
        cache_data = {
            "data": response_data,
            "timestamp": time.time()
        }
    else:
        cache_data = response_data
    
    # Serialize and store in Redis
    try:
        await redis_client.set(
            cache_key,
            json.dumps(cache_data),
            ex=expires_in
        )
    except Exception as e:
        # Log but don't fail if Redis caching fails
        print(f"Error caching response: {str(e)}")


async def get_cached_response(cache_key: str) -> Optional[Dict[str, Any]]:
    """
    Get a cached response from Redis.
    
    Args:
        cache_key: Redis key for the cached data
        
    Returns:
        Cached data if available, None otherwise
    """
    try:
        redis_client = await get_redis_client()
        cached_data = await redis_client.get(cache_key)
        
        if cached_data:
            return json.loads(cached_data)
        return None
    except Exception as e:
        # Log but continue if Redis fetch fails
        print(f"Error fetching cached response: {str(e)}")
        return None


def cache_endpoint(
    prefix: str,
    expire_seconds: int = 5, 
    vary_by_query: Optional[list] = None,
    add_cdn_headers: bool = True
):
    """
    Decorator for caching FastAPI endpoint responses in Redis.
    
    Also sets appropriate Cache-Control headers for CDN edge caching.
    
    Args:
        prefix: Prefix for the cache key
        expire_seconds: Expiration time in seconds (default: 5)
        vary_by_query: Query parameters to include in the cache key
        add_cdn_headers: Whether to add CDN cache headers to response
        
    Returns:
        Decorated endpoint function
    """
    def decorator(func: EndpointFunc) -> EndpointFunc:
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Extract request from kwargs or args
            request = None
            response_param = None
            
            # Inspect signature to find request and response parameters
            sig = inspect.signature(func)
            for param_name, param in sig.parameters.items():
                if param_name in kwargs:
                    if param_name == "response":
                        response_param = kwargs[param_name]
                
                # Look for request in kwargs by annotation
                if hasattr(param, "annotation") and param.annotation.__name__ == "Request":
                    if param_name in kwargs:
                        request = kwargs[param_name]
            
            # Generate cache key
            cache_key = f"{prefix}:"
            
            # Add query params to cache key if specified
            if vary_by_query and request:
                query_params = []
                for param in vary_by_query:
                    value = request.query_params.get(param)
                    if value:
                        query_params.append(f"{param}={value}")
                
                if query_params:
                    cache_key += ":" + ":".join(query_params)
            
            # Try to get from cache
            cached_data = await get_cached_response(cache_key)
            
            if cached_data:
                # Create response with cached data
                response = JSONResponse(content=cached_data["data"])
                
                # Add cache headers if requested
                if add_cdn_headers:
                    # Set cache control headers
                    response.headers["Cache-Control"] = f"public, max-age={expire_seconds}, s-maxage={expire_seconds}"
                    response.headers["X-Cache"] = "HIT"
                
                return response
            
            # Cache miss, execute the original function
            result = await func(*args, **kwargs)
            
            # Handle different response types
            if isinstance(result, Response):
                # If result is already a Response, extract the data
                response_data = result.body
                response = result
                
                try:
                    # Try to parse response body as JSON
                    response_data = json.loads(response.body)
                except:
                    # If not JSON, we can't cache it properly
                    return result
            else:
                # If result is data, convert to Response
                response_data = result
                response = JSONResponse(content=result)
            
            # Cache the response data
            await cache_response(
                cache_key=cache_key,
                response_data=response_data,
                expires_in=expire_seconds
            )
            
            # Add cache headers if requested
            if add_cdn_headers:
                # Set cache control headers
                response.headers["Cache-Control"] = f"public, max-age={expire_seconds}, s-maxage={expire_seconds}"
                response.headers["X-Cache"] = "MISS"
            
            return response
        
        return cast(EndpointFunc, wrapper)
    
    return decorator 