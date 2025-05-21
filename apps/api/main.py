"""
Main FastAPI application for MelliGold NextGen API.
Sets up the application with middleware, routers, and event handlers.
"""
import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from core.config import settings
from core.redis import redis_client, RateLimitConfig
from core.logger import get_logger
from middleware.rate_limiter import RateLimitMiddleware
from api.v1.api import api_router

# Create logger
logger = get_logger(__name__)


# Create FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="MelliGold NextGen API - Gold Trading Platform",
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json" if settings.ENABLE_SWAGGER else None,
    docs_url="/docs" if settings.ENABLE_SWAGGER else None,
    redoc_url="/redoc" if settings.ENABLE_SWAGGER else None,
    debug=settings.DEBUG,
)


# Set up CORS middleware
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=settings.ALLOW_CREDENTIALS,
        allow_methods=settings.ALLOW_METHODS,
        allow_headers=settings.ALLOW_HEADERS,
    )


# Add rate limiting middleware
rate_limit_config = RateLimitConfig(
    requests_per_minute=settings.RATE_LIMIT_PER_MINUTE,
    requests_per_hour=settings.RATE_LIMIT_PER_HOUR,
    requests_per_day=settings.RATE_LIMIT_PER_DAY,
    burst_limit=settings.RATE_LIMIT_BURST,
    trusted_ips=settings.RATE_LIMIT_TRUSTED_IPS,
    admin_exempt=True,
)

app.add_middleware(
    RateLimitMiddleware,
    config=rate_limit_config,
    exclude_paths=[
        "/docs", 
        "/redoc", 
        "/openapi.json", 
        "/metrics", 
        "/health",
        f"{settings.API_V1_PREFIX}/health",
    ],
)


# Add request ID middleware
@app.middleware("http")
async def add_request_id_middleware(request: Request, call_next):
    """Add request ID to each request for traceability."""
    request_id = request.headers.get("X-Request-ID", f"req-{time.time()}")
    request.state.request_id = request_id
    
    try:
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response
    except Exception as e:
        logger.exception(f"Unhandled exception: {str(e)}", extra={"request_id": request_id})
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error", "request_id": request_id}
        )


# Include API router
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


# Add health check endpoint
@app.get("/health", tags=["health"])
async def health_check():
    """Check the health of the API and its dependencies."""
    # Initialize health status dictionary
    health = {
        "status": "healthy",
        "version": settings.VERSION,
        "timestamp": time.time(),
        "dependencies": {
            "redis": None,
        }
    }
    
    # Check Redis health
    try:
        redis_health = await redis_client.get_health()
        health["dependencies"]["redis"] = redis_health
        
        # Update overall status if Redis is unhealthy
        if redis_health["status"] == "unhealthy":
            health["status"] = "degraded"
    except Exception as e:
        health["dependencies"]["redis"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        health["status"] = "degraded"
    
    return health


# Add startup event handler
@app.on_event("startup")
async def startup_event():
    """Execute startup tasks."""
    logger.info("Starting MelliGold NextGen API")
    
    # Validate that no default secrets are used in production
    # This will abort startup if any secrets match defaults
    logger.info("Validating security configuration...")
    settings.validate_production_secrets()
    logger.info("Security configuration validated successfully")
    
    # Initialize Redis client
    await redis_client.initialize()
    logger.info("Redis client initialized")


# Add shutdown event handler
@app.on_event("shutdown")
async def shutdown_event():
    """Execute shutdown tasks."""
    logger.info("Shutting down MelliGold NextGen API")
    
    # Close Redis client
    await redis_client.close()
    logger.info("Redis client closed") 