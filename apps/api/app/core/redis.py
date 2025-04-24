"""
Redis client module for the application.
Provides centralized Redis connection management.
"""
import logging
from typing import Optional

import redis.asyncio as redis
from fastapi import FastAPI

from app.core.config import settings

# Configure logger
logger = logging.getLogger(__name__)

# Global Redis client instance
_redis_client: Optional[redis.Redis] = None


async def get_redis_client() -> redis.Redis:
    """
    Get the Redis client instance.
    Creates a new connection if one doesn't exist.
    """
    global _redis_client
    
    if _redis_client is None:
        logger.info("Creating new Redis connection")
        _redis_client = redis.Redis(
            host=settings.REDIS_HOST,
            port=settings.REDIS_PORT,
            db=settings.REDIS_DB,
            password=settings.REDIS_PASSWORD,
            decode_responses=True,
            encoding="utf-8",
            socket_timeout=5.0,
            socket_connect_timeout=5.0,
            socket_keepalive=True,
            health_check_interval=30,
        )
    
    return _redis_client


async def close_redis_connection() -> None:
    """
    Close the Redis connection.
    Should be called during application shutdown.
    """
    global _redis_client
    
    if _redis_client is not None:
        logger.info("Closing Redis connection")
        await _redis_client.close()
        _redis_client = None


def setup_redis(app: FastAPI) -> None:
    """
    Set up Redis connection for the FastAPI application.
    This should be called during application startup.
    """
    app.state.redis_client = None
    
    @app.on_event("startup")
    async def connect_to_redis() -> None:
        app.state.redis_client = await get_redis_client()
        logger.info("Redis connection established")
    
    @app.on_event("shutdown")
    async def disconnect_from_redis() -> None:
        await close_redis_connection()
        logger.info("Redis connection closed")


async def publish_message(channel: str, message: str) -> int:
    """
    Publish a message to a Redis channel.
    
    Args:
        channel: The channel name to publish to
        message: The message to publish
        
    Returns:
        Number of clients that received the message
    """
    client = await get_redis_client()
    return await client.publish(channel, message)


class RedisChannel:
    """Class for handling Redis pub/sub channels."""
    
    # Channel name constants
    PRICE_UPDATES = "price_updates"
    USER_NOTIFICATIONS = "user_notifications"
    SYSTEM_EVENTS = "system_events"
    ORDER_UPDATES = "order_updates"
    
    @classmethod
    async def get_user_channel(cls, user_id: str) -> str:
        """
        Get a user-specific channel name.
        
        Args:
            user_id: The user's unique identifier
            
        Returns:
            The channel name for the specific user
        """
        return f"user:{user_id}:notifications" 