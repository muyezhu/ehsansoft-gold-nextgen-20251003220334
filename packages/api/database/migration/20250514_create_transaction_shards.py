"""
Migration script for setting up transaction sharding.

This creates the parent transaction table and sets up the necessary
infrastructure for date-based sharding.
"""
import os
import sys
from datetime import datetime, timedelta
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import NUMERIC
from sqlalchemy.schema import CreateTable
from sqlalchemy import Table, Column, Integer, String, DateTime, Text, MetaData
from sqlalchemy.dialects.postgresql import JSONB

# Add parent directory to path to import from project modules
parent_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if parent_dir not in sys.path:
    sys.path.append(parent_dir)

from database.transaction_sharding import TransactionShardManager


# Revision identifiers
revision = "20250514001"
down_revision = "20250513001"  # Set to your previous migration
branch_labels = None
depends_on = None


def get_engine():
    """Get the SQLAlchemy engine from the Alembic context."""
    return op.get_bind()


def create_parent_table():
    """Create the parent transaction table."""
    op.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            amount NUMERIC(18, 8) NOT NULL,
            transaction_type VARCHAR(50) NOT NULL,
            transaction_date TIMESTAMP WITH TIME ZONE NOT NULL,
            description TEXT,
            reference_id VARCHAR(100),
            status VARCHAR(20) NOT NULL,
            metadata JSONB,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
        
        CREATE INDEX IF NOT EXISTS transactions_user_id_idx 
        ON transactions(user_id);
        
        CREATE INDEX IF NOT EXISTS transactions_transaction_date_idx 
        ON transactions(transaction_date);
        
        CREATE INDEX IF NOT EXISTS transactions_transaction_type_idx 
        ON transactions(transaction_type);
    """)


def create_trigger_function():
    """Create the trigger function for routing inserts to appropriate partitions."""
    op.execute("""
        CREATE OR REPLACE FUNCTION transactions_insert_trigger()
        RETURNS TRIGGER AS $$
        DECLARE
            partition_date TEXT;
            partition_name TEXT;
        BEGIN
            partition_date := to_char(NEW.transaction_date, 'YYYYMM');
            partition_name := 'transactions_' || partition_date;
            
            -- Check if the partition exists
            IF NOT EXISTS (
                SELECT 1 FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE c.relname = partition_name AND n.nspname = 'public'
            ) THEN
                -- Partition doesn't exist, raise exception
                RAISE EXCEPTION 'Partition % does not exist for this date', partition_name;
            END IF;
            
            -- Insert into the proper partition
            EXECUTE 'INSERT INTO ' || partition_name || ' VALUES (($1).*) RETURNING id'
            USING NEW
            INTO NEW.id;
            
            RETURN NEW;
        EXCEPTION
            WHEN OTHERS THEN
                -- Log error and insert into parent as fallback
                RAISE WARNING 'Insert into partition failed: %, falling back to parent table', SQLERRM;
                RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
    """)


def create_maintenance_procedures():
    """Create stored procedures for shard maintenance tasks."""
    # Procedure to rebuild indexes on a shard
    op.execute("""
        CREATE OR REPLACE PROCEDURE rebuild_shard_indexes(shard_name TEXT)
        LANGUAGE plpgsql
        AS $$
        DECLARE
            idx_name TEXT;
        BEGIN
            FOR idx_name IN 
                SELECT indexname FROM pg_indexes 
                WHERE tablename = shard_name
            LOOP
                EXECUTE 'REINDEX INDEX ' || idx_name;
            END LOOP;
        END;
        $$;
    """)
    
    # Procedure to archive old shards
    op.execute("""
        CREATE OR REPLACE PROCEDURE archive_shard(
            shard_name TEXT, 
            archive_table TEXT DEFAULT 'transactions_archive'
        )
        LANGUAGE plpgsql
        AS $$
        BEGIN
            -- Create archive table if it doesn't exist
            EXECUTE 'CREATE TABLE IF NOT EXISTS ' || archive_table || ' (LIKE transactions)';
            
            -- Move data to archive
            EXECUTE 'INSERT INTO ' || archive_table || ' SELECT * FROM ' || shard_name;
            
            -- Clear the shard
            EXECUTE 'TRUNCATE TABLE ' || shard_name;
            
            -- Optimize the shard
            EXECUTE 'VACUUM FULL ' || shard_name;
        END;
        $$;
    """)


def create_initial_shards():
    """Create initial shards for current and future months."""
    engine = get_engine()
    shard_manager = TransactionShardManager(
        engine=engine,
        base_table_name="transactions",
        max_future_shards=3
    )
    
    # Current month plus three future months
    today = datetime.utcnow().replace(day=1)
    
    # Create current month shard
    create_shard_for_month(today)
    
    # Create future shards (next 3 months)
    for i in range(1, 4):
        future_date = today + timedelta(days=32 * i)
        future_date = future_date.replace(day=1)
        create_shard_for_month(future_date)


def create_shard_for_month(month_start):
    """Create a new shard for a specific month."""
    # Calculate shard date range
    start_date = month_start.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Calculate end date (start of next month)
    if month_start.month == 12:
        end_date = datetime(month_start.year + 1, 1, 1)
    else:
        end_date = datetime(month_start.year, month_start.month + 1, 1)
    
    # Generate shard name
    suffix = start_date.strftime("%Y%m")
    shard_name = f"transactions_{suffix}"
    
    # Create shard table
    op.execute(f"""
        CREATE TABLE IF NOT EXISTS {shard_name} (
            CHECK (transaction_date >= '{start_date.strftime("%Y-%m-%d")}'::date AND 
                   transaction_date < '{end_date.strftime("%Y-%m-%d")}'::date)
        ) INHERITS (transactions);
        
        CREATE INDEX IF NOT EXISTS {shard_name}_user_id_idx ON {shard_name}(user_id);
        CREATE INDEX IF NOT EXISTS {shard_name}_transaction_date_idx ON {shard_name}(transaction_date);
        CREATE INDEX IF NOT EXISTS {shard_name}_transaction_type_idx ON {shard_name}(transaction_type);
    """)


def create_trigger():
    """Create the insert trigger on the parent table."""
    op.execute("""
        DROP TRIGGER IF EXISTS insert_trigger ON transactions;
        
        CREATE TRIGGER insert_trigger
            BEFORE INSERT ON transactions
            FOR EACH ROW EXECUTE FUNCTION transactions_insert_trigger();
    """)


def upgrade():
    """Upgrade to this migration version."""
    # Create extension if not exists
    op.execute("CREATE EXTENSION IF NOT EXISTS btree_gist")
    
    # Create parent table
    create_parent_table()
    
    # Create trigger function
    create_trigger_function()
    
    # Create maintenance procedures
    create_maintenance_procedures()
    
    # Create initial shards
    create_initial_shards()
    
    # Create trigger
    create_trigger()


def downgrade():
    """Downgrade from this migration version."""
    # Drop trigger
    op.execute("DROP TRIGGER IF EXISTS insert_trigger ON transactions")
    
    # Drop trigger function
    op.execute("DROP FUNCTION IF EXISTS transactions_insert_trigger()")
    
    # Drop maintenance procedures
    op.execute("DROP PROCEDURE IF EXISTS rebuild_shard_indexes(TEXT)")
    op.execute("DROP PROCEDURE IF EXISTS archive_shard(TEXT, TEXT)")
    
    # Drop all shards (get all tables that inherit from transactions)
    op.execute("""
        DO $$
        DECLARE
            tbl text;
        BEGIN
            FOR tbl IN
                SELECT child.relname
                FROM pg_catalog.pg_class parent
                JOIN pg_catalog.pg_inherits i ON i.inhparent = parent.oid
                JOIN pg_catalog.pg_class child ON i.inhrelid = child.oid
                JOIN pg_catalog.pg_namespace n ON n.oid = child.relnamespace
                WHERE parent.relname = 'transactions'
                AND n.nspname = 'public'
            LOOP
                EXECUTE 'DROP TABLE IF EXISTS ' || tbl || ' CASCADE';
            END LOOP;
        END $$;
    """)
    
    # Drop parent table
    op.execute("DROP TABLE IF EXISTS transactions CASCADE") 