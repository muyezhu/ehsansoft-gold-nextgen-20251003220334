"""
Enhanced Prometheus metrics for MelliGold API.
This module provides functions to instrument the application with detailed metrics.
"""
from prometheus_client import Counter, Gauge, Histogram, Summary
from prometheus_fastapi_instrumentator import Instrumentator, metrics
from prometheus_fastapi_instrumentator.metrics import Info
from typing import Callable

# Create custom metrics beyond what the instrumentator provides
DB_QUERY_DURATION = Histogram(
    name="db_query_duration_seconds",
    documentation="Duration of database queries in seconds",
    labelnames=["operation", "table"],
    buckets=(0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1.0, 2.5, 5.0)
)

REDIS_OPERATION_DURATION = Histogram(
    name="redis_operation_duration_seconds",
    documentation="Duration of Redis operations in seconds",
    labelnames=["operation"],
    buckets=(0.001, 0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5)
)

CACHE_HIT_TOTAL = Counter(
    name="cache_hit_total",
    documentation="Total number of cache hits",
    labelnames=["cache_name"]
)

CACHE_MISS_TOTAL = Counter(
    name="cache_miss_total",
    documentation="Total number of cache misses",
    labelnames=["cache_name"]
)

USER_LOGIN_TOTAL = Counter(
    name="user_login_total",
    documentation="Total number of user logins",
    labelnames=["success"]
)

API_ERRORS_TOTAL = Counter(
    name="api_errors_total",
    documentation="Total number of API errors",
    labelnames=["endpoint", "method", "error_type"]
)

GOLD_PRICE_GAUGE = Gauge(
    name="gold_price_usd",
    documentation="Current gold price in USD"
)

ORDER_PROCESSING_DURATION = Histogram(
    name="order_processing_duration_seconds",
    documentation="Time taken to process orders",
    labelnames=["order_type", "status"],
    buckets=(0.1, 0.5, 1.0, 2.5, 5.0, 7.5, 10.0, 15.0, 30.0, 60.0, 120.0)
)

def transaction_count_metric() -> Callable[[Info], None]:
    """
    Create a metric for tracking transaction counts by status.
    """
    TRANSACTION_COUNT = Counter(
        name="transactions_total",
        documentation="Count of transactions by type and status",
        labelnames=["type", "status"]
    )
    
    def instrumentation(info: Info) -> None:
        """
        Extract transaction information from the request and update metrics.
        """
        if info.request.url.path.startswith("/api/v1/transactions"):
            if info.response is not None and info.response.status_code < 400:
                # For successful transactions only
                if info.request.method == "POST":
                    # This would be a new transaction
                    try:
                        # Try to extract transaction type from request body
                        # This is a simplification - in practice you'd extract this from the
                        # actual request body which might not be available in this context
                        TRANSACTION_COUNT.labels(
                            type="purchase", 
                            status="initiated"
                        ).inc()
                    except Exception:
                        # If we can't parse the body, use a generic label
                        TRANSACTION_COUNT.labels(
                            type="unknown", 
                            status="initiated"
                        ).inc()
    
    return instrumentation

def setup_metrics_instrumentator() -> Instrumentator:
    """
    Configure and return a Prometheus instrumentator for FastAPI.
    """
    instrumentator = Instrumentator()
    
    # Add default metrics
    instrumentator.add(metrics.request_size(metric_namespace="melligold", metric_subsystem="api"))
    instrumentator.add(metrics.response_size(metric_namespace="melligold", metric_subsystem="api"))
    instrumentator.add(metrics.latency(metric_namespace="melligold", metric_subsystem="api"))
    instrumentator.add(metrics.requests(metric_namespace="melligold", metric_subsystem="api"))
    
    # Add custom metrics
    instrumentator.add(transaction_count_metric())
    
    # Add custom handler to capture errors
    def error_metric(info: Info) -> None:
        if info.response is not None and info.response.status_code >= 400:
            API_ERRORS_TOTAL.labels(
                endpoint=info.request.url.path,
                method=info.request.method,
                error_type=f"{info.response.status_code}"
            ).inc()
    
    instrumentator.add(error_metric)
    
    return instrumentator 