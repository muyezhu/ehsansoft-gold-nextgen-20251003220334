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
