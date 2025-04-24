#!/usr/bin/env python3
"""
Script to pump simulated price ticks to Redis.
This is used during development to simulate real-time price updates.
"""
import asyncio
import json
import random
import sys
import time
import uuid
from datetime import datetime
from pathlib import Path
import redis.asyncio as redis

# Add the project directory to the sys.path
project_dir = Path(__file__).resolve().parents[3]
sys.path.append(str(project_dir))

from app.core.config import settings

# Price channel constant
PRICE_CHANNEL = "price:ticks"

# Base prices for different assets
BASE_PRICES = {
    "XAU": 100000000,  # Gold in IRT
    "USD": 580000,     # USD in IRT
}

# Price fluctuation parameters
VOLATILITY = 0.002  # 0.2% volatility


async def generate_price_tick(asset="XAU"):
    """Generate a simulated price tick with random fluctuation."""
    base_price = BASE_PRICES.get(asset, 100000)
    # Random walk price simulation
    change_percent = random.uniform(-VOLATILITY, VOLATILITY)
    price = base_price * (1 + change_percent)
    
    # Update the base price for next tick (simulate price movement)
    BASE_PRICES[asset] = price
    
    # Calculate 24h change (simulate with random value for demonstration)
    change_24h = random.uniform(-0.05, 0.05)
    
    return {
        "asset": asset,
        "price": round(price, 2),
        "change": round(change_24h * 100, 2),  # As percentage
        "timestamp": datetime.utcnow().isoformat(),
        "tick_id": str(uuid.uuid4())
    }


async def publish_ticks(redis_client):
    """Continuously publish price ticks to Redis."""
    print(f"Publishing price ticks to Redis channel: {PRICE_CHANNEL}")
    sequence = 0
    
    try:
        while True:
            for asset in ["XAU", "USD"]:
                tick = await generate_price_tick(asset)
                tick["sequence"] = sequence
                json_data = json.dumps(tick)
                
                # Publish to Redis
                await redis_client.publish(PRICE_CHANNEL, json_data)
                print(f"Published {asset}: {tick['price']}, change: {tick['change']}%")
                
                # Small delay between assets
                await asyncio.sleep(0.1)
            
            sequence += 1
            # Wait before next batch of ticks
            await asyncio.sleep(0.3)  # Results in approx 500ms total cycle time
    
    except KeyboardInterrupt:
        print("\nStopping price publisher...")
    except Exception as e:
        print(f"Error publishing ticks: {e}")


async def main():
    """Main function to connect to Redis and start publishing ticks."""
    print("Starting price tick publisher...")
    print(f"Connecting to Redis at {settings.REDIS_HOST}:{settings.REDIS_PORT}...")
    
    # Create Redis client
    redis_client = redis.Redis(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
        db=settings.REDIS_DB,
        password=settings.REDIS_PASSWORD,
        decode_responses=True,
        encoding="utf-8",
    )
    
    try:
        # Verify Redis connection
        await redis_client.ping()
        print("Connected to Redis successfully!")
        
        # Start publishing
        await publish_ticks(redis_client)
    
    except redis.ConnectionError:
        print("Error: Could not connect to Redis. Make sure Redis is running.")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        # Clean up Redis connection
        await redis_client.close()
        print("Closed Redis connection.")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nPrice publisher stopped by user.")
    except Exception as e:
        print(f"Unhandled error: {e}") 