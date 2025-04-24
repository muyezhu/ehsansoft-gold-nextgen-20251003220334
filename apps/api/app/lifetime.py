"""
Application lifecycle events like startup and shutdown.
Handles initialization and cleanup tasks for the application.
"""
import asyncio
import logging
from fastapi import FastAPI
from app.core.redis import close_redis_connection

# Setup logging
logger = logging.getLogger(__name__)


async def startup():
    """
    Application startup event handler.
    Initialize resources like database connections, background tasks, etc.
    """
    logger.info("Starting up application...")


async def shutdown():
    """
    Application shutdown event handler.
    Clean up resources like database connections, background tasks, etc.
    """
    logger.info("Shutting down application...")
    # Close Redis connections
    await close_redis_connection()


def register_startup_and_shutdown_events(app: FastAPI) -> None:
    """
    Register startup and shutdown event handlers with the FastAPI application.
    """
    app.add_event_handler("startup", startup)
    app.add_event_handler("shutdown", shutdown)
