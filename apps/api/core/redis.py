"""
Redis client for MelliGold NextGen application.
Provides connection pooling and helper methods for rate limiting.
"""
import asyncio
from datetime import datetime
from typing import Optional, List, Dict, Any, Union

import redis.asyncio as redis
from fastapi import Request, Response
from pydantic import BaseModel
from redis.asyncio.connection import ConnectionPool
from redis.asyncio.client import Redis
from redis.exceptions import RedisError

from core.config import settings
from core.logger import get_logger

logger = get_logger(__name__)


class RateLimitConfig(BaseModel):
    """Configuration for rate limiting."""
    requests_per_minute: int = 60
    requests_per_hour: int = 1000
    requests_per_day: int = 10000
    burst_limit: int = 10
    key_prefix: str = "ratelimit"
    trusted_ips: List[str] = []
    admin_exempt: bool = True


class RedisClient:
    """Redis client for MelliGold NextGen application with connection pooling."""
    _pool: Optional[ConnectionPool] = None
    _client: Optional[Redis] = None
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(RedisClient, cls).__new__(cls)
            cls._instance._initialized = False
        return cls._instance
    
    async def initialize(self) -> None:
        """Initialize Redis connection pool."""
        if self._initialized:
            return
            
        try:
            logger.info("Initializing Redis connection pool")
            self._pool = redis.ConnectionPool(
                host=settings.REDIS_HOST,
                port=settings.REDIS_PORT,
                db=settings.REDIS_DB,
                password=settings.REDIS_PASSWORD,
                decode_responses=True,
                max_connections=settings.REDIS_MAX_CONNECTIONS,
                health_check_interval=30,
            )
            self._client = redis.Redis(connection_pool=self._pool)
            await self._client.ping()
            logger.info("Redis connection established successfully")
            self._initialized = True
        except RedisError as e:
            logger.error(f"Failed to initialize Redis: {str(e)}")
            raise
    
    async def close(self) -> None:
        """Close Redis connection pool."""
        if self._pool:
            logger.info("Closing Redis connection pool")
            await self._pool.disconnect()
            self._pool = None
            self._client = None
            self._initialized = False
    
    @property
    def client(self) -> Redis:
        """Get Redis client instance."""
        if not self._initialized or self._client is None:
            raise RuntimeError("Redis client not initialized. Call initialize() first.")
        return self._client
    
    async def is_rate_limited(
        self, 
        key: str, 
        rate_limit_config: RateLimitConfig,
        window_size_seconds: int = 60
    ) -> tuple[bool, int, int]:
        """
        Check if a key is rate limited using a sliding window algorithm.
        
        Args:
            key: The key to check rate limiting for (usually ip or user_id)
            rate_limit_config: Rate limiting configuration
            window_size_seconds: The time window in seconds to check (default: 60 seconds)
            
        Returns:
            Tuple of (is_limited, current_count, limit)
        """
        # Create a sliding window key
        current_time = datetime.now().timestamp()
        window_key = f"{rate_limit_config.key_prefix}:{key}:{window_size_seconds}"
        
        # Use a pipeline for atomic operations
        pipe = self.client.pipeline()
        
        # Remove counts older than the window
        pipe.zremrangebyscore(window_key, 0, current_time - window_size_seconds)
        
        # Add current request with timestamp as score
        pipe.zadd(window_key, {str(current_time): 1})
        
        # Get the total count in the current window
        pipe.zcard(window_key)
        
        # Set expiration on the sorted set
        pipe.expire(window_key, window_size_seconds * 2)
        
        # Execute pipeline
        results = await pipe.execute()
        current_count = results[2]
        
        # Determine the limit based on window size
        if window_size_seconds == 60:
            limit = rate_limit_config.requests_per_minute
        elif window_size_seconds == 3600:
            limit = rate_limit_config.requests_per_hour
        elif window_size_seconds == 86400:
            limit = rate_limit_config.requests_per_day
        else:
            limit = rate_limit_config.requests_per_minute
        
        # Check if the request should be limited
        is_limited = current_count > limit
        
        if is_limited:
            logger.warning(f"Rate limit exceeded for {key}: {current_count}/{limit} requests in {window_size_seconds}s window")
        
        return is_limited, current_count, limit
        
    async def clear_rate_limits(self, key: str) -> None:
        """Clear all rate limits for a specific key."""
        pattern = f"ratelimit:{key}:*"
        keys_to_delete = []
        
        # Find all keys matching the pattern
        cursor = "0"
        while cursor != 0:
            cursor, keys = await self.client.scan(cursor=cursor, match=pattern, count=100)
            if keys:
                keys_to_delete.extend(keys)
            
            if cursor == "0" or not cursor:
                break
        
        # Delete the matched keys
        if keys_to_delete:
            await self.client.delete(*keys_to_delete)
            logger.info(f"Cleared {len(keys_to_delete)} rate limit keys for {key}")
    
    async def get_health(self) -> dict:
        """Get Redis health status."""
        health = {
            "status": "unhealthy",
            "latency_ms": None,
            "connected": False,
            "details": {}
        }
        
        try:
            start_time = asyncio.get_event_loop().time()
            await self.client.ping()
            end_time = asyncio.get_event_loop().time()
            
            latency_ms = round((end_time - start_time) * 1000, 2)
            info = await self.client.info()
            
            health.update({
                "status": "healthy",
                "latency_ms": latency_ms,
                "connected": True,
                "details": {
                    "version": info.get("redis_version", "unknown"),
                    "used_memory": info.get("used_memory_human", "unknown"),
                    "connected_clients": info.get("connected_clients", "unknown"),
                    "uptime_days": round(int(info.get("uptime_in_seconds", 0)) / 86400, 1)
                }
            })
        except Exception as e:
            health["details"]["error"] = str(e)
            logger.error(f"Redis health check failed: {str(e)}")
            
        return health


# Global Redis client instance
redis_client = RedisClient()


async def get_redis_client() -> RedisClient:
    """Get or initialize Redis client."""
    if not redis_client._initialized:
        await redis_client.initialize()
    return redis_client 