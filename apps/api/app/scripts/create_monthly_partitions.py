#!/usr/bin/env python3
"""
Automated Monthly Partition Creation Script

This script creates new partitions for transactions and ledger_entries tables
for upcoming months. It should be run monthly via a cron job to ensure
partitions are always available ahead of time.
"""

import logging
import os
import sys
from datetime import datetime, timedelta
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler('/var/log/melligold/partition_manager.log')
    ]
)
logger = logging.getLogger(__name__)

# Load environment variables
load_dotenv()

# Database connection
DB_URL = os.getenv('DATABASE_URL')
if not DB_URL:
    logger.error("DATABASE_URL environment variable not set")
    sys.exit(1)

# Number of months to look ahead for creating partitions
MONTHS_AHEAD = 12  # Create partitions 1 year ahead


def create_monthly_partitions():
    """Create partitions for upcoming months."""
    try:
        engine = create_engine(DB_URL)
        Session = sessionmaker(bind=engine)
        session = Session()

        # Calculate dates for future partitions
        current_date = datetime.now().date()
        future_date = current_date + timedelta(days=30 * MONTHS_AHEAD)
        
        # Calculate the furthest date we already have partitions for
        query = """
        SELECT partition_name
        FROM information_schema.partitions
        WHERE table_name = 'transactions_partitioned'
        ORDER BY partition_name DESC
        LIMIT 1;
        """
        
        try:
            # For PostgreSQL we need to query the partitions differently
            query = """
            SELECT tablename
            FROM pg_tables
            WHERE tablename LIKE 'transactions_2%'
            ORDER BY tablename DESC
            LIMIT 1;
            """
            result = session.execute(text(query)).fetchone()
            if result:
                latest_partition = result[0]
                logger.info(f"Latest partition: {latest_partition}")
                # Extract year and month from the partition name (transactions_YYYY_MM)
                year_month = latest_partition.split('_')[1:]
                if len(year_month) >= 2:
                    year = int(year_month[0])
                    month = int(year_month[1])
                    last_partition_date = datetime(year, month, 1).date()
                else:
                    # If we can't parse the date, default to current date
                    last_partition_date = current_date
            else:
                # If no partitions found, use current date
                last_partition_date = current_date
        except Exception as e:
            logger.warning(f"Error getting latest partition, defaulting to current date: {e}")
            last_partition_date = current_date
        
        # Create new partitions from the month after the last partition to the future date
        next_month_date = last_partition_date
        
        while next_month_date <= future_date:
            month_name = next_month_date.strftime('%Y_%m')
            next_month = (next_month_date.month % 12) + 1
            next_year = next_month_date.year + (1 if next_month == 1 else 0)
            
            # Calculate the start and end dates for the partition
            start_date = next_month_date
            end_date = datetime(next_year, next_month, 1).date()
            
            # Create transactions partition
            transaction_partition_name = f"transactions_{month_name}"
            try:
                session.execute(text(f"""
                CREATE TABLE IF NOT EXISTS "{transaction_partition_name}" 
                PARTITION OF "transactions_partitioned"
                FOR VALUES FROM ('{start_date}') TO ('{end_date}')
                """))
                logger.info(f"Created transaction partition: {transaction_partition_name}")
            except Exception as e:
                logger.error(f"Error creating transaction partition {transaction_partition_name}: {e}")
            
            # Create ledger_entries partition
            ledger_partition_name = f"ledger_entries_{month_name}"
            try:
                session.execute(text(f"""
                CREATE TABLE IF NOT EXISTS "{ledger_partition_name}" 
                PARTITION OF "ledger_entries_partitioned"
                FOR VALUES FROM ('{start_date}') TO ('{end_date}')
                """))
                logger.info(f"Created ledger entry partition: {ledger_partition_name}")
            except Exception as e:
                logger.error(f"Error creating ledger entry partition {ledger_partition_name}: {e}")
            
            # Move to next month
            next_month_date = end_date
        
        session.commit()
        logger.info("Successfully created all required partitions")
        
    except Exception as e:
        logger.error(f"Error creating partitions: {e}")
        raise
    finally:
        session.close()


def verify_partitioning():
    """
    Run a test query to verify partitioning is working correctly.
    This checks that only relevant partitions are scanned for time-based queries.
    """
    try:
        engine = create_engine(DB_URL)
        Session = sessionmaker(bind=engine)
        session = Session()
        
        # Test query to check if partition pruning works
        thirty_days_ago = datetime.now().date() - timedelta(days=30)
        query = f"""
        EXPLAIN ANALYZE
        SELECT * FROM transactions_partitioned
        WHERE "createdAt" >= '{thirty_days_ago}'
          AND "createdAt" < CURRENT_DATE
        ORDER BY "createdAt" DESC
        LIMIT 100;
        """
        
        result = session.execute(text(query)).fetchall()
        
        # Check if the query plan shows partition pruning
        plan_text = "\n".join([row[0] for row in result])
        logger.info(f"Query plan for test query:\n{plan_text}")
        
        # Look for signs of selective partition scanning
        if "Seq Scan on transactions_" in plan_text and "transactions_default" not in plan_text:
            logger.info("✅ Partition pruning is working correctly - only relevant partitions are scanned")
        else:
            logger.warning("⚠️ Partition pruning may not be working optimally - check query plan")
        
    except Exception as e:
        logger.error(f"Error verifying partitioning: {e}")
    finally:
        session.close()


if __name__ == "__main__":
    logger.info("Starting monthly partition creation process")
    create_monthly_partitions()
    verify_partitioning()
    logger.info("Partition creation process completed") 