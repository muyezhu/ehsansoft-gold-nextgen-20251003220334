# MelliGold NextGen Real-Time System

This document describes the real-time system implementation in MelliGold NextGen, including the Redis pub/sub infrastructure, WebSocket endpoints, and price streaming.

## Architecture Overview

The real-time system is built on the following components:

1. **Redis Pub/Sub** - Core messaging infrastructure for distributing real-time updates
2. **WebSocket Endpoints** - FastAPI WebSocket routes for client connections
3. **Price Generator** - Service that simulates or fetches real gold prices
4. **WebSocket Manager** - Connection manager that handles client subscription and message distribution

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│ Price       │      │ Redis       │      │ WebSocket   │
│ Generator   ├─────►│ Pub/Sub     ├─────►│ Manager     │
└─────────────┘      └─────────────┘      └─────────────┘
                                                │
                                                ▼
                                          ┌─────────────┐
                                          │ WebSocket   │
                                          │ Clients     │
                                          └─────────────┘
```

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Python 3.10+

### Starting the Services

To run the real-time system:

1. Start Redis using Docker Compose:

```bash
docker compose up -d redis
```

2. Start the price ticker script (for development):

```bash
python apps/api/app/scripts/pump_redis_ticks.py
```

3. Start the FastAPI server:

```bash
cd melligold-nextgen
python -m uvicorn apps.api.app.main:app --reload
```

## Available WebSocket Endpoints

The API provides the following WebSocket endpoints:

| Endpoint | Description | Authentication |
|----------|-------------|----------------|
| `/api/ws/prices` | Real-time gold price updates | No authentication |
| `/api/ws/notifications` | User-specific notifications | Token required |
| `/api/ws/orders` | Order status updates | Token required |
| `/api/ws/system` | System-wide events for admins | Admin token required |

## Testing the WebSocket Connections

### Using Python Test Script

You can use the included test script to connect to and test any of the WebSocket endpoints:

```bash
# For public price stream:
python apps/api/app/scripts/test_websocket.py prices

# For authenticated endpoints (replace TOKEN):
python apps/api/app/scripts/test_websocket.py notifications --token TOKEN
python apps/api/app/scripts/test_websocket.py orders --token TOKEN
python apps/api/app/scripts/test_websocket.py system --token TOKEN
```

### Using Browser Client

For a more visual testing experience, you can open the HTML test client in your browser:

1. Open the file `apps/api/app/scripts/websocket_test.html` in a web browser
2. Select the endpoint you want to test
3. Add your authentication token if required
4. Click Connect to start receiving real-time updates

## Message Format

### Price Updates

Price updates are sent in the following format:

```json
{
  "type": "price_update",
  "data": {
    "buy_price": 65.12,
    "sell_price": 64.87,
    "last_updated": 1713187245.6789,
    "daily_change": 0.75,
    "daily_high": 65.45,
    "daily_low": 64.32
  }
}
```

### Notifications

User notifications follow this format:

```json
{
  "type": "notification",
  "title": "Order Completed",
  "message": "Your order #12345 has been completed",
  "level": "success",
  "timestamp": 1713187245.6789
}
```

## Redis Channels

The system uses the following Redis channels:

| Channel | Purpose |
|---------|---------|
| `price_updates` | Distributes gold price updates |
| `user_notifications` | System-wide notification events |
| `system_events` | Admin monitoring events |
| `order_updates` | Order status changes |
| `user:{user_id}:notifications` | User-specific notification channel |

## Utility Scripts

For managing and debugging the Redis infrastructure, use the included utilities:

```bash
# List active channels and subscribers
python apps/api/app/scripts/redis_utils.py channels

# Monitor messages on a specific channel
python apps/api/app/scripts/redis_utils.py monitor price_updates

# Publish a test message
python apps/api/app/scripts/redis_utils.py publish price_updates '{"type":"test"}'

# List Redis keys
python apps/api/app/scripts/redis_utils.py keys "prices:*"
```

## Frontend Integration

To integrate with the WebSocket API in the frontend:

```javascript
const socket = new WebSocket('ws://localhost:8000/api/ws/prices');

socket.addEventListener('open', (event) => {
  console.log('Connected to price stream');
});

socket.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'price_update') {
    // Update UI with new price
    updatePriceDisplay(data.data.buy_price, data.data.sell_price);
  }
});

// Keep connection alive with ping every 15 seconds
setInterval(() => {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send('ping');
  }
}, 15000);
```

## Performance Considerations

- The Redis pub/sub system scales well for broadcasts but becomes less efficient with many user-specific channels
- For production, consider using Redis Sentinel or Redis Cluster for high availability
- WebSocket connections should be limited per IP to prevent DoS attacks
- Consider using connection pooling for Redis to improve performance

## Monitoring

The WebSocket system provides useful logs for monitoring:

- Connection and disconnection events
- Channel subscription changes
- Message delivery counts
- Error conditions

You can use the admin system WebSocket to receive real-time monitoring information for the entire platform. 