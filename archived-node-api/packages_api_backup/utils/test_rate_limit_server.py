#!/usr/bin/env python3
"""
Redis-based Rate Limiting Test Server

This Flask server implements Redis-based rate limiting for testing purposes.
It provides several endpoints with different rate limit configurations.

Usage:
    python test_rate_limit_server.py [--host HOST] [--port PORT] [--debug]

Options:
    --host HOST     Host to bind to (default: 127.0.0.1)
    --port PORT     Port to bind to (default: 5000)
    --debug         Enable debug mode
    --redis-url URL Redis URL (default: redis://localhost:6379/0)
"""

import argparse
import json
import time
from collections import defaultdict
from datetime import datetime
from functools import wraps

try:
    from flask import Flask, request, jsonify, Response, make_response
    import redis
except ImportError:
    print("Required packages not found. Please install them using:")
    print("pip install flask redis")
    exit(1)

# Create Flask app
app = Flask(__name__)

# Metrics
metrics = {
    "total_requests": 0,
    "rate_limited_requests": 0,
    "requests_per_endpoint": defaultdict(int),
    "rate_limits_per_endpoint": defaultdict(int)
}

# Parse command line arguments
parser = argparse.ArgumentParser(description='Redis-based Rate Limiting Test Server')
parser.add_argument('--host', type=str, default='127.0.0.1', help='Host to bind to')
parser.add_argument('--port', type=int, default=5000, help='Port to bind to')
parser.add_argument('--debug', action='store_true', help='Enable debug mode')
parser.add_argument('--redis-url', type=str, default='redis://localhost:6379/0', help='Redis URL')

# Rate limit configuration
RATE_LIMITS = {
    "standard": {"limit": 10, "window": 60},  # 10 requests per minute
    "strict": {"limit": 5, "window": 60},     # 5 requests per minute
    "very_strict": {"limit": 3, "window": 60}, # 3 requests per minute
    "lenient": {"limit": 20, "window": 60}    # 20 requests per minute
}

# Redis client
redis_client = None

def get_redis_client(redis_url):
    """Get Redis client with connection pool."""
    global redis_client
    if redis_client is None:
        redis_client = redis.from_url(redis_url)
    return redis_client

def get_client_identifier():
    """Get client identifier (IP or custom header)."""
    client_id = request.headers.get('X-Test-Client-ID')
    if client_id:
        return client_id
    return request.remote_addr

def rate_limit(limit_type="standard"):
    """
    Rate limiting decorator that uses Redis to track request counts.
    
    Args:
        limit_type: The type of rate limit to apply (standard, strict, etc.)
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Update metrics
            metrics["total_requests"] += 1
            metrics["requests_per_endpoint"][request.path] += 1
            
            # Get rate limit configuration
            config = RATE_LIMITS.get(limit_type, RATE_LIMITS["standard"])
            limit = config["limit"]
            window = config["window"]
            
            # Get client identifier
            client_id = get_client_identifier()
            
            # Create Redis key (namespace by endpoint and client)
            redis_key = f"rate_limit:{request.path}:{client_id}"
            
            # Get current count
            redis_conn = get_redis_client(args.redis_url)
            current = redis_conn.get(redis_key)
            
            if current is None:
                # First request in this window
                redis_conn.setex(redis_key, window, 1)
                current = 1
            else:
                current = int(current)
            
            # Get TTL (time remaining in the window)
            ttl = redis_conn.ttl(redis_key)
            if ttl < 0:
                # Key expired but still exists (Redis quirk)
                redis_conn.setex(redis_key, window, 1)
                current = 1
                ttl = window
            
            # Create response
            response = make_response()
            
            # Add rate limit headers
            response.headers['X-RateLimit-Limit'] = str(limit)
            response.headers['X-RateLimit-Remaining'] = str(max(0, limit - current))
            response.headers['X-RateLimit-Reset'] = str(ttl)
            
            if current > limit:
                # Rate limit exceeded
                metrics["rate_limited_requests"] += 1
                metrics["rate_limits_per_endpoint"][request.path] += 1
                
                response.status_code = 429
                response.data = json.dumps({
                    "error": "Too Many Requests",
                    "message": f"Rate limit exceeded. Try again in {ttl} seconds."
                })
                response.content_type = "application/json"
                response.headers['Retry-After'] = str(ttl)
                return response
            
            # Increment counter only if we haven't exceeded the limit
            if current <= limit:
                redis_conn.incr(redis_key)
            
            # Call the wrapped function
            result = f(*args, **kwargs)
            
            # If the result is already a Response, add headers to it
            if isinstance(result, Response):
                result.headers['X-RateLimit-Limit'] = str(limit)
                result.headers['X-RateLimit-Remaining'] = str(max(0, limit - current - 1))
                result.headers['X-RateLimit-Reset'] = str(ttl)
                return result
            
            # Otherwise, add headers to our prepared response and set the data
            response.data = result.get_data() if hasattr(result, 'get_data') else json.dumps(result)
            response.status_code = result.status_code if hasattr(result, 'status_code') else 200
            response.content_type = "application/json"
            return response
        
        return decorated_function
    return decorator

# Routes

@app.route('/api/status')
def status():
    """Health check endpoint with no rate limit."""
    return jsonify({
        "status": "ok",
        "time": datetime.now().isoformat(),
        "rate_limiting": "active"
    })

@app.route('/api/standard')
@rate_limit("standard")
def standard_endpoint():
    """Standard rate limited endpoint (10 req/min)."""
    time.sleep(0.1)  # Small delay to simulate processing
    return jsonify({
        "message": "This is a standard rate-limited endpoint",
        "limit_type": "standard",
        "timestamp": datetime.now().isoformat()
    })

@app.route('/api/strict')
@rate_limit("strict")
def strict_endpoint():
    """Strict rate limited endpoint (5 req/min)."""
    time.sleep(0.1)  # Small delay to simulate processing
    return jsonify({
        "message": "This is a strictly rate-limited endpoint",
        "limit_type": "strict",
        "timestamp": datetime.now().isoformat()
    })

@app.route('/api/very-strict')
@rate_limit("very_strict")
def very_strict_endpoint():
    """Very strict rate limited endpoint (3 req/min)."""
    time.sleep(0.1)  # Small delay to simulate processing
    return jsonify({
        "message": "This is a very strictly rate-limited endpoint",
        "limit_type": "very_strict",
        "timestamp": datetime.now().isoformat()
    })

@app.route('/api/lenient')
@rate_limit("lenient")
def lenient_endpoint():
    """Lenient rate limited endpoint (20 req/min)."""
    time.sleep(0.1)  # Small delay to simulate processing
    return jsonify({
        "message": "This is a leniently rate-limited endpoint",
        "limit_type": "lenient",
        "timestamp": datetime.now().isoformat()
    })

@app.route('/api/public')
def public_endpoint():
    """Public endpoint with no rate limit."""
    time.sleep(0.1)  # Small delay to simulate processing
    return jsonify({
        "message": "This is a public endpoint with no rate limit",
        "timestamp": datetime.now().isoformat()
    })

@app.route('/metrics')
def get_metrics():
    """Return metrics about rate limiting."""
    return jsonify({
        "total_requests": metrics["total_requests"],
        "rate_limited_requests": metrics["rate_limited_requests"],
        "requests_per_endpoint": dict(metrics["requests_per_endpoint"]),
        "rate_limits_per_endpoint": dict(metrics["rate_limits_per_endpoint"]),
        "uptime": "N/A",  # Would track server uptime in a real implementation
        "timestamp": datetime.now().isoformat()
    })

@app.route('/')
def index():
    """Index page with information about available endpoints."""
    endpoints = [
        {"path": "/api/status", "description": "Health check with no rate limit"},
        {"path": "/api/standard", "description": "Standard rate limit (10 req/min)"},
        {"path": "/api/strict", "description": "Strict rate limit (5 req/min)"},
        {"path": "/api/very-strict", "description": "Very strict rate limit (3 req/min)"},
        {"path": "/api/lenient", "description": "Lenient rate limit (20 req/min)"},
        {"path": "/api/public", "description": "Public endpoint with no rate limit"},
        {"path": "/metrics", "description": "Rate limiting metrics"}
    ]
    
    return jsonify({
        "name": "Rate Limiting Test Server",
        "version": "1.0.0",
        "description": "A Flask server for testing Redis-based rate limiting",
        "endpoints": endpoints
    })

# Error handlers

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Not Found", "message": "The requested URL was not found."}), 404

@app.errorhandler(500)
def server_error(error):
    return jsonify({"error": "Internal Server Error", "message": str(error)}), 500

if __name__ == '__main__':
    # Parse arguments
    args = parser.parse_args()
    
    # Try to connect to Redis
    try:
        redis_conn = get_redis_client(args.redis_url)
        redis_conn.ping()
        print(f"Successfully connected to Redis at {args.redis_url}")
    except redis.ConnectionError:
        print(f"WARNING: Could not connect to Redis at {args.redis_url}")
        print("The server will start, but rate limiting will not work correctly.")
    
    # Start the Flask app
    print(f"Starting server on http://{args.host}:{args.port}")
    print("Available endpoints:")
    print("  /api/status       - Health check (no rate limit)")
    print("  /api/standard     - Standard rate limit (10 req/min)")
    print("  /api/strict       - Strict rate limit (5 req/min)")
    print("  /api/very-strict  - Very strict rate limit (3 req/min)")
    print("  /api/lenient      - Lenient rate limit (20 req/min)")
    print("  /api/public       - Public endpoint (no rate limit)")
    print("  /metrics          - Rate limiting metrics")
    
    app.run(host=args.host, port=args.port, debug=args.debug) 