# MelliGold NextGen API Developer Guide

## Introduction

Welcome to the MelliGold NextGen API documentation. This guide provides everything you need to integrate with our gold trading platform's REST API. The API allows you to access user accounts, wallets, trading functionality, and more.

## Authentication

The MelliGold API uses OAuth 2.1 with PKCE flow for authentication, powered by Auth0. All protected endpoints require a valid JWT token in the `Authorization` header.

### Authentication Flow

1. **Authorization Code Flow with PKCE**

   ```
   GET https://melligold.eu.auth0.com/authorize
   ?client_id={YOUR_CLIENT_ID}
   &response_type=code
   &code_challenge={CODE_CHALLENGE}
   &code_challenge_method=S256
   &redirect_uri={YOUR_CALLBACK_URL}
   &scope=openid profile email
   &audience=https://api.melligold.com
   ```

2. **Token Exchange**

   After the user authenticates, exchange the authorization code for tokens:

   ```
   POST https://melligold.eu.auth0.com/oauth/token
   Content-Type: application/json
   {
     "grant_type": "authorization_code",
     "client_id": "{YOUR_CLIENT_ID}",
     "code_verifier": "{CODE_VERIFIER}",
     "code": "{AUTH_CODE}",
     "redirect_uri": "{YOUR_CALLBACK_URL}"
   }
   ```

3. **Using Access Tokens**

   Include the access token in API requests:

   ```
   GET /api/v1/profile/me
   Authorization: Bearer {ACCESS_TOKEN}
   ```

4. **Token Refresh**

   When the access token expires, use the refresh token:

   ```
   POST https://melligold.eu.auth0.com/oauth/token
   Content-Type: application/json
   {
     "grant_type": "refresh_token",
     "client_id": "{YOUR_CLIENT_ID}",
     "refresh_token": "{REFRESH_TOKEN}"
   }
   ```

### Authentication Libraries

We recommend using the official Auth0 SDKs for your platform:

- JavaScript: [auth0-spa-js](https://github.com/auth0/auth0-spa-js)
- React: [auth0-react](https://github.com/auth0/auth0-react)
- Mobile: [Auth0.swift](https://github.com/auth0/Auth0.swift) or [Auth0.Android](https://github.com/auth0/Auth0.Android)

## Base URL

All API endpoints use the following base URL:

```
https://api.melligold.com/api/v1
```

## Rate Limiting

The API implements rate limiting to protect system resources and ensure fair usage:

- Public endpoints: 60 requests per minute
- Authenticated endpoints: 120 requests per minute
- Sensitive endpoints (trading, wallet): 60 requests per minute

When rate limits are exceeded, the API returns a `429 Too Many Requests` status code with a `Retry-After` header indicating how long to wait before retry.

## Pagination

All list endpoints support pagination with the following parameters:

- `limit`: Number of items per page (default: 20, max: 100)
- `offset`: Item offset (starts at 0)
- `page`: Alternative to offset, page number (starts at 1)

For better performance with large datasets, cursor-based pagination is also supported:

- `cursor`: Opaque cursor for next page
- `direction`: Either "next" or "previous"

Example:

```
GET /api/v1/transactions/history?limit=50&cursor=eyJpZCI6MTAwLCJjcmVhdGVkX2F0IjoiMjAyNS0wMS0wMVQwMDowMDowMC4wMDBaIn0=
```

## Error Handling

The API uses standard HTTP status codes and returns error details in a consistent format:

```json
{
  "detail": "Error message explaining what went wrong",
  "code": "ERROR_CODE",
  "params": {
    "field_name": "validation error details"
  }
}
```

Common error codes:

- `400 Bad Request`: Malformed request or validation error
- `401 Unauthorized`: Missing or invalid authentication
- `403 Forbidden`: Valid authentication but insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Request conflicts with the current state
- `422 Unprocessable Entity`: Validation error
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

## API Endpoints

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

### Wallet

#### Get Wallet Balances

```
GET /wallet/balances
```

Returns the current user's wallet balances for all currencies.

**Response**:
```json
{
  "balances": [
    {
      "currency": "XAU",
      "amount": "10.5",
      "available": "10.5",
      "locked": "0"
    },
    {
      "currency": "IRT",
      "amount": "5000000",
      "available": "4800000",
      "locked": "200000"
    }
  ]
}
```

#### Get Wallet Transactions

```
GET /wallet/transactions
```

Returns the wallet transactions with pagination.

**Parameters**:
- `limit`: Number of items per page (default: 20, max: 100)
- `offset`: Item offset
- `currency`: Filter by currency
- `type`: Filter by transaction type

**Response**:
```json
{
  "items": [
    {
      "id": "string",
      "transaction_type": "deposit",
      "amount": "1000000",
      "currency": "IRT",
      "status": "completed",
      "created_at": "2025-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 100,
    "limit": 20,
    "offset": 0,
    "has_more": true
  }
}
```

### Trading

#### Get Current Gold Price

```
GET /prices/current
```

Returns the current gold price.

**Response**:
```json
{
  "symbol": "XAU/IRT",
  "price": "30000000",
  "bid": "29950000",
  "ask": "30050000",
  "timestamp": 1720000000,
  "change_24h": "1.5",
  "currency": "IRT"
}
```

#### Create Buy Order

```
POST /orders
```

Creates a new buy order.

**Request**:
```json
{
  "order_type": "buy",
  "asset": "XAU",
  "quantity": "10",
  "price": "30000000",
  "total": "300000000",
  "currency": "IRT"
}
```

**Response**:
```json
{
  "id": "string",
  "user_id": "string",
  "order_type": "buy",
  "asset": "XAU",
  "quantity": "10",
  "price": "30000000",
  "total": "300000000",
  "currency": "IRT",
  "status": "pending",
  "created_at": "2025-01-01T00:00:00.000Z",
  "updated_at": "2025-01-01T00:00:00.000Z"
}
```

## Webhooks

The API supports webhooks for event notifications. You can register webhook URLs to receive notifications for various events:

- Order status changes
- Wallet transactions
- KYC status updates
- Price alerts

### Webhook Authentication

All webhook requests sent to your endpoint will include an HMAC signature in the `X-MelliGold-Signature` header. You should verify this signature to ensure the request is authentic.

```javascript
const crypto = require('crypto');

function verifyWebhookSignature(payload, signature, secret) {
  const hmac = crypto.createHmac('sha256', secret);
  const digest = hmac.update(payload).digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(digest),
    Buffer.from(signature)
  );
}
```

## Postman Collection

We provide a Postman collection to help you explore and test our API. You can download it [here](/api/v1/docs/postman).

## SDK Libraries

Official SDK libraries for common programming languages:

- JavaScript: [melligold-js](https://github.com/melligold/melligold-js)
- Python: [melligold-py](https://github.com/melligold/melligold-py)

## Support

If you need assistance with API integration, please contact our developer support team at:

- Email: developers@melligold.com
- Developer Forum: [forum.melligold.com](https://forum.melligold.com) 