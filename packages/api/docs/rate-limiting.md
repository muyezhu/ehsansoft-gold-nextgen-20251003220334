# Rate Limiting Implementation

This document outlines the rate limiting implementation for the Melligold API, including how to test it using the provided test server and client scripts.

## Overview

The API uses Redis-based rate limiting to protect endpoints from abuse. Key features include:

- IP-based and user-based rate limiting
- Configurable limits per endpoint
- Different rate limit tiers (standard, strict, lenient, etc.)
- Proper rate limit headers in responses
- Metrics tracking for monitoring

## Testing Rate Limiting

To facilitate testing and development, we've provided two utility scripts:

1. `test_rate_limit_server.py` - A Flask server that implements Redis-based rate limiting
2. `test_rate_limit_client.py` - A client script to test rate limiting by sending multiple requests

### Test Server

The test server implements various endpoints with different rate limiting configurations:

| Endpoint | Rate Limit | Description |
|----------|------------|-------------|
| `/api/status` | None | Health check endpoint with no rate limit |
| `/api/standard` | 10 req/min | Standard rate limited endpoint |
| `/api/strict` | 5 req/min | Stricter rate limited endpoint |
| `/api/very-strict` | 3 req/min | Very strict rate limited endpoint |
| `/api/lenient` | 20 req/min | Lenient rate limited endpoint | 
| `/api/public` | None | Public endpoint with no rate limit |
| `/metrics` | None | Returns rate limiting metrics |

#### Starting the Server

```bash
# Basic usage
python packages/api/utils/test_rate_limit_server.py

# Custom host and port
python packages/api/utils/test_rate_limit_server.py --host 0.0.0.0 --port 8000

# Debug mode
python packages/api/utils/test_rate_limit_server.py --debug
```

#### Requirements

The server requires:
- Python 3.7+
- Flask (`pip install flask`)
- Redis (`pip install redis`)
- A running Redis server (uses localhost:6379 by default)

### Test Client

The test client sends multiple requests to the test server to validate rate limiting behavior:

#### Basic Usage

```bash
# Test standard endpoint with 15 requests
python packages/api/utils/test_rate_limit_client.py http://localhost:5000/api/standard

# Custom number of requests with delay
python packages/api/utils/test_rate_limit_client.py http://localhost:5000/api/strict --requests 20 --delay 500

# Parallel requests
python packages/api/utils/test_rate_limit_client.py http://localhost:5000/api/lenient --requests 30 --parallel 5

# Asynchronous mode (faster)
python packages/api/utils/test_rate_limit_client.py http://localhost:5000/api/very-strict --async
```

#### Advanced Options

```bash
# Detailed output
python packages/api/utils/test_rate_limit_client.py http://localhost:5000/api/standard --verbose

# JSON output (for programmatic use)
python packages/api/utils/test_rate_limit_client.py http://localhost:5000/api/standard --json

# Custom client ID
python packages/api/utils/test_rate_limit_client.py http://localhost:5000/api/standard --client-id user123
```

#### Full Options List

```
Usage: python test_rate_limit_client.py [OPTIONS] URL

Arguments:
    URL                 The endpoint URL to test

Options:
    --requests N        Number of requests to send (default: 15)
    --parallel N        Number of parallel requests (default: 1)
    --delay N           Delay between requests in milliseconds (default: 100)
    --client-id ID      Client ID to use in X-Test-Client-ID header (default: random)
    --json              Output results in JSON format
    --verbose           Show detailed output for each request
    --quiet             Show only summary at the end
    --async             Use asynchronous requests (faster, requires aiohttp)
```

## Rate Limiting Headers

All rate-limited responses include the following headers:

- `X-RateLimit-Limit`: Maximum number of requests per window
- `X-RateLimit-Remaining`: Number of requests remaining in current window
- `X-RateLimit-Reset`: Seconds until the rate limit window resets
- `Retry-After`: Seconds to wait before retrying (only on 429 responses)

Example:
```
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 7
X-RateLimit-Reset: 45
```

When a client exceeds their rate limit, they receive a `429 Too Many Requests` response with a `Retry-After` header.

## Implementing Rate Limiting in API

The production implementation uses the same Redis-based approach as the test server. 

### Implementation Details

1. Redis is used as the storage backend for rate limit counters
2. Keys are namespaced by endpoint and client identifier (IP or user ID)
3. Counters use TTL to automatically expire after the rate limit window
4. Rate limits are configurable per endpoint or endpoint group

### Middleware Configuration

To apply rate limiting to an endpoint in the API:

```typescript
// Example usage in NestJS
@UseGuards(RateLimitGuard)
@RateLimit({
  limit: 10,
  windowMs: 60 * 1000, // 1 minute
})
@Get('users')
findAllUsers() {
  // This endpoint is rate-limited to 10 requests per minute
}
```

## Monitoring

- Rate limiting metrics are available via the `/metrics` endpoint on the test server
- In production, Prometheus metrics track:
  - Total requests
  - Rate-limited requests
  - Rate limit remaining (histogram)
  - Rate limit request processing time 