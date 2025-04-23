"""
WebSocket service for streaming gold price updates.
"""
from fastapi import APIRouter, WebSocket
from asyncio import sleep
from random import uniform
import json
from datetime import datetime

router = APIRouter(tags=["prices"])

@router.websocket("/ws/prices")
async def prices_socket(ws: WebSocket):
    """
    WebSocket endpoint that streams simulated gold prices.
    In production, this would connect to a real market data source.
    """
    await ws.accept()
    try:
        while True:
            # Simulate gold price data (would be real market data in production)
            price_data = {
                "xau_usd": round(uniform(2300, 2450), 2),
                "timestamp": datetime.now().isoformat(),
                "change_24h": round(uniform(-25, 25), 2)
            }
            
            # Send the data as JSON
            await ws.send_json(price_data)
            
            # Wait before sending the next update
            await sleep(2)
    except Exception:
        # Handle disconnection
        pass 