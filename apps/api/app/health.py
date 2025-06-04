from saq.worker import async_check_health as saq_check_health
from fastapi import APIRouter, Response, status
from pydantic import BaseModel
from tortoise.exceptions import DBConnectionError
import time
import psutil
import platform
from typing import Dict, Any, Optional

from app.core.logger import logger
from app.worker import queue
from app.core.redis import get_redis_client
from .users.models import User
from app.core.config import settings
from app.core.database import get_db
from app.core.redis import redis_client
import httpx
from app.services.price import get_price_service
from app.services.email import email_service
from app.services.email.health import EmailHealthCheck
from app.ext_services.kyc_provider import KYCProviderClient

router = APIRouter(prefix="/health")


class DatabaseHealth(BaseModel):
    is_online: bool = True
    latency_ms: Optional[float] = None
    connection_pool_used: Optional[int] = None
    read_success: bool = True


class RedisHealth(BaseModel):
    is_online: bool = True
    latency_ms: Optional[float] = None
    version: Optional[str] = None


class SystemHealth(BaseModel):
    cpu_usage_percent: float
    memory_usage_percent: float
    disk_usage_percent: float
    python_version: str


class APIHealth(BaseModel):
    database: DatabaseHealth = DatabaseHealth()
    redis: RedisHealth = RedisHealth()
    saq_worker_is_online: bool = True
    system: SystemHealth
    status: str = "healthy"


@router.get(
    "/",
    response_model=APIHealth,
    responses={
        503: {"description": "Some or all services are unavailable", "model": APIHealth}
    },
)
async def check_health(response: Response):
    """
    Enhanced health check endpoint that checks the health of database, Redis, SAQ worker, 
    and system resources. Returns detailed metrics about each component.
    """
    logger.info("Health Check⛑")
    system_health = get_system_health()
    health = APIHealth(system=system_health)
    is_healthy = True

    # Database check with latency metrics
    start_time = time.time()
    try:
        # Try to execute a simple query to test database connectivity
        count = await User.all().count()
        
        # Calculate latency
        health.database.latency_ms = round((time.time() - start_time) * 1000, 2)
        
        # Here we would add connection pool metrics if available
        # health.database.connection_pool_used = await get_db_connection_pool_info()
        
    except DBConnectionError:
        health.database.is_online = False
        health.database.read_success = False
        logger.exception("Database connection failed")
        is_healthy = False
    except Exception as e:
        health.database.read_success = False
        logger.exception(f"Database check failed: {str(e)}")
        is_healthy = False

    # Redis check with latency metrics
    start_time = time.time()
    try:
        redis_client = await get_redis_client()
        ping_response = await redis_client.ping()
        
        if ping_response:
            # Calculate latency
            health.redis.latency_ms = round((time.time() - start_time) * 1000, 2)
            
            # Get Redis info
            redis_info = await redis_client.info()
            health.redis.version = redis_info.get("redis_version", "unknown")
        else:
            health.redis.is_online = False
            is_healthy = False
    except Exception as e:
        health.redis.is_online = False
        logger.exception(f"Redis check failed: {str(e)}")
        is_healthy = False

    # SAQ worker check
    try:
        code = await saq_check_health(queue)
        if code == 1:
            health.saq_worker_is_online = False
            logger.error("SAQ worker is not online")
            is_healthy = False
    except Exception as e:
        health.saq_worker_is_online = False
        logger.exception(f"SAQ worker check failed: {str(e)}")
        is_healthy = False

    # Set overall status
    health.status = "healthy" if is_healthy else "degraded"

    if not is_healthy:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    
    return health


def get_system_health() -> SystemHealth:
    """
    Collect system resource usage metrics.
    """
    return SystemHealth(
        cpu_usage_percent=psutil.cpu_percent(),
        memory_usage_percent=psutil.virtual_memory().percent,
        disk_usage_percent=psutil.disk_usage('/').percent,
        python_version=platform.python_version()
    )


"""
Health check module for monitoring system health and service availability.

This module provides health check functions for all critical services and dependencies
used by the MelliGold API including:
- Database connection
- Redis connection 
- External services
- Cache status
"""
import logging
from typing import Dict, Any, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import text
from fastapi import Depends, HTTPException, status

from app.core.config import settings
from app.core.database import get_db
from app.core.redis import redis_client

logger = logging.getLogger(__name__)

# Status constants
STATUS_HEALTHY = "healthy"
STATUS_DEGRADED = "degraded"
STATUS_UNHEALTHY = "unhealthy"


async def check_database_health(db: AsyncSession) -> Dict[str, Any]:
    """
    Check if the database connection is working.
    
    Args:
        db: Database session
        
    Returns:
        Dict with status and metadata
    """
    start_time = time.time()
    status = STATUS_HEALTHY
    details = {}
    
    try:
        # Execute simple query to verify database connection
        result = await db.execute(text("SELECT 1"))
        row = result.scalar()
        
        if row != 1:
            status = STATUS_UNHEALTHY
            details["error"] = "Database returned unexpected result"
    except Exception as e:
        status = STATUS_UNHEALTHY
        details["error"] = str(e)
        logger.error(f"Database health check failed: {str(e)}")
    
    response_time = time.time() - start_time
    details["response_time_ms"] = round(response_time * 1000, 2)
    
    return {
        "status": status,
        "details": details
    }


async def check_redis_health() -> Dict[str, Any]:
    """
    Check if Redis is available and responsive.
    
    Returns:
        Dict with status and metadata
    """
    start_time = time.time()
    status = STATUS_HEALTHY
    details = {}
    
    try:
        # Perform ping to check Redis connection
        pong = await redis_client.ping()
        
        if not pong:
            status = STATUS_UNHEALTHY
            details["error"] = "Redis did not respond to PING"
    except Exception as e:
        status = STATUS_UNHEALTHY
        details["error"] = str(e)
        logger.error(f"Redis health check failed: {str(e)}")
    
    response_time = time.time() - start_time
    details["response_time_ms"] = round(response_time * 1000, 2)
    
    return {
        "status": status,
        "details": details
    }


async def check_external_services() -> Dict[str, Any]:
    """
    Check if critical external services are accessible.
    
    Returns:
        Dict with status of each external service
    """
    services = {
        "price_api": {"status": STATUS_HEALTHY},
        "sumsub_kyc": {"status": STATUS_HEALTHY},
        "email_service": {"status": STATUS_HEALTHY},
    }

    # ----- Price API -----
    price_start = time.time()
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            headers = {}
            if settings.PRIMARY_PRICE_API_KEY:
                headers["x-api-key"] = settings.PRIMARY_PRICE_API_KEY
            await client.get(settings.PRIMARY_PRICE_API_URL, headers=headers)
    except Exception as e:
        services["price_api"]["status"] = STATUS_UNHEALTHY
        services["price_api"]["error"] = str(e)
        logger.error(f"Price API health check failed: {e}")
    services["price_api"]["latency_ms"] = round((time.time() - price_start) * 1000, 2)

    # ----- SumSub KYC -----
    sumsub_start = time.time()
    try:
        async with httpx.AsyncClient(timeout=float(settings.SUMSUB_TIMEOUT)) as client:
            await client.head(settings.SUMSUB_API_URL)
    except Exception as e:
        services["sumsub_kyc"]["status"] = STATUS_UNHEALTHY
        services["sumsub_kyc"]["error"] = str(e)
        logger.error(f"SumSub health check failed: {e}")
    services["sumsub_kyc"]["latency_ms"] = round((time.time() - sumsub_start) * 1000, 2)

    # ----- Email Service -----
    email_start = time.time()
    try:
        checker = EmailHealthCheck(email_service)
        email_result = await checker.check_service()
        services["email_service"]["enabled"] = email_result.get("enabled", False)
        if not email_result.get("status"):
            services["email_service"]["status"] = STATUS_UNHEALTHY
            services["email_service"]["error"] = email_result.get("message")
    except Exception as e:
        services["email_service"]["status"] = STATUS_UNHEALTHY
        services["email_service"]["error"] = str(e)
        logger.error(f"Email service health check failed: {e}")
    services["email_service"]["latency_ms"] = round((time.time() - email_start) * 1000, 2)
    
    overall_status = STATUS_HEALTHY
    for service, health in services.items():
        if health["status"] == STATUS_UNHEALTHY:
            overall_status = STATUS_UNHEALTHY
        elif health["status"] == STATUS_DEGRADED and overall_status != STATUS_UNHEALTHY:
            overall_status = STATUS_DEGRADED
    
    return {
        "status": overall_status,
        "services": services
    }


async def get_system_health(db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    """
    Get comprehensive health status of all system components.
    
    Args:
        db: Database session
        
    Returns:
        Dict with overall status and individual component statuses
    """
    # Start with healthy status
    overall_status = STATUS_HEALTHY
    
    # Check database health
    db_health = await check_database_health(db)
    if db_health["status"] != STATUS_HEALTHY:
        overall_status = STATUS_DEGRADED
    
    # Check Redis health
    redis_health = await check_redis_health()
    if redis_health["status"] != STATUS_HEALTHY:
        overall_status = STATUS_DEGRADED
    
    # Check external services
    external_services_health = await check_external_services()
    if external_services_health["status"] != STATUS_HEALTHY:
        if external_services_health["status"] == STATUS_UNHEALTHY:
            overall_status = STATUS_UNHEALTHY
        else:
            overall_status = STATUS_DEGRADED
    
    # Compile health check results
    health = {
        "status": overall_status,
        "version": settings.VERSION,
        "timestamp": time.time(),
        "environment": settings.ENVIRONMENT,
        "components": {
            "database": db_health,
            "redis": redis_health,
            "external_services": external_services_health,
        }
    }
    
    return health


def is_system_healthy() -> bool:
    """
    Quick check if the system is healthy (to be used by dependencies).
    
    Returns:
        Boolean indicating if system is in healthy state
    """
    # For now, rely on cached health status - can be expanded later
    # to actually perform quick health checks
    
    # Default to True for now
    return True
