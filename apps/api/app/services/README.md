# Services

This directory contains business logic and service layer implementations.

## Services Overview

| Service | Description |
|---------|-------------|
| `price.py` | Gold and FX price service with Redis caching (5s) and provider failover |
| `outgoing_webhooks.py` | Outgoing webhook delivery with retry, backoff, and dead-letter queue |
| `audit.py` | Ledger audit service for verifying double-entry accounting |
| `fees.py` | Fee calculation and ledger entry creation for transactions |
| `idempotency.py` | Idempotency support for financial operations |

## Price Service

The price service provides:

- Redis caching of price data for 5 seconds
- Automatic failover to secondary and tertiary providers
- Circuit breaker pattern to prevent cascading failures
- API for gold price and FX rates with consistent error handling

Example usage:

```python
from app.services.price import get_price_service

async def get_prices():
    price_service = await get_price_service()
    gold_price = await price_service.get_gold_price()
    fx_rates = await price_service.get_fx_rates(base_currency="USD")
    return gold_price, fx_rates
```

## Outgoing Webhooks Service

The outgoing webhooks service provides:

- Reliable webhook delivery with Redis-based queueing
- Exponential backoff retry for failed deliveries (up to 5 retries)
- Dead-letter queue for persistently failing webhooks
- Admin API for monitoring and replaying failed webhooks

Example usage:

```python
from app.services.outgoing_webhooks import queue_webhook

async def notify_partner(user_id, data):
    webhook_id = await queue_webhook(
        event_type="user.updated",
        url="https://partner.example.com/webhooks/user",
        payload={
            "user_id": user_id,
            "data": data
        },
        headers={"X-API-Key": "your-secret-key"}
    )
    return webhook_id
```

The webhook processor runs as a background task and automatically handles:

1. Delivery attempts
2. Processing retry logic with exponential backoff
3. Moving persistently failing webhooks to dead-letter queue

Admins can view and replay failed webhooks via the admin API endpoints. 