"""
Health check endpoints to monitor system status.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.health import get_system_health

router = APIRouter()


@router.get("/health", response_model=dict)
async def health_check(db: AsyncSession = Depends(get_db)):
    """
    Get system health status.
    
    This endpoint provides a comprehensive health check of all system components
    including database, Redis, and external services. It returns overall system
    health along with detailed status for each component.
    
    Returns:
        JSON with health status information
    """
    return await get_system_health(db)


@router.get("/health/database", response_model=dict)
async def database_health_check(db: AsyncSession = Depends(get_db)):
    """
    Check database health.
    
    Returns:
        JSON with database health status
    """
    from app.health import check_database_health
    return await check_database_health(db)


@router.get("/health/redis", response_model=dict)
async def redis_health_check():
    """
    Check Redis health.
    
    Returns:
        JSON with Redis health status
    """
    from app.health import check_redis_health
    return await check_redis_health()


@router.get("/health/external", response_model=dict)
async def external_services_health_check():
    """
    Check health of external services.
    
    Returns:
        JSON with external services health status
    """
    from app.health import check_external_services
    return await check_external_services() 