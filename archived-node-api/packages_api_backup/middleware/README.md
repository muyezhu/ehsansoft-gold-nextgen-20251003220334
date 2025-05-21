# API Middleware Components

This directory contains middleware components for the Melligold API.

## Rate Limiting Middleware

The `rate_limit.py` file provides a robust rate limiting solution based on Redis.

### Features

- IP-based rate limiting
- Configurable limits per minute, hour, and day
- Burst allowance for short traffic spikes
- Header-based rate limit information (compatible with RFC standards)
- Trusted IP configuration to bypass rate limits
- Customizable responses for rate-limited requests

### Requirements

- Redis server (for storing rate limit data)
- FastAPI (for middleware integration)
- `redis` Python package

### Usage Example

```python
from fastapi import FastAPI
from middleware.rate_limit import RateLimitConfig, RateLimitMiddleware

app = FastAPI()

# Create a rate limit configuration
rate_limit_config = RateLimitConfig(
    redis_url="redis://localhost:6379/0",
    minute_limit=60,      # 60 requests per minute
    hour_limit=1000,      # 1000 requests per hour
    day_limit=10000,      # 10000 requests per day
    burst_limit=5,        # Allow 5 burst requests
    trusted_ips=["127.0.0.1", "10.0.0.0/8"],  # IPs that bypass rate limiting
)

# Add the middleware to your FastAPI application
app.add_middleware(RateLimitMiddleware, config=rate_limit_config)
```

### Rate Limiting Headers

The middleware adds the following headers to responses:

- `X-RateLimit-Limit`: The rate limit ceiling for the given endpoint
- `X-RateLimit-Remaining`: The number of requests left for the time window
- `X-RateLimit-Reset`: The time at which the rate limit resets, in UTC epoch seconds
- `Retry-After`: When the rate limit is exceeded, this header indicates how many seconds to wait before retrying

### Testing

You can test the rate limiting functionality using the provided utility script:

```bash
# Install required packages
pip install aiohttp tqdm tabulate

# Run the test script
python scripts/test_rate_limits.py --url http://localhost:8000/api/v1/health --requests 150 --delay 0.05
```

### Configuration Options

| Parameter | Description | Default |
|-----------|-------------|---------|
| `redis_url` | URL for the Redis server | `"redis://localhost:6379/0"` |
| `minute_limit` | Maximum requests per minute | `60` |
| `hour_limit` | Maximum requests per hour | `1000` |
| `day_limit` | Maximum requests per day | `10000` |
| `burst_limit` | Number of burst requests allowed | `5` |
| `trusted_ips` | List of IPs or CIDR ranges to exclude from rate limiting | `[]` |
| `include_paths` | List of path prefixes to include in rate limiting (if empty, all paths are included) | `[]` |
| `exclude_paths` | List of path prefixes to exclude from rate limiting | `[]` |
| `redis_key_prefix` | Prefix for Redis keys | `"ratelimit:"` |
| `backend_enabled` | Whether rate limiting is enabled | `True` | 