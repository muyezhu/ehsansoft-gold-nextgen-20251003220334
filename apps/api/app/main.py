"""
Main FastAPI application entry point.
"""
import logging
import sentry_sdk
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
import uvicorn
from contextlib import asynccontextmanager
from sqlmodel import SQLModel

from app.core.config import settings
from app.lifetime import startup, shutdown, register_startup_and_shutdown_events
from app.core.redis import setup_redis
from app.core.kafka import setup_kafka
from app.core.metrics import setup_metrics_instrumentator
from app.core.logger import LoggingMiddleware
from app.core.rate_limit import add_rate_limit_headers
from app.middleware.admin_auth import AdminAuthMiddleware
from app.services.prices import start_price_updater, router as prices_router, run_price_updater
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
from app.routers.balance_history import router as balance_history_router
from app.routers.sensitive_data import router as sensitive_data_router
from app.routers.sse import router as sse_router
from app.routers.deposit import router as deposit_router
from app.routers.withdrawal import router as withdrawal_router
from .api import v1_router
from .api.metrics import router as metrics_router
from app.database import engine
from app.middleware import metrics
from app.routers import health, prices, users, wallet, orders
from app.services import market_data, payments, admin
from app.middleware.rate_limit import RateLimitMiddleware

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

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: run the background price updater task
    price_updater_task = run_price_updater()
    logger.info("Price updater started")
    
    # Create tables
    SQLModel.metadata.create_all(engine)
    
    # Initialize Prometheus metrics middleware
    metrics.init_app(app)
    
    # Update the user count metric on startup
    from app.middleware.metrics import USER_COUNT
    from app.models.user import User
    from app.database import get_session
    
    # Get the session
    session = next(get_session())
    
    # Count active users
    active_users = session.query(User).filter(User.is_active == True).count()
    USER_COUNT.labels(status="active").set(active_users)
    
    # Count inactive users
    inactive_users = session.query(User).filter(User.is_active == False).count()
    USER_COUNT.labels(status="inactive").set(inactive_users)
    
    # Close the session
    session.close()
    
    yield
    
    # Shutdown: cancel the background task
    price_updater_task.cancel()
    logger.info("Price updater stopped")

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
        lifespan=lifespan,
    )

    # Register startup and shutdown events
    register_startup_and_shutdown_events(_app)

    # Set up Redis
    setup_redis(_app)
    
    # Set up Kafka
    setup_kafka(_app)

    # Start the price updater
    _app.on_event("startup")(start_price_updater)

    # Set up enhanced Prometheus metrics
    instrumentator = setup_metrics_instrumentator()
    instrumentator.instrument(_app).expose(_app, include_in_schema=False, endpoint="/metrics")

    # Add logging middleware for request tracing
    _app.add_middleware(LoggingMiddleware)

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

    # Add Admin Auth middleware to enforce authentication for all admin routes
    _app.add_middleware(AdminAuthMiddleware)

    # Add trusted host middleware if configured
    if settings.TRUSTED_HOSTS:
        _app.add_middleware(
            TrustedHostMiddleware,
            allowed_hosts=settings.TRUSTED_HOSTS,
        )
        
    # Add rate limit headers middleware
    _app.middleware("http")(add_rate_limit_headers)

    # Add rate limiting middleware
    _app.add_middleware(RateLimitMiddleware)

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
    _app.include_router(balance_history_router, prefix="/api/v1")
    _app.include_router(sensitive_data_router, prefix="/api/v1")
    _app.include_router(sse_router, prefix="/api/v1")
    _app.include_router(deposit_router, prefix="/api/v1")
    _app.include_router(withdrawal_router, prefix="/api/v1")
    _app.include_router(ws_router, prefix="/ws")
    _app.include_router(security_router, prefix="/api/v1")
    _app.include_router(kyc_router, prefix="/api/v1")
    _app.include_router(v1_router, prefix="/api/v1")
    _app.include_router(market_data.router, prefix="/api/v1")
    _app.include_router(payments.router, prefix="/api/v1")
    _app.include_router(admin.router, prefix="/api/v1")

    return _app

app = create_app()

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.get("/")
async def root():
    return {"message": "Welcome to MelliGold API"}

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )
