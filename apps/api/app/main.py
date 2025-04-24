import sentry_sdk
from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from sentry_sdk.integrations.asgi import SentryAsgiMiddleware
from sentry_sdk.integrations.logging import LoggingIntegration
from sentry_sdk.integrations.redis import RedisIntegration


from .core.auth import get_auth_router
from .core.config import settings, Environment
from .core.security_headers import add_security_headers
from .db.config import register_db
from .health import router as health_check_router
from .lifetime import startup
from .users.routes import router as users_router
from .auth.routes import router as auth0_router
from app.services import (
    pages,
    prices,
    search,
    notifications,
    wallet,
    orders,
    cards,
    profile,
    transactions,
)



def get_application() -> FastAPI:
    _app = FastAPI(
        title="api",
        description="",
        debug=settings.DEBUG,
        version=settings.VERSION,
        docs_url=settings.DOCS_URL,
        openapi_url=settings.OPENAPI_URL,
        redoc_url=None,
    )
    _app.include_router(get_auth_router())
    _app.include_router(auth0_router)
    _app.include_router(users_router)
    _app.include_router(health_check_router)
    _app.include_router(pages.router, prefix=settings.API_V1_STR)
    _app.include_router(prices.router, prefix=settings.API_V1_STR)
    _app.include_router(search.router, prefix=settings.API_V1_STR)
    _app.include_router(notifications.router, prefix=settings.API_V1_STR)
    _app.include_router(wallet.router, prefix=settings.API_V1_STR)
    _app.include_router(orders.router, prefix=settings.API_V1_STR)
    _app.include_router(cards.router, prefix=settings.API_V1_STR)
    _app.include_router(profile.router, prefix=settings.API_V1_STR)
    _app.include_router(transactions.router, prefix=settings.API_V1_STR)
    _app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Add security headers middleware
    add_security_headers(_app)
    
    if settings.ENVIRONMENT == Environment.prod:
        assert (
            settings.SENTRY_DSN
        ), "Set SENTRY_DSN to monitor and track errors in production!"
        sentry_sdk.init(
            settings.SENTRY_DSN, integrations=[LoggingIntegration(), RedisIntegration()]
        )
        _app.add_middleware(SentryAsgiMiddleware)
    
    register_db(_app)
    _app.on_event("startup")(startup)

    return _app


app = get_application()
