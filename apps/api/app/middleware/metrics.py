"""Prometheus metrics middleware for FastAPI."""
import time
from typing import Callable, Optional

from fastapi import FastAPI, Request, Response
from prometheus_client import (
    Counter, Gauge, Histogram, Summary, 
    CollectorRegistry, generate_latest, CONTENT_TYPE_LATEST
)

# Create a custom registry
REGISTRY = CollectorRegistry(auto_describe=True)

# Define metrics
REQUEST_COUNT = Counter(
    "http_requests_total",
    "Total number of HTTP requests",
    ["method", "endpoint", "status_code"],
    registry=REGISTRY
)

REQUEST_LATENCY = Histogram(
    "http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "endpoint"],
    registry=REGISTRY,
    buckets=(0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1.0, 2.5, 5.0, 7.5, 10.0, float("inf"))
)

REQUESTS_IN_PROGRESS = Gauge(
    "http_requests_in_progress",
    "Number of HTTP requests in progress",
    ["method", "endpoint"],
    registry=REGISTRY
)

SYSTEM_INFO = Gauge(
    "system_info",
    "System information",
    ["app_name", "app_version"],
    registry=REGISTRY
)

DB_POOL_SIZE = Gauge(
    "db_pool_size",
    "Database connection pool size",
    ["db_name"],
    registry=REGISTRY
)

DB_CONNECTIONS_IN_USE = Gauge(
    "db_connections_in_use",
    "Database connections currently in use",
    ["db_name"],
    registry=REGISTRY
)

DB_CONNECTION_LATENCY = Summary(
    "db_connection_latency_seconds",
    "Database connection acquisition time in seconds",
    ["db_name"],
    registry=REGISTRY
)

ORDER_COUNT = Counter(
    "orders_total",
    "Total number of orders",
    ["status", "type"],
    registry=REGISTRY
)

WALLET_OPERATIONS = Counter(
    "wallet_operations_total",
    "Total number of wallet operations",
    ["operation", "currency"],
    registry=REGISTRY
)

USER_COUNT = Gauge(
    "user_count",
    "Number of users",
    ["status"],
    registry=REGISTRY
)

PRICE_UPDATE_COUNT = Counter(
    "price_updates_total",
    "Total number of price updates",
    registry=REGISTRY
)

def metrics_middleware(app: FastAPI) -> None:
    """Add Prometheus metrics middleware to FastAPI app."""
    
    @app.middleware("http")
    async def track_requests(request: Request, call_next: Callable) -> Response:
        method = request.method
        path = request.url.path
        
        # Exclude metrics endpoint from metrics to avoid recursion
        if path == "/metrics":
            return await call_next(request)
        
        # Record request in progress
        REQUESTS_IN_PROGRESS.labels(method=method, endpoint=path).inc()
        
        # Start timer
        start_time = time.time()
        
        try:
            # Process request
            response = await call_next(request)
            
            # Record metrics
            status_code = response.status_code
            REQUEST_COUNT.labels(method=method, endpoint=path, status_code=status_code).inc()
            
            # Record latency
            duration = time.time() - start_time
            REQUEST_LATENCY.labels(method=method, endpoint=path).observe(duration)
            
            return response
        finally:
            # Ensure we always decrement the in-progress counter
            REQUESTS_IN_PROGRESS.labels(method=method, endpoint=path).dec()
        
    @app.get("/metrics", include_in_schema=False)
    async def metrics() -> Response:
        return Response(
            content=generate_latest(REGISTRY),
            media_type=CONTENT_TYPE_LATEST
        )
    
    # Set system info metrics on startup
    @app.on_event("startup")
    async def startup_event() -> None:
        SYSTEM_INFO.labels(
            app_name="melligold-api",
            app_version=getattr(app.state, "version", "unknown")
        ).set(1)

def init_app(app: FastAPI) -> None:
    """Initialize the metrics middleware."""
    metrics_middleware(app)
    
    # Set app version in state for metrics
    app.state.version = "1.0.0" 