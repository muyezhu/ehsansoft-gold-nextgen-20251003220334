"""
Scheduled Tasks

This module contains scheduled tasks that run in the background.
These tasks are registered with the worker scheduler during application startup.
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List

from app.services.metrics_service import update_user_activity_metrics, check_service_health

# Configure logger
logger = logging.getLogger(__name__)


async def update_metrics_task():
    """
    Scheduled task to update business KPI metrics.
    This should run every 5 minutes to keep metrics current.
    """
    try:
        logger.info("Running scheduled metrics update task")
        
        # Update user activity metrics
        await update_user_activity_metrics()
        
        # Check service health and update health metrics
        await check_service_health()
        
        logger.info("Completed scheduled metrics update task")
    except Exception as e:
        logger.error(f"Error in scheduled metrics update task: {e}")


# Dictionary of scheduled tasks with their intervals (in seconds)
SCHEDULED_TASKS = {
    update_metrics_task: 300,  # Run every 5 minutes
}


async def start_scheduled_tasks():
    """
    Start all scheduled tasks as background tasks.
    This function should be called on application startup.
    """
    logger.info("Starting scheduled tasks")
    
    async def run_task(task_func, interval):
        """Run a task at a regular interval."""
        while True:
            try:
                await task_func()
            except Exception as e:
                logger.error(f"Error running scheduled task {task_func.__name__}: {e}")
            
            # Sleep until next run
            await asyncio.sleep(interval)
    
    # Start all tasks
    for task_func, interval in SCHEDULED_TASKS.items():
        logger.info(f"Scheduling task {task_func.__name__} to run every {interval} seconds")
        asyncio.create_task(run_task(task_func, interval)) 