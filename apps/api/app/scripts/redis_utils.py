#!/usr/bin/env python3
"""
Redis utility functions for management tasks.
Helps with clearing data, inspecting subscriptions, etc.
"""
import asyncio
import json
import sys
from pathlib import Path
import redis.asyncio as redis
from typing import List, Dict, Any, Optional

# Add the project directory to the sys.path
project_dir = Path(__file__).resolve().parents[3]
sys.path.append(str(project_dir))

from app.core.config import settings


async def create_redis_connection():
    """Create a Redis client connection."""
    return redis.Redis(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
        db=settings.REDIS_DB,
        password=settings.REDIS_PASSWORD,
        decode_responses=True,
        encoding="utf-8",
    )


async def list_channels():
    """List all active Redis pub/sub channels with subscriber counts."""
    redis_client = await create_redis_connection()
    try:
        # Using PUBSUB CHANNELS to list all active channels
        channels = await redis_client.execute_command('PUBSUB', 'CHANNELS')
        
        # Get subscriber count for each channel
        result = []
        for channel in channels:
            subscribers = await redis_client.execute_command('PUBSUB', 'NUMSUB', channel)
            count = subscribers[1] if len(subscribers) > 1 else 0
            result.append({
                'channel': channel,
                'subscribers': count
            })
        
        # Print results
        print(f"Found {len(result)} active channels:")
        for info in result:
            print(f"  {info['channel']}: {info['subscribers']} subscribers")
        
        return result
    finally:
        await redis_client.close()


async def clear_cache():
    """Clear all Redis cache data."""
    redis_client = await create_redis_connection()
    try:
        # Get key count before clearing
        key_count = await redis_client.dbsize()
        print(f"About to clear {key_count} keys from Redis database {settings.REDIS_DB}.")
        
        # Ask for confirmation
        confirm = input("Are you sure you want to clear all Redis data? (y/N): ")
        if confirm.lower() != 'y':
            print("Operation cancelled.")
            return
        
        # Clear the database
        await redis_client.flushdb()
        print(f"Redis database {settings.REDIS_DB} cleared successfully.")
    finally:
        await redis_client.close()


async def monitor_channel(channel: str, duration: int = 60):
    """Monitor messages on a specific channel for a certain duration."""
    redis_client = await create_redis_connection()
    try:
        # Create pubsub connection
        pubsub = redis_client.pubsub()
        await pubsub.subscribe(channel)
        
        print(f"Monitoring channel '{channel}' for {duration} seconds...")
        print("Press Ctrl+C to stop early")
        
        # Start time
        start_time = asyncio.get_event_loop().time()
        message_count = 0
        
        # Listen for messages until duration is reached
        while (asyncio.get_event_loop().time() - start_time) < duration:
            message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
            if message is not None:
                message_count += 1
                data = message.get('data')
                try:
                    # Try to pretty-print JSON
                    parsed_data = json.loads(data) if isinstance(data, str) else data
                    print(f"[{message_count}] {json.dumps(parsed_data, indent=2)}")
                except (json.JSONDecodeError, TypeError):
                    # Fall back to raw data
                    print(f"[{message_count}] {data}")
            
            # Small delay to prevent high CPU usage
            await asyncio.sleep(0.01)
        
        print(f"Monitoring completed. Received {message_count} messages.")
    except asyncio.CancelledError:
        print(f"Monitoring stopped. Received {message_count} messages.")
    finally:
        await pubsub.unsubscribe(channel)
        await redis_client.close()


async def publish_message(channel: str, message: Any):
    """Publish a message to a Redis channel."""
    redis_client = await create_redis_connection()
    try:
        # Convert message to JSON if it's not a string
        if not isinstance(message, str):
            message = json.dumps(message)
        
        # Publish the message
        result = await redis_client.publish(channel, message)
        print(f"Message published to '{channel}'. Delivered to {result} subscribers.")
        
        return result
    finally:
        await redis_client.close()


async def get_key(key: str):
    """Get the value of a Redis key."""
    redis_client = await create_redis_connection()
    try:
        # Get the value type
        key_type = await redis_client.type(key)
        
        # Handle different key types
        if key_type == 'string':
            value = await redis_client.get(key)
            try:
                # Try to parse as JSON
                parsed = json.loads(value)
                print(f"Key: {key} (string, JSON)")
                print(json.dumps(parsed, indent=2))
                return parsed
            except (json.JSONDecodeError, TypeError):
                print(f"Key: {key} (string)")
                print(value)
                return value
        elif key_type == 'hash':
            value = await redis_client.hgetall(key)
            print(f"Key: {key} (hash)")
            for k, v in value.items():
                print(f"  {k}: {v}")
            return value
        elif key_type == 'list':
            length = await redis_client.llen(key)
            value = await redis_client.lrange(key, 0, length - 1)
            print(f"Key: {key} (list, {length} items)")
            for i, v in enumerate(value):
                print(f"  {i}: {v}")
            return value
        elif key_type == 'set':
            value = await redis_client.smembers(key)
            print(f"Key: {key} (set, {len(value)} items)")
            for v in value:
                print(f"  - {v}")
            return value
        elif key_type == 'zset':
            value = await redis_client.zrange(key, 0, -1, withscores=True)
            print(f"Key: {key} (sorted set, {len(value)} items)")
            for v, score in value:
                print(f"  {v} ({score})")
            return value
        elif key_type == 'none':
            print(f"Key '{key}' does not exist.")
            return None
        else:
            print(f"Key: {key} (unknown type: {key_type})")
            return None
    finally:
        await redis_client.close()


async def list_keys(pattern: str = "*"):
    """List Redis keys matching a pattern."""
    redis_client = await create_redis_connection()
    try:
        keys = await redis_client.keys(pattern)
        keys.sort()
        
        print(f"Found {len(keys)} keys matching pattern '{pattern}':")
        for key in keys:
            key_type = await redis_client.type(key)
            if key_type == 'string':
                print(f"  {key} (string)")
            elif key_type == 'hash':
                size = len(await redis_client.hkeys(key))
                print(f"  {key} (hash, {size} fields)")
            elif key_type == 'list':
                size = await redis_client.llen(key)
                print(f"  {key} (list, {size} items)")
            elif key_type == 'set':
                size = await redis_client.scard(key)
                print(f"  {key} (set, {size} items)")
            elif key_type == 'zset':
                size = await redis_client.zcard(key)
                print(f"  {key} (sorted set, {size} items)")
            else:
                print(f"  {key} ({key_type})")
        
        return keys
    finally:
        await redis_client.close()


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Redis utility functions")
    subparsers = parser.add_subparsers(dest="command", help="Command to run")
    
    # List channels command
    subparsers.add_parser("channels", help="List active Redis pub/sub channels")
    
    # Clear cache command
    subparsers.add_parser("clear", help="Clear all Redis cache data")
    
    # Monitor command
    monitor_parser = subparsers.add_parser("monitor", help="Monitor messages on a Redis channel")
    monitor_parser.add_argument("channel", help="Channel to monitor")
    monitor_parser.add_argument("--duration", type=int, default=60, help="Monitoring duration in seconds")
    
    # Publish command
    publish_parser = subparsers.add_parser("publish", help="Publish a message to a Redis channel")
    publish_parser.add_argument("channel", help="Channel to publish to")
    publish_parser.add_argument("message", help="Message to publish (can be JSON)")
    
    # Get key command
    get_parser = subparsers.add_parser("get", help="Get the value of a Redis key")
    get_parser.add_argument("key", help="Key to get")
    
    # List keys command
    list_parser = subparsers.add_parser("keys", help="List Redis keys matching a pattern")
    list_parser.add_argument("pattern", nargs="?", default="*", help="Pattern to match keys against")
    
    args = parser.parse_args()
    
    if args.command == "channels":
        asyncio.run(list_channels())
    elif args.command == "clear":
        asyncio.run(clear_cache())
    elif args.command == "monitor":
        try:
            asyncio.run(monitor_channel(args.channel, args.duration))
        except KeyboardInterrupt:
            print("\nMonitoring stopped by user.")
    elif args.command == "publish":
        try:
            # Try parsing as JSON
            message = json.loads(args.message)
        except json.JSONDecodeError:
            # Use as-is if not valid JSON
            message = args.message
        
        asyncio.run(publish_message(args.channel, message))
    elif args.command == "get":
        asyncio.run(get_key(args.key))
    elif args.command == "keys":
        asyncio.run(list_keys(args.pattern))
    else:
        parser.print_help() 