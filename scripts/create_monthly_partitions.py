#!/usr/bin/env python3
"""
Monthly partition creation script for MelliGold NextGen

This script creates TimescaleDB hypertable partitions for the next 3 months
to ensure we always have sufficient partitions ahead of time.

It should be scheduled to run monthly via cron.
"""

import os
import sys
import argparse
import logging
from datetime import datetime, timedelta
from pathlib import Path
import psycopg
from dateutil.relativedelta import relativedelta

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("partition-creator")

# Tables that need monthly partitions
PARTITIONED_TABLES = [
    "price_ticks",
    "wallet_transactions",
    "ledger_entries",
    "user_activities",
    "balance_snapshots"
]

# Default to 3 months ahead (ensuring at least 2 months are always available)
DEFAULT_MONTHS_AHEAD = 3

# Prometheus metrics file path
DEFAULT_PROMETHEUS_DIR = "/var/lib/prometheus/node-exporter"

def parse_args():
    """Parse command line arguments."""
    parser = argparse.ArgumentParser(
        description="Create monthly partitions for time-series data tables"
    )
    parser.add_argument(
        "--db-uri",
        default=os.environ.get("DATABASE_URI"),
        help="Database connection string (default: DATABASE_URI env var)"
    )
    parser.add_argument(
        "--months",
        type=int,
        default=DEFAULT_MONTHS_AHEAD,
        help=f"Number of months ahead to create partitions (default: {DEFAULT_MONTHS_AHEAD})"
    )
    parser.add_argument(
        "--prometheus-output",
        action="store_true",
        help="Output metrics in Prometheus format"
    )
    parser.add_argument(
        "--prometheus-dir",
        default=os.environ.get("PROMETHEUS_TEXTFILE_DIR", DEFAULT_PROMETHEUS_DIR),
        help="Directory to write Prometheus metrics files"
    )
    parser.add_argument(
        "--check-only",
        action="store_true",
        help="Only check if partitions exist, don't create them"
    )
    return parser.parse_args()


def get_db_connection(db_uri):
    """Connect to the database."""
    if not db_uri:
        error_msg = "Database URI not provided. Set DATABASE_URI env var or use --db-uri"
        logger.error(error_msg)
        raise ValueError(error_msg)
        
    try:
        conn = psycopg.connect(db_uri)
        return conn
    except Exception as e:
        logger.error(f"Error connecting to database: {e}")
        raise


def check_partition_exists(conn, table, start_date, end_date):
    """Check if a partition exists for the given table and date range."""
    query = f"""
    SELECT count(*)
    FROM timescaledb_information.chunks
    WHERE hypertable_name = %s
      AND range_start <= %s
      AND range_end >= %s
    """
    
    with conn.cursor() as cursor:
        cursor.execute(query, (table, end_date, start_date))
        result = cursor.fetchone()
        return result[0] > 0


def create_partition(conn, table, start_date, end_date):
    """Create a partition for the given table and date range."""
    # TimescaleDB creates chunks automatically, but we can add them explicitly
    # or adjust chunk intervals
    try:
        with conn.cursor() as cursor:
            # Add range partition if it doesn't exist
            query = f"""
            SELECT set_chunk_time_interval('{table}', INTERVAL '1 month');
            """
            cursor.execute(query)
            
            # Ensure data for this time range will create a chunk
            query = f"""
            INSERT INTO {table} (time, created_at)
            VALUES (%s, current_timestamp)
            ON CONFLICT DO NOTHING
            """
            cursor.execute(query, (start_date,))
            
            # For safety, we'll create a dummy row at the end of the interval too
            query = f"""
            INSERT INTO {table} (time, created_at)
            VALUES (%s, current_timestamp)
            ON CONFLICT DO NOTHING
            """
            cursor.execute(query, (end_date - timedelta(seconds=1),))
            
            conn.commit()
            return True
    except Exception as e:
        conn.rollback()
        logger.error(f"Error creating partition for {table}: {e}")
        return False


def generate_prometheus_metrics(tables_status):
    """Generate Prometheus format metrics."""
    metrics = []
    
    # Gauge for partition existence (1 = exists, 0 = missing)
    for table, months in tables_status.items():
        for month, exists in months.items():
            value = 1 if exists else 0
            metrics.append(
                f'melligold_partition_exists{{table="{table}",month="{month.strftime("%Y-%m")}"}} {value}'
            )
    
    # Add a summary metric for all expected partitions
    total_expected = sum(len(months) for months in tables_status.values())
    total_existing = sum(
        sum(1 for exists in months.values() if exists)
        for months in tables_status.values()
    )
    metrics.append(f'melligold_partitions_total_expected {total_expected}')
    metrics.append(f'melligold_partitions_total_existing {total_existing}')
    
    # Add a specific metric for future partitions
    future_months = 0
    future_existing = 0
    current_month = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    next_month = current_month + relativedelta(months=1)
    
    for table, months in tables_status.items():
        for month, exists in months.items():
            if month >= next_month:
                future_months += 1
                if exists:
                    future_existing += 1
    
    # Important for alerting: How many future months have partitions
    metrics.append(f'melligold_partitions_future_months {future_months}')
    metrics.append(f'melligold_partitions_future_existing {future_existing}')
    
    # Add a boolean indicating if all needed partitions exist
    all_partitions_exist = (total_expected == total_existing)
    metrics.append(f'melligold_partitions_all_exist {1 if all_partitions_exist else 0}')
    
    # Add a boolean indicating if we have at least 2 months ahead
    months_ahead = 0
    current_month_str = current_month.strftime("%Y-%m")
    
    for table in PARTITIONED_TABLES:
        table_months_ahead = 0
        for month, exists in sorted(tables_status[table].items()):
            if month > current_month and exists:
                table_months_ahead += 1
        
        # Track the minimum number of months ahead across all tables
        if months_ahead == 0 or table_months_ahead < months_ahead:
            months_ahead = table_months_ahead
    
    metrics.append(f'melligold_partitions_months_ahead {months_ahead}')
    metrics.append(f'melligold_partitions_min_months_ahead_ok {1 if months_ahead >= 2 else 0}')
    
    # Add timestamp for freshness tracking
    metrics.append(f'melligold_partitions_check_timestamp {int(datetime.now().timestamp())}')
    
    return "\n".join(metrics)


def write_prometheus_file(metrics, prometheus_dir):
    """Write metrics to a file in the Prometheus text format."""
    if not prometheus_dir:
        logger.warning("No Prometheus directory specified, skipping metrics export")
        return False
    
    try:
        # Ensure directory exists
        Path(prometheus_dir).mkdir(parents=True, exist_ok=True)
        
        # Write to the metrics file
        metrics_file = Path(prometheus_dir) / "melligold_partitions.prom"
        with open(metrics_file, "w") as f:
            f.write(metrics)
        
        logger.info(f"Wrote Prometheus metrics to {metrics_file}")
        return True
    except Exception as e:
        logger.error(f"Error writing Prometheus metrics: {e}")
        return False


def main():
    """Main function."""
    args = parse_args()
    
    try:
        conn = get_db_connection(args.db_uri)
        
        # Calculate the months we need to check/create
        current_month = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        months_to_check = []
        
        for i in range(args.months):
            month = current_month + relativedelta(months=i)
            next_month = month + relativedelta(months=1)
            months_to_check.append((month, next_month))
        
        # Check and create partitions
        tables_status = {table: {} for table in PARTITIONED_TABLES}
        
        for table in PARTITIONED_TABLES:
            for start_date, end_date in months_to_check:
                month_key = start_date
                
                # Check if partition exists
                exists = check_partition_exists(conn, table, start_date, end_date)
                tables_status[table][month_key] = exists
                
                if not exists and not args.check_only:
                    logger.info(f"Creating partition for {table} for {start_date.strftime('%Y-%m')}")
                    success = create_partition(conn, table, start_date, end_date)
                    tables_status[table][month_key] = success
                    logger.info(f"Partition creation {'succeeded' if success else 'failed'}")
        
        # Generate Prometheus metrics
        metrics = generate_prometheus_metrics(tables_status)
        
        # Output results
        if args.prometheus_output or args.prometheus_dir:
            if args.prometheus_output:
                print(metrics)
            
            if args.prometheus_dir:
                write_prometheus_file(metrics, args.prometheus_dir)
        else:
            logger.info("Partition Status:")
            for table, months in tables_status.items():
                logger.info(f"Table: {table}")
                for month, exists in sorted(months.items()):
                    status = "EXISTS" if exists else "MISSING"
                    logger.info(f"  {month.strftime('%Y-%m')}: {status}")
        
        # Check if we have at least 2 months ahead for all tables
        min_months_ahead = float('inf')
        for table, months in tables_status.items():
            months_ahead = 0
            for month, exists in sorted(months.items()):
                if month > current_month and exists:
                    months_ahead += 1
            
            if months_ahead < min_months_ahead:
                min_months_ahead = months_ahead
        
        if min_months_ahead < 2:
            logger.error(f"Only {min_months_ahead} months ahead exist. At least 2 required.")
            return 1
        
    except Exception as e:
        logger.error(f"Error: {e}")
        return 1
    finally:
        if 'conn' in locals():
            conn.close()
    
    # Check if any partitions are missing
    missing_partitions = any(
        not exists for months in tables_status.values() for exists in months.values()
    )
    
    return 1 if missing_partitions else 0


if __name__ == "__main__":
    sys.exit(main()) 