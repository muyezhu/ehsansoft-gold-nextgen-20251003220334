#!/usr/bin/env python3
"""
Test script for WebSocket connections.
Connects to the WebSocket endpoints and displays received messages.
"""
import asyncio
import json
import sys
import time
import websockets
import argparse

# Default server URL
DEFAULT_URL = "ws://localhost:8000/api/ws"

# Available endpoints
ENDPOINTS = {
    "prices": "/prices",
    "notifications": "/notifications?token={token}",
    "orders": "/orders?token={token}",
    "system": "/system?token={token}",
}


async def connect_and_listen(url, token=None, duration=60):
    """
    Connect to a WebSocket endpoint and listen for messages.
    
    Args:
        url: The WebSocket URL to connect to
        token: Optional authentication token
        duration: How long to listen (in seconds)
    """
    # Format URL with token if needed
    if token and "{token}" in url:
        url = url.format(token=token)
    
    print(f"Connecting to {url}...")
    
    try:
        async with websockets.connect(url) as websocket:
            print(f"Connected to {url}")
            
            # Set up ping task
            ping_task = asyncio.create_task(send_pings(websocket))
            
            # Start time
            start_time = time.time()
            message_count = 0
            
            # Listen for messages
            while time.time() - start_time < duration:
                try:
                    # Wait for message with timeout
                    message = await asyncio.wait_for(websocket.recv(), timeout=1.0)
                    message_count += 1
                    
                    # Parse and print message
                    try:
                        data = json.loads(message)
                        print(f"[{message_count}] {json.dumps(data, indent=2)}")
                    except json.JSONDecodeError:
                        print(f"[{message_count}] {message}")
                
                except asyncio.TimeoutError:
                    # No message received within timeout, continue
                    pass
                
                except websockets.exceptions.ConnectionClosed:
                    print("Connection closed by server")
                    break
            
            # Cancel ping task
            ping_task.cancel()
            try:
                await ping_task
            except asyncio.CancelledError:
                pass
            
            print(f"Received {message_count} messages in {duration} seconds")
    
    except websockets.exceptions.InvalidStatusCode as e:
        print(f"Error: {e}")
        if e.status_code == 403:
            print("Authentication failed. Check your token.")
        elif e.status_code == 404:
            print("Endpoint not found. Check the URL.")
    
    except Exception as e:
        print(f"Error: {e}")


async def send_pings(websocket):
    """Periodically send ping messages to keep the connection alive."""
    try:
        while True:
            await asyncio.sleep(15)  # Send ping every 15 seconds
            await websocket.send("ping")
            print("Sent ping")
    except asyncio.CancelledError:
        # Task was cancelled, exit gracefully
        pass


async def main():
    """Main function that parses arguments and starts the WebSocket client."""
    parser = argparse.ArgumentParser(description="Test WebSocket connections")
    parser.add_argument("endpoint", choices=ENDPOINTS.keys(), help="WebSocket endpoint to connect to")
    parser.add_argument("--token", help="Authentication token for protected endpoints")
    parser.add_argument("--url", default=DEFAULT_URL, help=f"Base WebSocket URL (default: {DEFAULT_URL})")
    parser.add_argument("--duration", type=int, default=60, help="Duration to listen (in seconds)")
    
    args = parser.parse_args()
    
    # Validate token for protected endpoints
    if args.endpoint in ["notifications", "orders", "system"] and not args.token:
        print(f"Error: {args.endpoint} endpoint requires a token")
        return
    
    # Construct full URL
    endpoint_path = ENDPOINTS[args.endpoint]
    full_url = f"{args.url}{endpoint_path}"
    
    # Connect and listen
    await connect_and_listen(full_url, args.token, args.duration)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nExiting due to user interrupt")
    except Exception as e:
        print(f"Unhandled error: {e}") 