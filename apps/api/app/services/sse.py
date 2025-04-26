"""
Server-Sent Events (SSE) service for real-time updates.
Provides functionality for publishing events and creating SSE endpoints.
"""
import asyncio
import json
import logging
from typing import Dict, Any, List, Optional, Callable, AsyncIterable
from datetime import datetime
from fastapi import Request, HTTPException
from starlette.responses import StreamingResponse
import uuid

# Configure logger
logger = logging.getLogger(__name__)


class SSEManager:
    """Manager for Server-Sent Events connections and broadcasting"""
    
    def __init__(self):
        # For each channel, store a dict of client_id -> queue
        self._channels: Dict[str, Dict[str, asyncio.Queue]] = {}
        # Track active connections
        self._active_connections: Dict[str, Dict[str, datetime]] = {}
    
    async def publish(self, channel: str, event: str, data: Any) -> int:
        """
        Publish an event to all clients subscribed to a channel.
        
        Args:
            channel: Channel to publish to
            event: Event name/type
            data: Data to send (will be JSON serialized)
            
        Returns:
            Number of clients the event was sent to
        """
        if channel not in self._channels:
            return 0
        
        # Serialize data
        serialized_data = json.dumps(data)
        sent_count = 0
        
        # Format the SSE message
        message = f"event: {event}\ndata: {serialized_data}\n\n"
        
        # Send to all clients in the channel
        clients_to_remove = []
        for client_id, queue in self._channels[channel].items():
            try:
                await queue.put(message)
                sent_count += 1
            except Exception as e:
                logger.error(f"Error publishing to client {client_id}: {str(e)}")
                clients_to_remove.append(client_id)
        
        # Clean up any failed clients
        for client_id in clients_to_remove:
            self._remove_client(channel, client_id)
        
        return sent_count
    
    async def subscribe(
        self, 
        request: Request, 
        channel: str,
        client_id: Optional[str] = None
    ) -> StreamingResponse:
        """
        Subscribe a client to a channel and return a streaming response.
        
        Args:
            request: FastAPI request object
            channel: Channel to subscribe to
            client_id: Optional client ID (generated if not provided)
            
        Returns:
            StreamingResponse for SSE
        """
        if client_id is None:
            client_id = str(uuid.uuid4())
        
        # Create channel if it doesn't exist
        if channel not in self._channels:
            self._channels[channel] = {}
            self._active_connections[channel] = {}
        
        # Create queue for this client
        queue = asyncio.Queue()
        self._channels[channel][client_id] = queue
        self._active_connections[channel][client_id] = datetime.utcnow()
        
        # Send initial message
        await queue.put(f"event: connected\ndata: {json.dumps({'client_id': client_id})}\n\n")
        
        logger.info(f"Client {client_id} subscribed to channel {channel}")
        
        # Create SSE streaming response
        return StreamingResponse(
            self._event_generator(request, channel, client_id, queue),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",  # For Nginx
                "Access-Control-Allow-Origin": "*",  # CORS
            }
        )
    
    async def _event_generator(
        self, 
        request: Request, 
        channel: str, 
        client_id: str, 
        queue: asyncio.Queue
    ) -> AsyncIterable[str]:
        """
        Generate SSE events for a client.
        
        Args:
            request: FastAPI request object
            channel: Channel name
            client_id: Client ID
            queue: Queue for this client
            
        Yields:
            SSE message strings
        """
        try:
            # Handle client disconnect
            disconnect = asyncio.create_task(request.is_disconnected())
            # Send keepalive comments every 15 seconds
            keepalive = asyncio.create_task(self._keepalive())
            
            while True:
                # Wait for next message or disconnect
                message_task = asyncio.create_task(queue.get())
                done, pending = await asyncio.wait(
                    [message_task, disconnect, keepalive],
                    return_when=asyncio.FIRST_COMPLETED
                )
                
                # Cancel pending tasks
                for task in pending:
                    task.cancel()
                
                # Handle disconnect
                if disconnect in done:
                    logger.info(f"Client {client_id} disconnected from channel {channel}")
                    break
                
                # Handle keepalive
                if keepalive in done:
                    yield ": keepalive\n\n"
                    keepalive = asyncio.create_task(self._keepalive())
                    continue
                
                # Handle message
                if message_task in done:
                    message = message_task.result()
                    yield message
        
        except Exception as e:
            logger.error(f"Error in SSE event generator: {str(e)}")
        finally:
            # Clean up when client disconnects
            self._remove_client(channel, client_id)
    
    async def _keepalive(self) -> None:
        """Wait for keepalive interval then return"""
        await asyncio.sleep(15)
    
    def _remove_client(self, channel: str, client_id: str) -> None:
        """
        Remove a client from a channel.
        
        Args:
            channel: Channel name
            client_id: Client ID to remove
        """
        if channel in self._channels and client_id in self._channels[channel]:
            self._channels[channel].pop(client_id, None)
            self._active_connections[channel].pop(client_id, None)
            
            # Clean up empty channels
            if not self._channels[channel]:
                self._channels.pop(channel, None)
                self._active_connections.pop(channel, None)
    
    def get_connection_count(self, channel: Optional[str] = None) -> Dict[str, int]:
        """
        Get the number of active connections.
        
        Args:
            channel: Optional channel to filter by
            
        Returns:
            Dictionary with channel -> connection count
        """
        if channel:
            if channel in self._active_connections:
                return {channel: len(self._active_connections[channel])}
            return {channel: 0}
        
        return {
            channel: len(clients)
            for channel, clients in self._active_connections.items()
        }


# Global SSE manager instance
sse_manager = SSEManager() 