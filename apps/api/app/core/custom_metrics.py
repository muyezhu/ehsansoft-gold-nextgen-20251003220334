"""
Business KPI Metrics

This module defines Prometheus metrics for key business indicators like:
- Transaction volumes (by type, status)
- Authentication statistics (login success/failure)
- User activity metrics
- System health indicators

These metrics can be used for:
1. Business analytics dashboards
2. Operational alerting
3. Performance monitoring
"""

import time
import logging
from enum import Enum
from typing import Dict, Optional, Union, List

from prometheus_client import Counter, Gauge, Histogram, Summary

logger = logging.getLogger(__name__)

# Transaction volume metrics
TXN_VOLUME_COUNTER = Counter(
    "melligold_business_transaction_volume_total",
    "Total transaction volume by type and currency",
    ["type", "currency", "status"]
)

TXN_VALUE_COUNTER = Counter(
    "melligold_business_transaction_value_total",
    "Total monetary value of transactions by type and currency",
    ["type", "currency", "status"]
)

# Authentication metrics
AUTH_ATTEMPTS_COUNTER = Counter(
    "melligold_business_auth_attempts_total",
    "Total authentication attempts",
    ["result", "method"]  # result: success/failure, method: password/mfa/oauth
)

# User engagement metrics
ACTIVE_USERS_GAUGE = Gauge(
    "melligold_business_active_users",
    "Number of active users by time period",
    ["period"]  # period: daily/weekly/monthly
)

NEW_USERS_COUNTER = Counter(
    "melligold_business_new_users_total",
    "Total number of new user registrations",
    []
)

# System health indicators
API_HEALTH_GAUGE = Gauge(
    "melligold_business_service_health",
    "Health status of critical services (1=healthy, 0=unhealthy)",
    ["service"]  # service: database/redis/auth/pricing
)

# Zero activity alert metrics
LAST_TXN_TIMESTAMP_GAUGE = Gauge(
    "melligold_business_last_transaction_timestamp",
    "Timestamp of the last transaction",
    ["type"]
)


# Helper functions to update metrics
def record_transaction(
    txn_type: str,
    currency: str,
    status: str,
    amount: float,
) -> None:
    """
    Record a business transaction in the metrics.
    
    Args:
        txn_type: Type of transaction (deposit, withdraw, trade)
        currency: Currency code (USD, EUR, XAU)
        status: Status of transaction (completed, pending, failed)
        amount: Monetary value of the transaction
    """
    try:
        # Increment transaction count
        TXN_VOLUME_COUNTER.labels(
            type=txn_type,
            currency=currency,
            status=status
        ).inc()
        
        # Add transaction value
        TXN_VALUE_COUNTER.labels(
            type=txn_type,
            currency=currency,
            status=status
        ).inc(amount)
        
        # Update last transaction timestamp
        LAST_TXN_TIMESTAMP_GAUGE.labels(type=txn_type).set(time.time())
        
    except Exception as e:
        logger.error(f"Error recording transaction metrics: {e}")


def record_auth_attempt(success: bool, method: str = "password") -> None:
    """
    Record an authentication attempt.
    
    Args:
        success: Whether the attempt was successful
        method: Authentication method used
    """
    try:
        result = "success" if success else "failure"
        AUTH_ATTEMPTS_COUNTER.labels(result=result, method=method).inc()
    except Exception as e:
        logger.error(f"Error recording auth metrics: {e}")


def update_active_users(period: str, count: int) -> None:
    """
    Update the active users gauge.
    
    Args:
        period: Time period (daily, weekly, monthly)
        count: Number of active users
    """
    try:
        ACTIVE_USERS_GAUGE.labels(period=period).set(count)
    except Exception as e:
        logger.error(f"Error updating active users metric: {e}")


def record_new_user() -> None:
    """Record a new user registration."""
    try:
        NEW_USERS_COUNTER.inc()
    except Exception as e:
        logger.error(f"Error recording new user metric: {e}")


def update_service_health(service: str, is_healthy: bool) -> None:
    """
    Update the health status of a critical service.
    
    Args:
        service: Service name
        is_healthy: Whether the service is healthy
    """
    try:
        API_HEALTH_GAUGE.labels(service=service).set(1 if is_healthy else 0)
    except Exception as e:
        logger.error(f"Error updating service health metric: {e}") 