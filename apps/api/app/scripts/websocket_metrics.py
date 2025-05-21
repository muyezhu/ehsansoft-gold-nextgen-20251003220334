#!/usr/bin/env python

"""
WebSocket Metrics Exporter

This script collects and exposes metrics about WebSocket connections
for monitoring and scaling purposes.
"""

import asyncio
import json
import logging
import os
import signal
import time
from datetime import datetime
from typing import Dict, Any

import redis.asyncio as redis
from fastapi import FastAPI, Request
from fastapi.responses import Response
from prometheus_client import (
    Counter, Gauge, Histogram, generate_latest, CONTENT_TYPE_LATEST,
    REGISTRY
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("ws_metrics")

# Create FastAPI app
app = FastAPI(title="WebSocket Metrics", docs_url=None, redoc_url=None)

# Create metrics
CONNECTIONS = Gauge(
    "websocket_connections_total", 
    "Number of active WebSocket connections",
    ["instance_id", "channel"]
)

MESSAGES_PUBLISHED = Counter(
    "websocket_messages_published_total",
    "Number of messages published to WebSocket channels",
    ["channel"]
)

MESSAGES_RECEIVED = Counter(
    "websocket_messages_received_total",
    "Number of messages received by clients",
    ["instance_id", "channel"]
)

MESSAGE_LATENCY = Histogram(
    "websocket_message_latency_seconds",
    "Latency of WebSocket message delivery",
    ["instance_id", "channel"]
)

# Redis connection
redis_client = None

# Background tasks
background_tasks = []


async def get_redis_client() -> redis.Redis:
    """Get Redis client connection."""
    global redis_client
    
    if redis_client is None:
        redis_url = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
        redis_client = redis.from_url(
            redis_url,
            decode_responses=True,
            encoding="utf-8"
        )
    
    return redis_client


async def collect_metrics():
    """Collect WebSocket metrics from Redis."""
    try:
        client = await get_redis_client()
        
        while True:
            # Get instance metrics
            instance_keys = await client.keys("ws:metrics:instance:*")
            
            # Reset gauge before updating
            CONNECTIONS._metrics.clear()
            
            for key in instance_keys:
                try:
                    data = await client.get(key)
                    if not data:
                        continue
                        
                    metrics = json.loads(data)
                    instance_id = key.split(":")[-1]
                    
                    # Update connection counts
                    for channel, count in metrics.get("connections", {}).items():
                        CONNECTIONS.labels(instance_id=instance_id, channel=channel).set(count)
                    
                    # Update message counts
                    for channel, count in metrics.get("messages_received", {}).items():
                        MESSAGES_RECEIVED.labels(instance_id=instance_id, channel=channel)._value.set(count)
                    
                except (json.JSONDecodeError, KeyError) as e:
                    logger.error(f"Error parsing metrics for {key}: {e}")
            
            # Get global channel metrics
            channel_keys = await client.keys("ws:metrics:channel:*")
            
            for key in channel_keys:
                try:
                    data = await client.get(key)
                    if not data:
                        continue
                        
                    metrics = json.loads(data)
                    channel = key.split(":")[-1]
                    
                    # Update message counts
                    MESSAGES_PUBLISHED.labels(channel=channel)._value.set(metrics.get("messages_published", 0))
                    
                except (json.JSONDecodeError, KeyError) as e:
                    logger.error(f"Error parsing metrics for {key}: {e}")
            
            # Collect every 5 seconds
            await asyncio.sleep(5)
            
    except asyncio.CancelledError:
        logger.info("Metrics collection task cancelled")
    except Exception as e:
        logger.error(f"Error in metrics collection: {e}")
        # Restart the task after a delay
        await asyncio.sleep(5)
        task = asyncio.create_task(collect_metrics())
        background_tasks.append(task)


@app.on_event("startup")
async def startup_event():
    """Start background tasks on application startup."""
    # Start metrics collection
    task = asyncio.create_task(collect_metrics())
    background_tasks.append(task)
    logger.info("WebSocket metrics exporter started")


@app.on_event("shutdown")
async def shutdown_event():
    """Clean up resources on application shutdown."""
    # Cancel all background tasks
    for task in background_tasks:
        if not task.done():
            task.cancel()
            
    # Close Redis connection
    if redis_client:
        await redis_client.close()
    
    logger.info("WebSocket metrics exporter stopped")


@app.get("/metrics")
async def get_metrics():
    """Endpoint to expose Prometheus metrics."""
    return Response(generate_latest(REGISTRY), media_type=CONTENT_TYPE_LATEST)


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}


if __name__ == "__main__":
    import uvicorn
    
    # Set up signal handlers
    def signal_handler(sig, frame):
        logger.info(f"Received signal {sig}, shutting down")
        exit(0)
    
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # Start the application
    uvicorn.run(app, host="0.0.0.0", port=9100) 