"""
WebSocket manager for real-time data streaming.
Handles WebSocket connections and Redis pub/sub integration.
"""
import asyncio
import json
import logging
import os
import socket
import time
from typing import Dict, List, Optional, Union, Any, Set

from fastapi import WebSocket, WebSocketDisconnect
from redis.asyncio.client import PubSub

from app.core.redis import get_redis_client, RedisChannel

# Configure logger
logger = logging.getLogger(__name__)


class WebSocketManager:
    """
    Manages WebSocket connections for real-time data streaming.
    Handles subscription to Redis channels and message forwarding.
    """
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
        self.user_connections: Dict[str, Set[WebSocket]] = {}
        self.pubsub: Optional[PubSub] = None
        self.background_task: Optional[asyncio.Task] = None
        self.metrics_task: Optional[asyncio.Task] = None
        self.is_running: bool = False
        
        # Get unique instance ID for this server (for scaling metrics)
        self.instance_id = os.environ.get("INSTANCE_ID", f"api-{socket.gethostname()}")
        logger.info(f"WebSocketManager initialized with instance_id: {self.instance_id}")

    async def connect(self, websocket: WebSocket, client_id: str, channel: str, user_id: Optional[str] = None):
        """
        Accept a WebSocket connection and add it to the active connections.
        
        Args:
            websocket: The WebSocket connection
            client_id: A unique identifier for the client
            channel: The Redis channel to subscribe to
            user_id: Optional user identifier for user-specific messages
        """
        try:
            await websocket.accept()
            
            # Store connection in channel registry
            if channel not in self.active_connections:
                self.active_connections[channel] = []
            self.active_connections[channel].append(websocket)
            
            # If user_id provided, store in user registry
            if user_id:
                if user_id not in self.user_connections:
                    self.user_connections[user_id] = set()
                self.user_connections[user_id].add(websocket)
            
            # Store client data in websocket state
            websocket.state.client_id = client_id
            websocket.state.channel = channel
            websocket.state.user_id = user_id
            websocket.state.is_connected = True
            websocket.state.connected_at = time.time()
            
            # Start the background task if it's not running
            if not self.is_running:
                self.start_background_task()
            
            # Subscribe to channel if we have a pubsub
            if self.pubsub:
                await self.pubsub.subscribe(channel)
                # If this is a user-specific connection, also subscribe to user channel
                if user_id:
                    user_channel = await RedisChannel.get_user_channel(user_id)
                    await self.pubsub.subscribe(user_channel)
            
            # Log connection and report metrics
            logger.info(f"Client {client_id} connected to channel {channel} on instance {self.instance_id}")
            await self.update_metrics()
            
            # Send welcome message
            await self.send_message(
                {
                    "type": "connection", 
                    "status": "connected", 
                    "channel": channel,
                    "server_id": self.instance_id
                }, 
                websocket
            )
            
            return True
        except Exception as e:
            logger.error(f"Error connecting client {client_id}: {str(e)}")
            return False

    async def disconnect(self, websocket: WebSocket):
        """
        Remove a WebSocket connection from the active connections.
        
        Args:
            websocket: The WebSocket connection to remove
        """
        try:
            # Get channel and user_id from websocket state
            channel = getattr(websocket.state, "channel", None)
            user_id = getattr(websocket.state, "user_id", None)
            
            # Remove from channel registry
            if channel and channel in self.active_connections:
                if websocket in self.active_connections[channel]:
                    self.active_connections[channel].remove(websocket)
                
                # If no more connections for this channel, remove it and unsubscribe
                if not self.active_connections[channel]:
                    del self.active_connections[channel]
                    if self.pubsub:
                        await self.pubsub.unsubscribe(channel)
            
            # Remove from user registry
            if user_id and user_id in self.user_connections:
                if websocket in self.user_connections[user_id]:
                    self.user_connections[user_id].remove(websocket)
                
                # If no more connections for this user, remove it and unsubscribe
                if not self.user_connections[user_id]:
                    del self.user_connections[user_id]
                    if self.pubsub:
                        user_channel = await RedisChannel.get_user_channel(user_id)
                        await self.pubsub.unsubscribe(user_channel)
            
            # Mark as disconnected
            websocket.state.is_connected = False
            
            # If no more active connections, stop the background task
            if not self.active_connections and not self.user_connections:
                await self.stop_background_task()
            
            # Update metrics after disconnect
            await self.update_metrics()
            
            logger.info(f"Client disconnected from channel {channel}")
        except Exception as e:
            logger.error(f"Error disconnecting client: {str(e)}")

    async def send_message(self, message: Union[str, Dict[str, Any]], websocket: WebSocket):
        """
        Send a message to a specific WebSocket connection.
        
        Args:
            message: The message to send
            websocket: The WebSocket connection to send to
        """
        try:
            if isinstance(message, dict):
                message = json.dumps(message)
            await websocket.send_text(message)
            
            # Record message delivery metrics
            channel = getattr(websocket.state, "channel", "unknown")
            await self.record_message_received(channel)
            
            return True
        except WebSocketDisconnect:
            await self.disconnect(websocket)
            return False
        except Exception as e:
            logger.error(f"Error sending message: {str(e)}")
            await self.disconnect(websocket)
            return False

    async def broadcast_to_channel(self, message: Union[str, Dict[str, Any]], channel: str):
        """
        Broadcast a message to all WebSocket connections for a specific channel.
        
        Args:
            message: The message to broadcast
            channel: The channel to broadcast to
        """
        if channel not in self.active_connections:
            return 0
        
        if isinstance(message, dict):
            message = json.dumps(message)
        
        sent_count = 0
        disconnected = []
        
        for websocket in self.active_connections[channel]:
            try:
                await websocket.send_text(message)
                sent_count += 1
                await self.record_message_received(channel)
            except WebSocketDisconnect:
                disconnected.append(websocket)
            except Exception as e:
                logger.error(f"Error in broadcast: {str(e)}")
                disconnected.append(websocket)
        
        # Clean up disconnected WebSockets
        for websocket in disconnected:
            await self.disconnect(websocket)
        
        return sent_count

    async def broadcast_to_user(self, message: Union[str, Dict[str, Any]], user_id: str):
        """
        Broadcast a message to all WebSocket connections for a specific user.
        
        Args:
            message: The message to broadcast
            user_id: The user ID to broadcast to
        """
        if user_id not in self.user_connections:
            return 0
        
        if isinstance(message, dict):
            message = json.dumps(message)
        
        sent_count = 0
        disconnected = []
        
        for websocket in self.user_connections[user_id]:
            try:
                await websocket.send_text(message)
                sent_count += 1
                
                # Record metrics
                channel = getattr(websocket.state, "channel", "user_channel")
                await self.record_message_received(channel)
            except WebSocketDisconnect:
                disconnected.append(websocket)
            except Exception as e:
                logger.error(f"Error in user broadcast: {str(e)}")
                disconnected.append(websocket)
        
        # Clean up disconnected WebSockets
        for websocket in disconnected:
            await self.disconnect(websocket)
        
        return sent_count

    def start_background_task(self):
        """Start the background task for Redis message listening."""
        if not self.is_running and not self.background_task:
            self.background_task = asyncio.create_task(self.listen_for_redis_messages())
            self.is_running = True
            
            # Also start the metrics reporting task
            if not self.metrics_task:
                self.metrics_task = asyncio.create_task(self.report_metrics())
                
            logger.info("Started WebSocket background tasks")

    async def stop_background_task(self):
        """Stop the background task for Redis message listening."""
        if self.background_task and not self.background_task.done():
            self.background_task.cancel()
            try:
                await self.background_task
            except asyncio.CancelledError:
                pass
            self.background_task = None
        
        if self.metrics_task and not self.metrics_task.done():
            self.metrics_task.cancel()
            try:
                await self.metrics_task
            except asyncio.CancelledError:
                pass
            self.metrics_task = None
        
        if self.pubsub:
            await self.pubsub.unsubscribe()
            await self.pubsub.close()
            self.pubsub = None
        
        self.is_running = False
        logger.info("Stopped WebSocket background tasks")

    async def listen_for_redis_messages(self):
        """
        Background task that listens for Redis pub/sub messages and broadcasts them to WebSockets.
        """
        try:
            # Get Redis client
            redis_client = await get_redis_client()
            
            # Create pubsub if it doesn't exist
            if self.pubsub is None:
                self.pubsub = redis_client.pubsub()
            
            # Subscribe to all active channels
            channels = list(self.active_connections.keys())
            if channels:
                await self.pubsub.subscribe(*channels)
            
            # Subscribe to all user channels
            for user_id in self.user_connections:
                user_channel = await RedisChannel.get_user_channel(user_id)
                await self.pubsub.subscribe(user_channel)
            
            logger.info(f"Subscribed to {len(channels)} channels on instance {self.instance_id}")
            
            # Listen for messages
            while True:
                message = await self.pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
                if message is not None:
                    channel = message.get("channel")
                    data = message.get("data")
                    
                    # Process the message based on its type
                    if isinstance(data, str):
                        try:
                            # Try to parse as JSON
                            json_data = json.loads(data)
                            
                            # Add metadata about the source
                            if isinstance(json_data, dict):
                                # Only add if not already present (prevent duplicates on re-broadcasts)
                                if "server_id" not in json_data:
                                    json_data["server_id"] = self.instance_id
                                if "timestamp" not in json_data:
                                    json_data["timestamp"] = time.time()
                            
                            # Check if this is a user-specific channel
                            if channel.startswith("user:") and channel.endswith(":notifications"):
                                # Extract user_id from channel name
                                user_id = channel.split(":")[1]
                                await self.broadcast_to_user(json_data, user_id)
                            else:
                                # Broadcast to channel
                                await self.broadcast_to_channel(json_data, channel)
                        except json.JSONDecodeError:
                            # If not JSON, broadcast as string
                            if channel.startswith("user:") and channel.endswith(":notifications"):
                                user_id = channel.split(":")[1]
                                await self.broadcast_to_user(data, user_id)
                            else:
                                await self.broadcast_to_channel(data, channel)
                
                # Sleep a little to prevent CPU overuse
                await asyncio.sleep(0.01)
                
                # Periodically check if we need to resubscribe to any channels
                # This will happen automatically in the next loop iteration
        
        except asyncio.CancelledError:
            # Task was cancelled, clean up
            logger.info("WebSocket listener task cancelled")
            if self.pubsub:
                await self.pubsub.unsubscribe()
                await self.pubsub.close()
                self.pubsub = None
        
        except Exception as e:
            # Log the error 
            logger.error(f"Error in WebSocket listener: {str(e)}")
            if self.pubsub:
                await self.pubsub.unsubscribe()
                await self.pubsub.close()
                self.pubsub = None
            
            # Mark as not running
            self.is_running = False
            
            # Restart after a delay if we still have connections
            await asyncio.sleep(5)
            if self.active_connections or self.user_connections:
                self.start_background_task()

    async def update_metrics(self):
        """Update WebSocket connection metrics in Redis."""
        try:
            redis_client = await get_redis_client()
            
            # Prepare metrics data
            metrics = {
                "connections": {channel: len(conns) for channel, conns in self.active_connections.items()},
                "users": len(self.user_connections),
                "updated_at": time.time()
            }
            
            # Store metrics in Redis with instance ID
            key = f"ws:metrics:instance:{self.instance_id}"
            await redis_client.set(key, json.dumps(metrics), ex=60)  # Expire after 60s
            
        except Exception as e:
            logger.error(f"Error updating metrics: {str(e)}")

    async def record_message_published(self, channel: str):
        """Record a message published to a channel in Redis metrics."""
        try:
            redis_client = await get_redis_client()
            
            # Increment message counter
            key = f"ws:metrics:channel:{channel}"
            
            # Get existing data or create new
            data = await redis_client.get(key)
            if data:
                metrics = json.loads(data)
                metrics["messages_published"] = metrics.get("messages_published", 0) + 1
                metrics["updated_at"] = time.time()
            else:
                metrics = {"messages_published": 1, "updated_at": time.time()}
            
            # Store updated metrics
            await redis_client.set(key, json.dumps(metrics), ex=3600)  # Expire after 1 hour
            
        except Exception as e:
            logger.error(f"Error recording message published: {str(e)}")

    async def record_message_received(self, channel: str):
        """Record a message received by a client in Redis metrics."""
        try:
            redis_client = await get_redis_client()
            
            # Get instance metrics key
            key = f"ws:metrics:instance:{self.instance_id}"
            
            # Get existing data or create new
            data = await redis_client.get(key)
            if data:
                metrics = json.loads(data)
                if "messages_received" not in metrics:
                    metrics["messages_received"] = {}
                
                metrics["messages_received"][channel] = metrics["messages_received"].get(channel, 0) + 1
                metrics["updated_at"] = time.time()
            else:
                metrics = {
                    "connections": {channel: len(self.active_connections.get(channel, []))},
                    "messages_received": {channel: 1},
                    "updated_at": time.time()
                }
            
            # Store updated metrics
            await redis_client.set(key, json.dumps(metrics), ex=60)  # Expire after 60s
            
        except Exception as e:
            logger.error(f"Error recording message received: {str(e)}")

    async def report_metrics(self):
        """Background task to periodically report metrics to Redis."""
        try:
            while True:
                await self.update_metrics()
                await asyncio.sleep(10)  # Update every 10 seconds
        except asyncio.CancelledError:
            logger.info("Metrics reporting task cancelled")
        except Exception as e:
            logger.error(f"Error in metrics reporting: {str(e)}")
            # Restart the task after a delay
            await asyncio.sleep(5)
            self.metrics_task = asyncio.create_task(self.report_metrics())


# Create a single instance of the WebSocket manager to be used across the application
websocket_manager = WebSocketManager() 