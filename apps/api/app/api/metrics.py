from fastapi import APIRouter, Request, Depends, HTTPException, status
from prometheus_client import (
    Counter,
    Gauge,
    Histogram,
    generate_latest,
    CONTENT_TYPE_LATEST,
)
from starlette.responses import Response
import time
import secrets
from ipaddress import ip_address, ip_network

from app.core.config import settings
from app.core.logger import logger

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

# Default internal network range; customizable via settings
INTERNAL_NETWORKS = getattr(settings, "INTERNAL_NETWORKS", ["127.0.0.1/32", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"])

# Generate a secure API key for metrics at startup
if not hasattr(settings, "METRICS_API_KEY"):
    if settings.ENVIRONMENT == "prod":
        # In production, require an explicit API key
        logger.warning("METRICS_API_KEY is not set in production environment. Metrics endpoint will be disabled.")
        METRICS_API_KEY = None
    else:
        # In development/test, auto-generate a key
        METRICS_API_KEY = secrets.token_urlsafe(32)
        logger.info(f"Generated metrics API key for non-production environment: {METRICS_API_KEY}")
else:
    METRICS_API_KEY = settings.METRICS_API_KEY

def is_internal_ip(ip_str: str) -> bool:
    """
    Check if an IP address is in an internal network range.
    
    Args:
        ip_str: IP address string to check
        
    Returns:
        True if the IP is internal, False otherwise
    """
    try:
        client_ip = ip_address(ip_str)
        
        # Check if IP is in any of the internal network ranges
        for network in INTERNAL_NETWORKS:
            if client_ip in ip_network(network):
                return True
                
        return False
    except ValueError:
        # Invalid IP address
        return False

def verify_metrics_access(request: Request):
    """
    Security dependency to verify access to metrics endpoint.
    Checks for internal network or valid API key.
    
    Raises:
        HTTPException: If the request is not authorized
    """
    # Skip security checks in development if configured
    if settings.DEBUG and getattr(settings, "DISABLE_METRICS_AUTH", False):
        return True
        
    # Check if API key is configured
    if not METRICS_API_KEY:
        logger.warning("Attempt to access metrics with no API key configured")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Metrics endpoint is disabled"
        )
    
    # Check client IP
    client_ip = request.client.host if request.client else None
    is_internal = client_ip and is_internal_ip(client_ip)
    
    # Check API key header
    auth_header = request.headers.get("Authorization")
    has_valid_key = auth_header and auth_header.startswith("Bearer ") and secrets.compare_digest(
        auth_header[7:], METRICS_API_KEY
    )
    
    # Allow if either internal IP or valid API key
    if is_internal or has_valid_key:
        return True
        
    # Log unauthorized attempt
    logger.warning(
        "Unauthorized metrics access attempt", 
        extra={
            "client_ip": client_ip,
            "is_internal": is_internal,
            "has_auth_header": bool(auth_header)
        }
    )
    
    # Return 403 Forbidden to avoid revealing which check failed
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Not authorized to access metrics"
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

@router.get("/metrics", dependencies=[Depends(verify_metrics_access)])
async def get_metrics():
    """
    Endpoint to expose Prometheus metrics.
    Secured to only allow access from internal networks or with API key.
    """
    return Response(
        content=generate_latest(),
        media_type=CONTENT_TYPE_LATEST,
    )