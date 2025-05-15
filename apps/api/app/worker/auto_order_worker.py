"""
Auto Order Worker

This is the worker that periodically checks for due auto orders and processes them.
"""

import asyncio
import logging
import sys
import traceback
from datetime import datetime

from app.services.auto_order import scheduler_worker, is_scheduler_enabled, enable_scheduler
from app.core.config import settings

# Configure logger
logger = logging.getLogger(__name__)
handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s'))
logger.addHandler(handler)
logger.setLevel(logging.INFO)

# Worker configuration
INTERVAL_SECONDS = getattr(settings, "AUTO_ORDER_CHECK_INTERVAL", 60)  # Check every minute by default

async def main():
    """Main entry point for the worker."""
    try:
        logger.info("Starting auto order worker")
        
        # Initialize the database
        from app.db.init_db import init_db
        await init_db()
        
        # Enable scheduler if configured to auto-enable
        if getattr(settings, "AUTO_ORDER_AUTO_ENABLE", False):
            logger.info("Auto-enabling scheduler")
            await enable_scheduler()
        
        # Check if scheduler is enabled
        scheduler_status = await is_scheduler_enabled()
        logger.info(f"Auto order scheduler enabled: {scheduler_status}")
        
        # Start the scheduler worker
        await scheduler_worker(interval_seconds=INTERVAL_SECONDS)
    except Exception as e:
        logger.error(f"Fatal error: {str(e)}")
        logger.error(traceback.format_exc())
        sys.exit(1)

if __name__ == "__main__":
    # Run the main function
    asyncio.run(main()) 