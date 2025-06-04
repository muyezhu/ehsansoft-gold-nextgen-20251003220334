# API Middleware Components

This directory contains middleware components for the Melligold API.

## Rate Limiting Middleware

The `rate_limit.py` file provides a robust rate limiting solution based on Redis.

### Features

- IP-based rate limiting with per-path overrides
- Configurable default limits for minute, hour and day windows
- Optional burst limits to handle short traffic spikes
- Exclusion rules for specific paths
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
    default_limits=[60, 1000, 10000],  # minute, hour, day
    burst_limits=[100, 2000, 20000],   # temporary higher limits
    trusted_ips=["127.0.0.1", "10.0.0.0/8"],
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
| `default_limits` | `[minute, hour, day]` request limits | `[60, 1000, 10000]` |
| `burst_limits` | Temporary higher limits for bursts | `[0, 0, 0]` |
| `path_limits` | Per-path overrides for rate limits | `{}` |
| `excluded_paths` | Paths excluded from rate limiting | `[]` |
| `trusted_ips` | IPs or CIDR ranges that bypass rate limiting | `[]` |
| `expiry` | Redis key expiration in seconds | `86400` |
