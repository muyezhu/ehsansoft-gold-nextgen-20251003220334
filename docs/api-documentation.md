# MelliGold NextGen API Documentation

## Authentication

All API endpoints (except public ones) require authentication. The API uses OAuth 2.1 with PKCE flow provided by Auth0.

### Authentication Flow

1. Redirect users to Auth0 login page using the `/auth/login` endpoint
2. Handle the callback and exchange the code for tokens using `/auth/callback`
3. Use the `Authorization: Bearer {token}` header for authenticated requests
4. Refresh tokens using `/auth/refresh` when they expire

## Base URL

```
https://api.melligold.com/api/v1
```

## Endpoints

### User Profile

#### Get User Profile

```
GET /profile/me
```

Returns the current user's profile information.

**Response**:
```json
{
  "id": "string",
  "email": "user@example.com",
  "full_name": "string",
  "short_name": "string",
  "phone_number": "string",
  "address": "string",
  "auth0_id": "string",
  "is_verified": true,
  "is_active": true,
  "is_superuser": false,
  "preferences": {
    "language": "en",
    "theme": "light",
    "currency": "irt",
    "gold_unit": "gram",
    "notifications": {
      "email": true,
      "push": true,
      "sms": true
    }
  },
  "created_at": "2025-01-01T00:00:00.000Z",
  "updated_at": "2025-01-01T00:00:00.000Z"
}
```

#### Update User Profile

```
PUT /profile/me
```

Updates the current user's profile information.

**Request**:
```json
{
  "full_name": "string",
  "short_name": "string",
  "phone_number": "string",
  "address": "string"
}
```

#### Update User Preferences

```
PUT /profile/me/preferences
```

Updates the current user's preferences.

**Request**:
```json
{
  "language": "en",
  "theme": "dark",
  "currency": "irt",
  "gold_unit": "gram",
  "notifications": {
    "email": true,
    "push": false,
    "sms": true
  }
}
```

### Wallet

#### Get Wallet Details

```
GET /wallet
```

Returns the user's wallet details including balances for all currencies.

**Response**:
```json
{
  "user_id": "string",
  "balances": [
    {
      "currency": "XAU",
      "amount": "0.123456",
      "converted_value": "10000000",
      "updated_at": "2025-01-01T00:00:00.000Z"
    },
    {
      "currency": "IRT",
      "amount": "1000000",
      "updated_at": "2025-01-01T00:00:00.000Z"
    }
  ],
  "total_balance_irt": "10000000",
  "last_updated": "2025-01-01T00:00:00.000Z"
}
```

#### Create Deposit

```
POST /wallet/deposit
```

Creates a deposit request.

**Request**:
```json
{
  "amount": 1000,
  "currency": "IRT",
  "payment_method": "bank_transfer",
  "description": "Monthly deposit",
  "reference_id": "string"
}
```

#### Create Withdrawal

```
POST /wallet/withdraw
```

Creates a withdrawal request.

**Request**:
```json
{
  "amount": 1000,
  "currency": "IRT",
  "bank_card_id": "string",
  "description": "Withdraw to bank account"
}
```

#### Get Transaction History

```
GET /wallet/transactions
```

Returns the user's transaction history.

**Query Parameters**:
- `page`: Page number (default: 1)
- `page_size`: Page size (default: 10, max: 100)
- `transaction_type`: Filter by transaction type
- `currency`: Filter by currency
- `status`: Filter by status

**Response**:
```json
{
  "transactions": [
    {
      "transaction_id": "string",
      "user_id": "string",
      "type": "deposit",
      "amount": "1000",
      "currency": "IRT",
      "status": "completed",
      "created_at": "2025-01-01T00:00:00.000Z",
      "reference_id": "string",
      "description": "string"
    }
  ],
  "total": 50,
  "page": 1,
  "page_size": 10
}
```

### Orders

#### Create Order

```
POST /orders
```

Creates a buy or sell order.

**Request**:
```json
{
  "order_type": "buy",
  "asset": "XAU",
  "quantity": 0.01,
  "price": 100000,
  "payment_method_id": "string"
}
```

#### Create Automated Order

```
POST /orders/auto
```

Creates an automated recurring order.

**Request**:
```json
{
  "asset": "XAU",
  "frequency": "weekly",
  "amount": 1000,
  "start_date": "2025-01-01T00:00:00.000Z",
  "end_date": "2025-12-31T00:00:00.000Z"
}
```

#### Get Orders

```
GET /orders
```

Returns the user's orders.

**Query Parameters**:
- `page`: Page number (default: 1)
- `size`: Page size (default: 10, max: 100)
- `order_type`: Filter by order type (buy, sell)
- `status`: Filter by status
- `asset`: Filter by asset
- `from_date`: Filter by start date
- `to_date`: Filter by end date

**Response**:
```json
{
  "items": [
    {
      "id": 123,
      "user_id": 456,
      "order_type": "buy",
      "asset": "XAU",
      "quantity": 0.01,
      "price": 100000,
      "total_amount": 1000,
      "status": "completed",
      "completed_at": "2025-01-01T00:00:00.000Z",
      "transaction_id": "string",
      "payment_method_id": 789,
      "created_at": "2025-01-01T00:00:00.000Z",
      "updated_at": "2025-01-01T00:00:00.000Z"
    }
  ],
  "total": 50,
  "page": 1,
  "size": 10,
  "pages": 5
}
```

#### Get Order by ID

```
GET /orders/{order_id}
```

Returns a specific order by ID.

**Response**:
```json
{
  "id": 123,
  "user_id": 456,
  "order_type": "buy",
  "asset": "XAU",
  "quantity": 0.01,
  "price": 100000,
  "total_amount": 1000,
  "status": "completed",
  "completed_at": "2025-01-01T00:00:00.000Z",
  "transaction_id": "string",
  "payment_method_id": 789,
  "created_at": "2025-01-01T00:00:00.000Z",
  "updated_at": "2025-01-01T00:00:00.000Z"
}
```

#### Cancel Order

```
POST /orders/{order_id}/cancel
```

Cancels a pending order.

### Payment Methods

#### Get Payment Methods

```
GET /cards
```

Returns the user's payment methods.

**Response**:
```json
{
  "items": [
    {
      "id": 123,
      "user_id": 456,
      "method_type": "card",
      "name": "My Credit Card",
      "card_number": "•••• 1234",
      "card_holder": "John Doe",
      "expiry_date": "12/28",
      "is_default": true,
      "is_verified": true,
      "created_at": "2025-01-01T00:00:00.000Z",
      "updated_at": "2025-01-01T00:00:00.000Z"
    }
  ],
  "total": 3
}
```

#### Add Payment Method

```
POST /cards
```

Adds a new payment method.

**Request**:
```json
{
  "method_type": "card",
  "name": "My Credit Card",
  "card_number": "1234 5678 9012 3456",
  "card_holder": "John Doe",
  "expiry_date": "12/28"
}
```

#### Set Default Payment Method

```
PUT /cards/{payment_method_id}/default
```

Sets a payment method as the default.

#### Delete Payment Method

```
DELETE /cards/{payment_method_id}
```

Deletes a payment method.

### Transactions

#### Get Transaction History

```
GET /transactions/history
```

Returns the user's transaction history.

**Query Parameters**:
- `page`: Page number (default: 1)
- `size`: Page size (default: 10, max: 100)
- `transaction_type`: Filter by transaction type
- `currency`: Filter by currency
- `start_date`: Filter by start date
- `end_date`: Filter by end date

**Response**:
```json
{
  "items": [
    {
      "id": 123,
      "user_id": 456,
      "transaction_type": "deposit",
      "amount": 1000,
      "currency": "IRT",
      "status": "completed",
      "description": "Bank transfer deposit",
      "reference_id": "DEP-123456",
      "payment_method_id": 789,
      "created_at": "2025-01-01T00:00:00.000Z",
      "updated_at": "2025-01-01T00:00:00.000Z"
    }
  ],
  "total": 50,
  "page": 1,
  "size": 10,
  "pages": 5
}
```

#### Get Specific Transaction

```
GET /transactions/{transaction_id}
```

Returns a specific transaction by ID.

### Notifications

#### Get Notifications

```
GET /notifications
```

Returns the user's notifications.

**Query Parameters**:
- `page`: Page number (default: 1)
- `size`: Page size (default: 10, max: 100)
- `read`: Filter by read status (true, false)
- `type`: Filter by notification type

**Response**:
```json
{
  "items": [
    {
      "id": 123,
      "user_id": 456,
      "title": "Order Completed",
      "content": "Your buy order for 0.01 XAU has been completed.",
      "type": "order",
      "reference_id": "ORD-123456",
      "is_read": false,
      "created_at": "2025-01-01T00:00:00.000Z"
    }
  ],
  "total": 50,
  "page": 1,
  "size": 10,
  "unread_count": 5
}
```

#### Mark Notification as Read

```
PUT /notifications/{notification_id}/read
```

Marks a notification as read.

#### Mark All Notifications as Read

```
PUT /notifications/read-all
```

Marks all notifications as read.

### Real-time Endpoints

#### Gold Price WebSocket

```
WebSocket: /ws/prices
```

Streams real-time gold prices. Requires JWT authentication via the WebSocket protocol.

**Message Format**:
```json
{
  "asset": "XAU",
  "price": 100000,
  "change": 0.5,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

#### Notification Stream (SSE)

```
SSE: /notifications/stream
```

Streams real-time notifications. Requires authentication cookie.

**Event Format**:
```json
{
  "event": "notification",
  "data": {
    "id": 123,
    "user_id": 456,
    "title": "Order Completed",
    "content": "Your buy order for 0.01 XAU has been completed.",
    "type": "order",
    "reference_id": "ORD-123456",
    "is_read": false,
    "created_at": "2025-01-01T00:00:00.000Z"
  }
}
```

### System Health

#### Get System Health

```
GET /health
```

Returns the status of core services.

**Response**:
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "timestamp": 1700000000,
  "environment": "production",
  "components": {
    "database": {"status": "healthy"},
    "redis": {"status": "healthy"},
    "external_services": {
      "status": "healthy",
      "services": {
        "price_api": {"status": "healthy", "latency_ms": 12.5},
        "sumsub_kyc": {"status": "healthy", "latency_ms": 10.2},
        "email_service": {
          "status": "healthy",
          "latency_ms": 5.1,
          "enabled": true
        }
      }
    }
  }
}
```

## Error Handling

All API endpoints return standard HTTP status codes. Error responses follow this format:

```json
{
  "detail": "Error message describing what went wrong",
  "code": "ERROR_CODE",
  "path": "/api/path/that/failed",
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

Common error codes:
- `UNAUTHORIZED`: Authentication required
- `FORBIDDEN`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `VALIDATION_ERROR`: Invalid request data
- `INSUFFICIENT_FUNDS`: Insufficient funds for operation
- `RATE_LIMITED`: Too many requests 