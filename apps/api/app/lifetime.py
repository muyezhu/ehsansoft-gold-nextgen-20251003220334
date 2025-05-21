"""
Application lifecycle events like startup and shutdown.
Handles initialization and cleanup tasks for the application.
"""
import asyncio
import logging
from fastapi import FastAPI
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.redis import close_redis_connection
from app.core.kafka import close_kafka_connections
from app.db.session import get_async_session_context
from app.db.chart_of_accounts import ensure_system_accounts_exist
from app.services.outgoing_webhooks import start_webhook_processor
from app.worker.scheduled_tasks import start_scheduled_tasks

# Setup logging
logger = logging.getLogger(__name__)


async def startup():
    """
    Application startup event handler.
    Initialize resources like database connections, background tasks, etc.
    """
    logger.info("Starting up application...")
    
    # Initialize system accounts in chart of accounts
    try:
        async with get_async_session_context() as session:
            await ensure_system_accounts_exist(session)
            logger.info("Chart of accounts initialized successfully")
    except Exception as e:
        logger.error(f"Error initializing chart of accounts: {e}")
        # Don't fail startup - this could be a migration issue that will be resolved
    
    # Start webhook processor task
    try:
        await start_webhook_processor()
        logger.info("Webhook processor started successfully")
    except Exception as e:
        logger.error(f"Error starting webhook processor: {e}")
    
    # Start scheduled metrics tasks
    try:
        await start_scheduled_tasks()
        logger.info("Scheduled metrics tasks started successfully")
    except Exception as e:
        logger.error(f"Error starting scheduled metrics tasks: {e}")
    
    # Kafka connections will be initialized lazily when needed


async def shutdown():
    """
    Application shutdown event handler.
    Clean up resources like database connections, background tasks, etc.
    """
    logger.info("Shutting down application...")
    
    # Close Redis connections
    await close_redis_connection()
    
    # Close Kafka connections
    await close_kafka_connections()
    logger.info("Kafka connections closed")


def register_startup_and_shutdown_events(app: FastAPI) -> None:
    """
    Register startup and shutdown event handlers with the FastAPI application.
    """
    app.add_event_handler("startup", startup)
    app.add_event_handler("shutdown", shutdown)
