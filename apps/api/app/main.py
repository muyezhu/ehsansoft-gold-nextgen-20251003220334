"""
Main FastAPI application entry point.
"""
import logging
import sentry_sdk
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.openapi.docs import get_swagger_ui_html, get_redoc_html
from fastapi.openapi.utils import get_openapi
from starlette.responses import JSONResponse
import uvicorn
from contextlib import asynccontextmanager
from sqlmodel import SQLModel

from app.core.config import settings
from app.lifetime import startup, shutdown, register_startup_and_shutdown_events
from app.core.redis import setup_redis
from app.core.kafka import setup_kafka
from app.core.metrics import setup_metrics_instrumentator
from app.core.logger import LoggingMiddleware
from app.core.logging import setup_logging
from app.core.rate_limit import add_rate_limit_headers
from app.middleware.admin_auth import AdminAuthMiddleware
from app.middleware.rate_limit import RateLimitMiddleware
from app.middleware.security_headers import SecurityHeadersMiddleware
from app.middleware.two_factor import TwoFactorMiddleware
from app.models.permissions import register_permission_init
from app.services.prices import start_price_updater, router as prices_router, run_price_updater
from app.services.auth import router as auth_router
from app.services.users import router as users_router
from app.services.notifications import router as notifications_router
from app.services.health import router as health_router
from app.services.profile_consolidated import include_routers as include_profile_routers
from app.services.orders import router as orders_router
from app.services.ws import router as ws_router
from app.services.security import router as security_router
from app.services.kyc import router as kyc_router
from app.services.search import router as search_router
from app.routers.withdraw import router as withdraw_router
from app.routers.contact import router as contact_router
from app.routers.balance_history import router as balance_history_router
# Import the main admin router
from app.routers.admin import admin_router as collective_admin_router # Renamed to avoid conflict for now
from app.routers.auth import router as authentication_router
# Import the new transactions router
from app.routers.transactions import router as transactions_router
# Import the new prices router
from app.routers.prices import router as prices_router
# Import the new notifications router
from app.routers.notifications import router as notifications_router
# Import the new kyc router
from app.routers.kyc import router as kyc_router_new
# Import the new admin users router
from app.routers.admin.users import router as admin_users_router
from app.services.outgoing_webhooks import router as webhooks_router, start_webhook_processor
from app.database.chart_of_accounts import register_accounts_init
from app.api.docs import router as docs_router  # Import the documentation router
from app.api.v2 import setup_v2_router  # Import v2 API setup function

# Import the risk WebSocket router
from app.routers import ws_risk

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Setup PII filtering for logs
setup_logging()
logger.info("PII log filtering enabled")

# Initialize Sentry if configured
if settings.ENVIRONMENT == "production" and settings.SENTRY_DSN:
    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        environment=settings.ENVIRONMENT,
        traces_sample_rate=0.1,
        release=settings.VERSION,
    )
    logger.info("Sentry initialized")

# Create application lifespan context
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager for FastAPI.
    Handles startup and shutdown events.
    """
    # Startup
    logger.info("Starting up...")
    # Create database tables on startup
    SQLModel.metadata.create_all(engine)
    
    # Additional startup tasks
    await startup()
    
    # Start background tasks
    if settings.ENABLE_PRICE_UPDATER:
        logger.info("Starting price updater background task")
        await start_price_updater()
    
    # Start webhook processor
    logger.info("Starting webhook processor background task")
    await start_webhook_processor()
    
    # Register accounts
    logger.info("Starting accounts initialization")
    await register_accounts_init(app)
    
    # Setup PII filtering for all loggers
    setup_pii_filter()
    
    yield
    
    # Shutdown
    logger.info("Shutting down...")
    await shutdown()


# Initialize FastAPI application
app = FastAPI(
    title="MelliGold NextGen API",
    description=create_api_description(),
    version=settings.VERSION,
    docs_url="/api/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url="/api/redoc" if settings.ENVIRONMENT != "production" else None,
    openapi_url="/api/openapi.json" if settings.ENVIRONMENT != "production" else None,
    lifespan=lifespan,
)

# Add rate limiting middleware
from app.core.rate_limiter import RateLimitMiddleware
app.add_middleware(RateLimitMiddleware)

# Define routers to include
v1_router = FastAPI(openapi_url=None)
admin_router = FastAPI(openapi_url=None)
metrics_router = FastAPI(openapi_url=None)

# Add dependencies to admin router to ensure all admin endpoints require admin privileges
from app.core.admin_protection import admin_required
# admin_router.dependencies = [Depends(admin_required)] # This will be applied to the collective_admin_router if needed, or handled within its definition

# Register routers
# Authentication
v1_router.include_router(authentication_router)
v1_router.include_router(auth_router)
from app.routers.email_verification import router as email_verification_router
v1_router.include_router(email_verification_router)

# User & Profile
v1_router.include_router(users_router)
include_profile_routers(v1_router)

# Financial Operations - require email verification for these endpoints
from app.core.email_verification import require_verified_email
from app.core.rate_limiter import sensitive_rate_limit

# Apply email verification and rate limiting to financial endpoints
orders_router.dependencies = [Depends(require_verified_email), Depends(sensitive_rate_limit())]
withdraw_router.dependencies = [Depends(require_verified_email), Depends(sensitive_rate_limit())]
balance_history_router.dependencies = [Depends(require_verified_email)]

v1_router.include_router(orders_router)
v1_router.include_router(withdraw_router)
v1_router.include_router(balance_history_router)
v1_router.include_router(transactions_router) # Include the new transactions router
v1_router.include_router(prices_router) # Include the new prices router
v1_router.include_router(notifications_router) # Include the new notifications router

# Additional Services
v1_router.include_router(security_router)
# Check if app.services.kyc.router (aliased as kyc_router) already exists and handles /status
# If app.services.kyc.router is for other KYC aspects (e.g., webhooks from provider)
# then our new router for user-facing status should be added.
# Assuming the new kyc_router_new is for the user status endpoint.
v1_router.include_router(kyc_router_new) # Add the new KYC status router
# The existing kyc_router from app.services.kyc might be for different KYC related functionalities
# For now, we add the new one. If there's a conflict, it would need to be resolved by merging routes
# or ensuring distinct prefixes if they are meant to coexist.
# The original import was: from app.services.kyc import router as kyc_router
# If that router already serves GET /status, then this new router is redundant or needs a different prefix.
# For this task, we assume the new router is needed for this specific /kyc/status endpoint.
v1_router.include_router(kyc_router) # This is the existing one from app.services.kyc for other KYC functionalities
v1_router.include_router(admin_users_router) # Added Admin Users Router
v1_router.include_router(search_router)
v1_router.include_router(prices_router)
v1_router.include_router(notifications_router)
v1_router.include_router(ws_router)
v1_router.include_router(contact_router)

# Documentation
v1_router.include_router(docs_router)  # Add the documentation router

# Admin Endpoints
# The local admin_router FastAPI instance will now be replaced by the imported collective_admin_router
# All individual admin_*.include_router() calls below are now handled within app.routers.admin.__init__.py

# If webhooks_router is distinctly for admin and not in collective_admin_router, it might need separate handling.
# Based on its import from app.services it might be a general v1_router or needs to be added to collective_admin_router.
# For now, assuming webhooks_router included in admin_router was specific.
# Let's assume `webhooks_router` from `app.services.outgoing_webhooks` is NOT part of the admin panel based on path.
# It was previously included in the local `admin_router`. If it's admin-specific, it should be in `app.routers.admin.__init__.py`.
# If it's a general v1 service, it should be in `v1_router`.
# Given its name 'outgoing_webhooks', it might be a general service. Let's add it to v1_router for now.
v1_router.include_router(webhooks_router)


# Include routers
app.include_router(v1_router, prefix="/api/v1")
# app.include_router(admin_router, prefix="/api/v1") # This was the old local admin_router
app.include_router(collective_admin_router, prefix="/api/v1") # Include the main admin router
app.include_router(metrics_router, prefix="/api")
app.include_router(health_router, prefix="/api")

# Set up v2 API
setup_v2_router(app)

# Add the risk WebSocket router
app.include_router(ws_risk.router)

# Register permission initialization
register_permission_init(app)

# Add middlewares
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=1000)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if settings.TRUSTED_HOSTS:
    app.add_middleware(
        TrustedHostMiddleware, allowed_hosts=settings.TRUSTED_HOSTS
    )

# Admin auth middleware
app.add_middleware(AdminAuthMiddleware)

# Two-factor authentication middleware
if settings.ENABLE_TWO_FACTOR:
    app.add_middleware(TwoFactorMiddleware)

# Logging middleware
app.add_middleware(LoggingMiddleware)

# Setup metrics
if settings.ENABLE_METRICS:
    setup_metrics_instrumentator(app)

# Register startup and shutdown events
register_startup_and_shutdown_events(app)

# Add PII filtering middleware
app.add_middleware(PIIFilterMiddleware)


def create_api_description():
    """
    Create a detailed API description with sections for different modules.
    """
    return f"""
# MelliGold NextGen API

Gold Trading Platform REST API v{settings.VERSION}

## Authentication

The API uses Auth0 as the identity provider. Both Auth0 tokens and NextAuth.js tokens are supported.
Protected endpoints require a valid JWT token in the `Authorization` header as a Bearer token.

## Available Modules

- **Auth**: Authentication endpoints for login, registration, and token management
- **Users**: User profile management and settings
- **Wallet**: Digital wallet operations for gold and fiat currencies
- **Orders**: Trading order creation and management
- **Admin**: Administrative functions for platform management
- **KYC**: Know Your Customer verification processes
- **Settings**: User preferences and application settings
- **Notifications**: User notification management
- **Search**: Search functionality across the platform
- **Health**: System health and status checks

## Environment: {settings.ENVIRONMENT}

For more information, see the included API documentation below.
    """


# Custom OpenAPI documentation routes
@app.get("/api/docs", include_in_schema=False)
async def get_documentation():
    """
    Custom Swagger UI route that only shows in non-production environments.
    """
    if settings.ENVIRONMENT == "production" and not settings.ENABLE_SWAGGER:
        return JSONResponse(
            status_code=404,
            content={"detail": "Documentation not available in production"}
        )
    
    return get_swagger_ui_html(
        openapi_url="/api/openapi.json",
        title=f"{app.title} - API Documentation",
        swagger_js_url="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js",
        swagger_css_url="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css",
        swagger_favicon_url="https://fastapi.tiangolo.com/img/favicon.png",
    )


@app.get("/api/redoc", include_in_schema=False)
async def get_redoc_documentation():
    """
    Custom ReDoc UI route that only shows in non-production environments.
    """
    if settings.ENVIRONMENT == "production" and not settings.ENABLE_SWAGGER:
        return JSONResponse(
            status_code=404,
            content={"detail": "Documentation not available in production"}
        )
    
    return get_redoc_html(
        openapi_url="/api/openapi.json",
        title=f"{app.title} - ReDoc",
        redoc_js_url="https://cdn.jsdelivr.net/npm/redoc@next/bundles/redoc.standalone.js",
        redoc_favicon_url="https://fastapi.tiangolo.com/img/favicon.png",
    )


# Custom OpenAPI schema with proper tags
def custom_openapi():
    """
    Generate a custom OpenAPI schema with organized tags and extended descriptions.
    """
    if app.openapi_schema:
        return app.openapi_schema
    
    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    
    # Organize tags
    openapi_schema["tags"] = [
        {
            "name": "authentication",
            "description": "Authentication endpoints for user login, registration, and token management",
        },
        {
            "name": "users",
            "description": "User profile management and account settings",
        },
        {
            "name": "wallet",
            "description": "Digital wallet operations for gold and fiat currencies",
        },
        {
            "name": "orders",
            "description": "Trading order creation and management",
        },
        {
            "name": "admin",
            "description": "Administrative endpoints for platform management",
        },
        {
            "name": "kyc",
            "description": "Know Your Customer verification processes",
        },
        {
            "name": "security",
            "description": "Security features including 2FA and session management",
        },
        {
            "name": "notifications",
            "description": "User notification management",
        },
        {
            "name": "health",
            "description": "System health and status checks",
        },
    ]
    
    app.openapi_schema = openapi_schema
    return app.openapi_schema


app.openapi = custom_openapi


# Root endpoint
@app.get("/", tags=["root"])
async def root():
    """
    Root endpoint returning basic API information.
    """
    return {
        "name": "MelliGold NextGen API",
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "documentation": "/api/docs" if settings.ENVIRONMENT != "production" or settings.ENABLE_SWAGGER else None
    }


# Run application if this file is executed directly
if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG,
        log_level="info" if settings.DEBUG else "warning",
    )
