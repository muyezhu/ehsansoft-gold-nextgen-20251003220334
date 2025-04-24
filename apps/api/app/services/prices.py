"""
WebSocket service for streaming gold price updates.
Uses Redis Pub/Sub for real-time price distribution.
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from asyncio import sleep, create_task, CancelledError
from random import uniform
import json
import logging
from datetime import datetime
import redis.asyncio as redis
from typing import Dict, List, Optional, Any
import jwt

from app.core.config import settings
from app.core.auth import get_current_user_from_token

# Setup logging
logger = logging.getLogger(__name__)

router = APIRouter(tags=["prices"])

# In-memory connection store (would use Redis in production for distributed system)
active_connections: Dict[str, List[WebSocket]] = {}

# Redis connection pool
redis_pool = None

async def get_redis_pool():
    """Get or create Redis connection pool."""
    global redis_pool
    if redis_pool is None:
        redis_pool = redis.ConnectionPool.from_url(
            f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}",
            encoding="utf-8", 
            decode_responses=True
        )
    return redis_pool

async def get_redis_conn():
    """Get Redis connection from pool."""
    pool = await get_redis_pool()
    return redis.Redis(connection_pool=pool)

async def verify_token(token: str) -> Optional[Dict[str, Any]]:
    """Verify JWT token and return payload."""
    try:
        payload = jwt.decode(
            token, 
            settings.JWT_SECRET_KEY, 
            algorithms=[settings.JWT_ALGORITHM]
        )
        return payload
    except jwt.PyJWTError:
        return None

@router.websocket("/ws/prices")
async def prices_socket(ws: WebSocket):
    """
    WebSocket endpoint that streams real-time gold prices.
    Uses Redis Pub/Sub for price distribution.
    """
    await ws.accept()
    
    # Add connection to the appropriate channel
    channel = "prices"
    if channel not in active_connections:
        active_connections[channel] = []
    active_connections[channel].append(ws)
    
    # Start Redis pubsub connection
    redis_conn = await get_redis_conn()
    pubsub = redis_conn.pubsub()
    
    # Task to simulate price updates (in production this would be from a real data source)
    async def simulate_prices():
        """Simulate price updates and publish to Redis."""
        try:
            while True:
                # Simulate gold price data
                price_data = {
                    "xau_usd": round(uniform(2300, 2450), 2),
                    "timestamp": datetime.now().isoformat(),
                    "change_24h": round(uniform(-25, 25), 2),
                    "24h_high": round(uniform(2400, 2500), 2),
                    "24h_low": round(uniform(2200, 2300), 2),
                    "volume": round(uniform(10000, 50000), 2)
                }
                
                # Publish to Redis
                await redis_conn.publish(channel, json.dumps(price_data))
                
                # Wait before next update
                await sleep(2)
                
        except CancelledError:
            # Task was cancelled, clean up
            logger.info("Price simulation task cancelled")
        except Exception as e:
            logger.error(f"Error in price simulation: {str(e)}")
    
    # Start the simulation task
    sim_task = create_task(simulate_prices())
    
    try:
        # Subscribe to Redis channel
        await pubsub.subscribe(channel)
        
        # Listen for messages
        while True:
            message = await pubsub.get_message(ignore_subscribe_messages=True)
            if message and message["type"] == "message":
                # Forward the message to the WebSocket
                data = json.loads(message["data"])
                await ws.send_json(data)
            
            # Short wait to avoid CPU spinning
            await sleep(0.01)
            
    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    except Exception as e:
        logger.error(f"WebSocket error: {str(e)}")
    finally:
        # Clean up
        if channel in active_connections and ws in active_connections[channel]:
            active_connections[channel].remove(ws)
        
        # Unsubscribe and close Redis connection
        await pubsub.unsubscribe(channel)
        await redis_conn.close()
        
        # Cancel simulation task
        sim_task.cancel()


@router.websocket("/ws/prices/auth")
async def authenticated_prices_socket(ws: WebSocket):
    """
    Authenticated WebSocket endpoint for premium users.
    Requires a valid JWT token and uses Redis Pub/Sub.
    """
    # Wait for connection parameters (including token)
    await ws.accept()
    
    try:
        # Get authentication token from query parameters
        token = ws.query_params.get("token")
        if not token:
            # Try to get token from first message
            auth_message = await ws.receive_text()
            try:
                auth_data = json.loads(auth_message)
                token = auth_data.get("token")
            except json.JSONDecodeError:
                token = auth_message
        
        # Verify the token
        if not token or not await verify_token(token):
            await ws.close(code=4001, reason="Unauthorized")
            return
        
        # Add connection to the authenticated prices channel
        channel = "prices:premium"
        if channel not in active_connections:
            active_connections[channel] = []
        active_connections[channel].append(ws)
        
        # Connect to Redis
        redis_conn = await get_redis_conn()
        pubsub = redis_conn.pubsub()
        
        # Subscribe to the channel
        await pubsub.subscribe(channel)
        
        # Listen for messages
        while True:
            message = await pubsub.get_message(ignore_subscribe_messages=True)
            if message and message["type"] == "message":
                # Forward message to WebSocket
                data = json.loads(message["data"])
                await ws.send_json(data)
            
            # Short wait to avoid CPU spinning
            await sleep(0.01)
            
    except WebSocketDisconnect:
        logger.info("Authenticated WebSocket client disconnected")
    except Exception as e:
        logger.error(f"Authenticated WebSocket error: {str(e)}")
    finally:
        # Clean up
        if channel in active_connections and ws in active_connections[channel]:
            active_connections[channel].remove(ws)
        
        # Unsubscribe and close Redis
        await pubsub.unsubscribe(channel)
        await redis_conn.close() 