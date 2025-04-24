# MelliGold NextGen - Orders API Documentation

## Overview

The Orders API allows users to buy and sell gold and silver assets, view their order history, and set up automated recurring orders. This document provides details about the API endpoints, request/response formats, and frontend integration.

## API Endpoints

### Create Order

Creates a new buy or sell order for gold or silver.

**Endpoint:** `POST /api/v1/orders`

**Request:**
```json
{
  "order_type": "buy", // "buy" or "sell"
  "asset": "XAU", // "XAU" (gold) or "XAG" (silver)
  "quantity": 0.1, // Amount in grams
  "price": 27520000, // Optional, price per gram in IRT (for sell orders)
  "payment_method": "card_123", // Optional, payment method ID for buy orders
  "wallet_address": "wallet_456" // Optional, wallet address for sell proceeds
}
```

**Response:**
```json
{
  "order_id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": "123e4567-e89b-12d3-a456-426614174000",
  "order_type": "buy",
  "asset": "XAU",
  "quantity": 0.1,
  "price": 27520000,
  "total_amount": 2752000,
  "status": "completed",
  "created_at": "2025-04-13T15:30:45.123Z",
  "completed_at": "2025-04-13T15:30:46.123Z",
  "transaction_id": "txn_123456789"
}
```

### Get Orders

Retrieves order history with pagination and filtering options.

**Endpoint:** `GET /api/v1/orders`

**Query Parameters:**
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 10, max: 100)
- `order_type` - Filter by order type ("buy"/"sell")
- `asset` - Filter by asset ("XAU"/"XAG")
- `status` - Filter by status
- `from_date` - Filter by date range (from)
- `to_date` - Filter by date range (to)

**Response:**
```json
{
  "orders": [
    {
      "order_id": "550e8400-e29b-41d4-a716-446655440000",
      "user_id": "123e4567-e89b-12d3-a456-426614174000",
      "order_type": "buy",
      "asset": "XAU",
      "quantity": 0.1,
      "price": 27520000,
      "total_amount": 2752000,
      "status": "completed",
      "created_at": "2025-04-13T15:30:45.123Z",
      "completed_at": "2025-04-13T15:30:46.123Z",
      "transaction_id": "txn_123456789"
    }
  ],
  "total": 1,
  "page": 1,
  "page_size": 10
}
```

### Get Order Details

Retrieves details for a specific order.

**Endpoint:** `GET /api/v1/orders/{order_id}`

**Response:** Same as the single order object in the orders list.

### Cancel Order

Cancels a pending order.

**Endpoint:** `PATCH /api/v1/orders/{order_id}/cancel`

**Response:** Returns the updated order object.

### Create Automated Order

Creates a new automated recurring order.

**Endpoint:** `POST /api/v1/orders/auto`

**Request:**
```json
{
  "asset": "XAU",
  "frequency": "monthly",
  "amount": 5000000,
  "start_date": "2025-05-01T00:00:00Z",
  "end_date": "2026-05-01T00:00:00Z",
  "active": true
}
```

**Response:**
```json
{
  "auto_order_id": "550e8400-e29b-41d4-a716-446655440001",
  "user_id": "123e4567-e89b-12d3-a456-426614174000",
  "asset": "XAU",
  "frequency": "monthly",
  "amount": 5000000,
  "start_date": "2025-05-01T00:00:00Z",
  "end_date": "2026-05-01T00:00:00Z",
  "active": true,
  "created_at": "2025-04-13T15:35:45.123Z",
  "next_execution": "2025-05-01T00:00:00Z"
}
```

### Get Automated Orders

Retrieves automated order configurations.

**Endpoint:** `GET /api/v1/orders/auto`

**Query Parameters:**
- `active_only` - Whether to show only active auto-orders (default: false)

**Response:**
```json
{
  "auto_orders": [
    {
      "auto_order_id": "550e8400-e29b-41d4-a716-446655440001",
      "user_id": "123e4567-e89b-12d3-a456-426614174000",
      "asset": "XAU",
      "frequency": "monthly",
      "amount": 5000000,
      "start_date": "2025-05-01T00:00:00Z",
      "end_date": "2026-05-01T00:00:00Z",
      "active": true,
      "created_at": "2025-04-13T15:35:45.123Z",
      "next_execution": "2025-05-01T00:00:00Z"
    }
  ],
  "total": 1
}
```

## Frontend Integration

The Orders API can be integrated with the frontend using the provided service classes:

### OrdersService

```typescript
import { OrdersService } from "../../lib/services/orders";

// Create a new order
const order = await OrdersService.createOrder({
  order_type: "buy",
  asset: "XAU",
  quantity: 0.1
});

// Get order history
const orderHistory = await OrdersService.getOrders(1, 10, {
  order_type: "buy",
  asset: "XAU"
});

// Cancel an order
await OrdersService.cancelOrder(orderId);
```

### PricesService

```typescript
import { PricesService } from "../../lib/services/prices";

// Get current price
const priceData = await PricesService.getCurrentPrice("XAU");

// Get price history
const historyData = await PricesService.getPriceHistory("XAU", "24h");

// Connect to WebSocket for live updates
const ws = PricesService.connectToLiveUpdates((data) => {
  console.log(`New price: ${data.price}`);
});
```

### WalletService

```typescript
import { WalletService } from "../../lib/services/wallet";

// Get wallet details
const wallet = await WalletService.getWallet();
```

## Error Handling

All API endpoints return appropriate HTTP status codes:

- `401` - Unauthorized (invalid or missing token)
- `400` - Bad Request (validation errors)
- `404` - Not Found (order or resource not found)
- `500` - Internal Server Error

Error responses include a `detail` field with a descriptive message.

## Implementation Details

The Orders API is implemented using FastAPI with the following components:

- **Order Model** - Represents a buy/sell order with transaction details
- **AutoOrder Model** - Represents an automated recurring order
- **WebSocket Integration** - Real-time price updates via WebSocket
- **Redis Integration** - Real-time notifications for order status changes
- **Rate Limiting** - Prevents abuse with per-endpoint rate limits 