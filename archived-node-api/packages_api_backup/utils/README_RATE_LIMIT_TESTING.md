# Rate Limiting Middleware Testing Tools

This directory contains tools for testing and demonstrating the rate limiting middleware functionality. These tools can help you understand how rate limiting works, validate your rate limit configurations, and test the behavior of your applications under different rate limiting scenarios.

## Tools Included

1. **`test_rate_limit_server.py`** - A Flask server that demonstrates various rate limiting configurations
2. **`test_rate_limit_client.py`** - A client tool that sends requests to test rate limiting behavior

## Test Server

The test server implements multiple endpoints with different rate limiting configurations.

### Starting the Server

```bash
python test_rate_limit_server.py [options]
```

#### Options

- `--host HOST` - Host to listen on (default: 127.0.0.1)
- `--port PORT` - Port to listen on (default: 5000)
- `--redis-url URL` - Redis URL (default: redis://localhost:6379/0)
- `--debug` - Run in debug mode

### Available Endpoints

| Endpoint | Description | Rate Limit |
|----------|-------------|------------|
| `/api/standard` | Standard rate limit | 10/minute |
| `/api/strict` | Stricter rate limit | 5/minute |
| `/api/lenient` | Lenient rate limit | 20/minute |
| `/api/very-strict` | Very strict rate limit | 3/minute |
| `/api/public` | Public endpoint | No rate limit |
| `/api/status` | Service status and stats | No rate limit |
| `/metrics` | Statistics about rate limiting | No rate limit |

### Response Headers

The server adds the following rate limit headers to responses:

- `X-RateLimit-Limit` - The rate limit ceiling for that endpoint
- `X-RateLimit-Remaining` - The number of requests left for the time window
- `X-RateLimit-Reset` - The remaining seconds before the rate limit resets
- `X-RateLimit-Used` - The number of requests used in this time window
- `Retry-After` - The number of seconds to wait before retrying (when rate limited)

## Test Client

The test client allows you to send requests to the test server with configurable rates and concurrency.

### Running the Client

```bash
python test_rate_limit_client.py [options]
```

#### Options

- `--url URL` - Base URL of the test server (default: http://localhost:5000)
- `--endpoint ENDPOINT` - Endpoint to test (default: /api/standard)
- `--requests NUM` - Number of requests to send (default: 100)
- `--parallel NUM` - Number of parallel requests (default: 5)
- `--delay SECONDS` - Delay between batches of requests (default: 0.1)
- `--verbose` - Show detailed output for each request
- `--show-headers` - Show rate limit headers in output

### Example Usage

Test the standard endpoint with 50 requests:

```bash
python test_rate_limit_client.py --endpoint /api/standard --requests 50
```

Test the strict endpoint with high concurrency:

```bash
python test_rate_limit_client.py --endpoint /api/strict --requests 100 --parallel 10 --verbose
```

Show rate limit headers in the output:

```bash
python test_rate_limit_client.py --endpoint /api/lenient --requests 50 --verbose --show-headers
```

## Common Testing Scenarios

### 1. Testing Rate Limit Thresholds

To test if rate limits are properly enforced:

```bash
# Start the server
python test_rate_limit_server.py

# In another terminal, run the client
python test_rate_limit_client.py --endpoint /api/standard --requests 20 --verbose --show-headers
```

You should see the first 10 requests succeed and the next 10 be rate limited (status 429).

### 2. Testing Different Endpoints

Compare the behavior of different rate limit configurations:

```bash
# Test standard rate limit (10/minute)
python test_rate_limit_client.py --endpoint /api/standard --requests 15

# Test strict rate limit (5/minute)
python test_rate_limit_client.py --endpoint /api/strict --requests 15

# Test lenient rate limit (20/minute)
python test_rate_limit_client.py --endpoint /api/lenient --requests 25
```

### 3. Testing Recovery After Rate Limiting

To test recovery after hitting rate limits:

```bash
# Hit the rate limit
python test_rate_limit_client.py --endpoint /api/strict --requests 10

# Wait for the Retry-After period (usually 60 seconds)
# Then try again
python test_rate_limit_client.py --endpoint /api/strict --requests 5
```

## Monitoring

The test server provides a `/metrics` endpoint that shows statistics about rate limiting, including:

- Total requests received
- Number of rate-limited requests
- Rate limit stats per endpoint

You can access this at `http://localhost:5000/metrics` when the server is running. 