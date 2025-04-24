"""
Main FastAPI application entry point.
"""
import logging
import sentry_sdk
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware

from app.core.config import settings
from app.lifetime import startup, shutdown, register_startup_and_shutdown_events
from app.core.redis import setup_redis
from app.core.rate_limit import add_rate_limit_headers
from app.services.prices import start_price_updater, router as prices_router
from app.services.auth import router as auth_router
from app.services.users import router as users_router
from app.services.notifications import router as notifications_router
from app.services.health import router as health_router
from app.services.profiles import router as profiles_router
from app.services.orders import router as orders_router
from app.services.ws import router as ws_router
from app.services.security import router as security_router
from app.services.kyc import router as kyc_router
from app.services.search import router as search_router
from app.routers.withdraw import router as withdraw_router
from app.routers.contact import router as contact_router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Initialize Sentry if configured
if settings.ENVIRONMENT == "production" and settings.SENTRY_DSN:
    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        environment=settings.ENVIRONMENT,
        traces_sample_rate=0.1,
    )
    logger.info("Sentry initialized")


def create_app() -> FastAPI:
    """
    Create the FastAPI application with all dependencies and middleware.
    """
    _app = FastAPI(
        title=settings.PROJECT_NAME,
        description=settings.PROJECT_DESCRIPTION,
        version=settings.VERSION,
        docs_url="/api/docs" if settings.ENVIRONMENT != "production" else None,
        redoc_url="/api/redoc" if settings.ENVIRONMENT != "production" else None,
        openapi_url="/api/openapi.json" if settings.ENVIRONMENT != "production" else None,
    )

    # Register startup and shutdown events
    register_startup_and_shutdown_events(_app)

    # Set up Redis
    setup_redis(_app)

    # Start the price updater
    _app.on_event("startup")(start_price_updater)

    # Add CORS middleware
    _app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Add GZip middleware for compression
    _app.add_middleware(GZipMiddleware, minimum_size=1000)

    # Add trusted host middleware if configured
    if settings.TRUSTED_HOSTS:
        _app.add_middleware(
            TrustedHostMiddleware,
            allowed_hosts=settings.TRUSTED_HOSTS,
        )
        
    # Add rate limit headers middleware
    _app.middleware("http")(add_rate_limit_headers)

    # Include routers
    _app.include_router(health_router, prefix="/api/v1")
    _app.include_router(auth_router, prefix="/api/v1")
    _app.include_router(users_router, prefix="/api/v1")
    _app.include_router(notifications_router, prefix="/api/v1")
    _app.include_router(profiles_router, prefix="/api/v1")
    _app.include_router(orders_router, prefix="/api/v1")
    _app.include_router(prices_router, prefix="/api/v1")
    _app.include_router(search_router, prefix="/api/v1")
    _app.include_router(withdraw_router, prefix="/api/v1")
    _app.include_router(contact_router, prefix="/api/v1")
    _app.include_router(ws_router, prefix="/ws")
    _app.include_router(security_router, prefix="/api/v1")
    _app.include_router(kyc_router, prefix="/api/v1")

    return _app


app = create_app()
