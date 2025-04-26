import asyncio
import json
import logging
from typing import Dict, List, Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query, HTTPException, status
from fastapi.responses import JSONResponse

from app.services.auth import get_token_from_cookie, validate_token, get_current_user_ws
from app.core.redis import get_redis_client, RedisChannel

# Configure logger
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ws", tags=["websockets"])


class ConnectionManager:
    """
    WebSocket connection manager for handling multiple client connections.
    Maintains a registry of active connections and handles broadcasting.
    """
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
        
    async def connect(self, websocket: WebSocket, client_id: str):
        """
        Add new connection to the manager.
        
        Args:
            websocket: The WebSocket connection
            client_id: Unique identifier for this client (e.g., user_id)
        """
        await websocket.accept()
        
        if client_id not in self.active_connections:
            self.active_connections[client_id] = []
        
        self.active_connections[client_id].append(websocket)
        logger.info(f"Client {client_id} connected. Active connections: {len(self.active_connections)}")
    
    def disconnect(self, websocket: WebSocket, client_id: str):
        """
        Remove a connection from the manager.
        
        Args:
            websocket: The WebSocket connection to remove
            client_id: Client identifier
        """
        if client_id in self.active_connections:
            self.active_connections[client_id].remove(websocket)
            
            # Clean up empty lists
            if not self.active_connections[client_id]:
                del self.active_connections[client_id]
            
            logger.info(f"Client {client_id} disconnected. Active connections: {len(self.active_connections)}")
    
    async def send_personal_message(self, message: str, client_id: str):
        """
        Send a message to a specific client.
        
        Args:
            message: The message to send
            client_id: Target client ID
        """
        if client_id in self.active_connections:
            for connection in self.active_connections[client_id]:
                await connection.send_text(message)
    
    async def broadcast(self, message: str):
        """
        Broadcast a message to all connected clients.
        
        Args:
            message: The message to broadcast
        """
        for client_id in list(self.active_connections.keys()):
            await self.send_personal_message(message, client_id)


# Create connection manager instance
manager = ConnectionManager()


async def subscribe_to_redis(channel: RedisChannel):
    """
    Subscribe to a Redis channel and relay messages to WebSocket clients.
    
    Args:
        channel: Redis channel to subscribe to
    """
    redis_client = await get_redis_client()
    pubsub = redis_client.pubsub()
    
    await pubsub.subscribe(channel.value)
    logger.info(f"Subscribed to Redis channel: {channel.value}")
    
    try:
        while True:
            message = await pubsub.get_message(ignore_subscribe_messages=True)
            if message and message["type"] == "message":
                data = message["data"].decode("utf-8")
                await manager.broadcast(data)
            
            # Small delay to prevent CPU spinning
            await asyncio.sleep(0.01)
    except Exception as e:
        logger.error(f"Error in Redis subscription: {str(e)}")
        await pubsub.unsubscribe(channel.value)


@router.websocket("/prices/stream")
async def websocket_prices_endpoint(
    websocket: WebSocket,
    assets: Optional[str] = Query(None)
):
    """
    WebSocket endpoint for streaming real-time price updates.
    
    Args:
        websocket: The WebSocket connection
        assets: Comma-separated list of assets to include (e.g., "GOLD,SILVER")
    """
    client_id = f"anon_{id(websocket)}"  # Anonymous client ID
    
    # Parse requested assets
    requested_assets = []
    if assets:
        requested_assets = [asset.strip().upper() for asset in assets.split(",")]
    
    try:
        # Accept the connection
        await manager.connect(websocket, client_id)
        
        # Send initial price data
        redis_client = await get_redis_client()
        current_price_data = await redis_client.get("prices:current")
        
        if current_price_data:
            await websocket.send_text(
                json.dumps({
                    "type": "price_update",
                    "data": json.loads(current_price_data)
                })
            )
        
        # Create a background task to forward Redis messages
        asyncio.create_task(subscribe_to_redis(RedisChannel.PRICE_UPDATES))
        
        # Keep connection alive and handle client messages
        while True:
            # Wait for client messages (ping/pong or commands)
            data = await websocket.receive_text()
            
            # Process client commands if needed
            try:
                command = json.loads(data)
                if "action" in command:
                    if command["action"] == "ping":
                        await websocket.send_text(json.dumps({"action": "pong"}))
            except json.JSONDecodeError:
                # Ignore invalid JSON
                pass
            
    except WebSocketDisconnect:
        manager.disconnect(websocket, client_id)
    except Exception as e:
        logger.error(f"WebSocket error: {str(e)}")
        manager.disconnect(websocket, client_id)


@router.websocket("/user/notifications")
async def websocket_user_notifications(
    websocket: WebSocket
):
    """
    Authenticated WebSocket endpoint for user-specific notifications.
    
    Requires authentication via session cookie or token.
    """
    try:
        # Get token from cookie or query param
        token = await get_token_from_cookie(websocket)
        if not token:
            await websocket.close(code=1008, reason="Not authenticated")
            return
        
        # Validate token and get user info
        user = await get_current_user_ws(websocket, token)
        if not user:
            await websocket.close(code=1008, reason="Invalid authentication")
            return
        
        client_id = f"user_{user.id}"
        
        # Accept the connection
        await manager.connect(websocket, client_id)
        
        # Subscribe to user-specific Redis channel
        user_channel = f"user:{user.id}:notifications"
        redis_client = await get_redis_client()
        pubsub = redis_client.pubsub()
        
        await pubsub.subscribe(user_channel)
        
        # Send recent notifications
        # (In a real implementation, fetch from database)
        
        # Handle the WebSocket lifecycle
        async def redis_listener():
            try:
                while True:
                    message = await pubsub.get_message(ignore_subscribe_messages=True)
                    if message and message["type"] == "message":
                        await websocket.send_text(message["data"].decode("utf-8"))
                    await asyncio.sleep(0.01)
            except Exception as e:
                logger.error(f"Redis listener error: {str(e)}")
            finally:
                await pubsub.unsubscribe(user_channel)
        
        # Start Redis listener task
        redis_task = asyncio.create_task(redis_listener())
        
        # Handle incoming messages from client
        try:
            while True:
                data = await websocket.receive_text()
                # Process client messages if needed
        except WebSocketDisconnect:
            redis_task.cancel()
            manager.disconnect(websocket, client_id)
        
    except WebSocketDisconnect:
        logger.info("WebSocket disconnected")
    except Exception as e:
        logger.error(f"WebSocket error: {str(e)}")
        await websocket.close(code=1011, reason="Server error") 