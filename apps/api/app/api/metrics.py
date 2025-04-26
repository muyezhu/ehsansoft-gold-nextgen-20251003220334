 from fastapi import APIRouter, Request
from prometheus_client import (
    Counter,
    Gauge,
    Histogram,
    generate_latest,
    CONTENT_TYPE_LATEST,
)
from starlette.responses import Response
import time

router = APIRouter()

# Define metrics
http_requests_total = Counter(
    "melligold_api_http_requests_total",
    "Total count of HTTP requests",
    ["method", "endpoint", "status_code"],
)

http_request_duration_seconds = Histogram(
    "melligold_api_http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "endpoint", "status_code"],
    buckets=[0.01, 0.05, 0.1, 0.5, 1.0, 2.5, 5.0, 7.5, 10.0, 15.0, 30.0, 60.0],
)

active_users_gauge = Gauge(
    "melligold_api_active_users", 
    "Number of active users"
)

db_query_duration_seconds = Histogram(
    "melligold_api_db_query_duration_seconds",
    "Database query latency in seconds",
    ["operation", "table"],
    buckets=[0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1.0, 2.5, 5.0],
)

trading_transactions_total = Counter(
    "melligold_api_trading_transactions_total",
    "Total count of trading transactions",
    ["type", "status"],
)

user_signups_total = Counter(
    "melligold_api_user_signups_total", 
    "Total count of user signups"
)

gold_price_updates_total = Counter(
    "melligold_api_gold_price_updates_total",
    "Total count of gold price updates",
)

external_api_requests_total = Counter(
    "melligold_api_external_requests_total",
    "Total count of external API requests",
    ["service", "status_code"],
)

external_api_request_duration_seconds = Histogram(
    "melligold_api_external_request_duration_seconds",
    "External API request latency in seconds",
    ["service"],
    buckets=[0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 7.5, 10.0, 30.0, 60.0],
)

# Metric middleware
async def metrics_middleware(request: Request, call_next):
    start_time = time.time()
    
    response = await call_next(request)
    
    # Record request duration and increment request counter
    duration = time.time() - start_time
    http_requests_total.labels(
        method=request.method,
        endpoint=request.url.path,
        status_code=response.status_code,
    ).inc()
    
    http_request_duration_seconds.labels(
        method=request.method,
        endpoint=request.url.path,
        status_code=response.status_code,
    ).observe(duration)
    
    return response

# Helper functions for metrics
def track_db_operation(operation, table, duration):
    """
    Track database operation duration.
    
    Args:
        operation: Type of operation (e.g., "select", "insert", "update", "delete")
        table: Database table name
        duration: Duration of the query in seconds
    """
    db_query_duration_seconds.labels(operation=operation, table=table).observe(duration)

def track_trading_transaction(transaction_type, status):
    """
    Track trading transaction.
    
    Args:
        transaction_type: Type of transaction (e.g., "buy", "sell")
        status: Status of transaction (e.g., "success", "failure", "pending")
    """
    trading_transactions_total.labels(type=transaction_type, status=status).inc()

def track_user_signup():
    """Track new user signup."""
    user_signups_total.inc()

def set_active_users(count):
    """
    Set active users gauge.
    
    Args:
        count: Number of active users
    """
    active_users_gauge.set(count)

def track_external_api_request(service, status_code, duration):
    """
    Track external API request.
    
    Args:
        service: Name of external service (e.g., "payment_gateway", "price_feed")
        status_code: HTTP status code
        duration: Duration of the request in seconds
    """
    external_api_requests_total.labels(service=service, status_code=status_code).inc()
    external_api_request_duration_seconds.labels(service=service).observe(duration)

def track_gold_price_update():
    """Track gold price update."""
    gold_price_updates_total.inc()

@router.get("/metrics")
async def get_metrics():
    """Endpoint to expose Prometheus metrics."""
    return Response(
        content=generate_latest(),
        media_type=CONTENT_TYPE_LATEST,
    )