#!/usr/bin/env python3
"""
Purge Old Data Script for MelliGold NextGen.

This script executes the data retention policy purge process, 
deleting data that has exceeded its retention period.
It is designed to be run as a scheduled task (cron job).
"""
import sys
import os
import asyncio
import logging
import json
import argparse
from datetime import datetime
from typing import List, Optional, Dict, Any

# Add parent directory to path so we can import app modules
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../")))

from app.database import get_session_context
from app.services.data_retention import DataRetentionService
from app.models.data_retention import EntityType
from app.models.audit import AuditLog, AuditActionType

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler("purge_old_data.log")
    ]
)
logger = logging.getLogger("purge_old_data")


def parse_args():
    """Parse command line arguments"""
    parser = argparse.ArgumentParser(description="Purge old data based on retention policies")
    parser.add_argument(
        "--entity-types",
        nargs="+",
        choices=[e.value for e in EntityType],
        help="Entity types to purge (default: all)"
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=100,
        help="Maximum number of items to process in one batch (default: 100)"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Simulate purge without actually deleting data"
    )
    parser.add_argument(
        "--log-file",
        help="Path to log file (default: purge_old_data.log)"
    )
    parser.add_argument(
        "--output-file",
        help="Path to output results JSON file"
    )
    return parser.parse_args()


async def create_audit_log(
    session, 
    action: str,
    description: str,
    resource_type: str = "data_retention",
    resource_id: Optional[str] = None,
    event_metadata: Optional[Dict[str, Any]] = None
):
    """Create an audit log entry for the purge operation"""
    import hashlib
    import uuid
    
    # Get the latest audit log to chain with
    from sqlmodel import select, desc
    latest_audit = session.exec(
        select(AuditLog).order_by(desc(AuditLog.timestamp)).limit(1)
    ).first()
    
    # Create a unique ID for this audit log
    log_id = str(uuid.uuid4())
    
    # Create hash chain
    data_to_hash = f"{log_id}:{datetime.utcnow().isoformat()}:{action}:{description}"
    if latest_audit and latest_audit.hash:
        data_to_hash = f"{latest_audit.hash}:{data_to_hash}"
    
    hash_value = hashlib.sha256(data_to_hash.encode()).hexdigest()
    
    # Create audit log
    audit_log = AuditLog(
        id=log_id,
        action=AuditActionType.SYSTEM,
        resource_type=resource_type,
        resource_id=resource_id,
        description=description,
        event_metadata=event_metadata,
        previous_hash=latest_audit.hash if latest_audit else None,
        hash=hash_value
    )
    
    session.add(audit_log)
    session.commit()
    return audit_log


async def run_purge_job(args):
    """Run the data purge job"""
    logger.info("Starting data purge job")
    
    # Convert entity types to enum values
    entity_types = None
    if args.entity_types:
        entity_types = [EntityType(e) for e in args.entity_types]
    
    # Set up async database session context
    async with get_session_context() as session:
        # Initialize service
        retention_service = DataRetentionService(session=session)
        
        # Run purge job
        results = await retention_service.run_purge_job(
            entity_types=entity_types,
            batch_size=args.batch_size,
            dry_run=args.dry_run
        )
        
        # Create audit log
        if not args.dry_run:
            action = "data_purge"
            description = f"Purged {results.get('entities_deleted', 0)} entities based on retention policies"
            await create_audit_log(
                session=session,
                action=action,
                description=description,
                event_metadata=results
            )
        
        # Output results
        logger.info(f"Purge job completed: {json.dumps(results, indent=2)}")
        
        # Write results to file if specified
        if args.output_file:
            with open(args.output_file, "w") as f:
                json.dump(results, f, indent=2)
            logger.info(f"Results written to {args.output_file}")
        
        return results


def main():
    """Main entry point"""
    args = parse_args()
    
    # Set up custom log file if specified
    if args.log_file:
        file_handler = logging.FileHandler(args.log_file)
        file_handler.setFormatter(logging.Formatter("%(asctime)s - %(name)s - %(levelname)s - %(message)s"))
        logger.addHandler(file_handler)
    
    try:
        # Run the purge job asynchronously
        results = asyncio.run(run_purge_job(args))
        
        # Return with appropriate exit code
        if results.get("status") == "failed":
            logger.error(f"Purge job failed: {results.get('error')}")
            return 1
        
        if results.get("entities_failed", 0) > 0:
            logger.warning(f"Purge job completed with {results.get('entities_failed')} failures")
            return 2
        
        logger.info("Purge job completed successfully")
        return 0
    
    except Exception as e:
        logger.exception(f"Unhandled exception: {e}")
        return 1


if __name__ == "__main__":
    sys.exit(main()) 