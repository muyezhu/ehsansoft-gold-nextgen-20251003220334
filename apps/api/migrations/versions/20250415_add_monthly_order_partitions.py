"""Create monthly partitions for orders table.

Revision ID: 20250415_orders_partitions
Revises: 20250414_add_orders_tables
Create Date: 2025-04-15 09:30:00.000000

"""
from alembic import op
import sqlalchemy as sa
from datetime import datetime, timedelta

# revision identifiers, used by Alembic.
revision = '20250415_orders_partitions'
down_revision = '20250414_add_orders_tables'
branch_labels = None
depends_on = None


def upgrade():
    # Create parent table if it doesn't exist
    # Note: This assumes the orders table was created in a previous migration
    # We need to make the parent table a partitioned table
    op.execute("""
    ALTER TABLE orders
    SET (
        partition_by_range(created_at)
    );
    """)
    
    # Create monthly partitions for the current month and the next 12 months
    # This ensures we have partitions ready for future data
    current_date = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Also create partitions for the past 12 months for historical data
    for i in range(-12, 13):
        partition_date = current_date + timedelta(days=32 * i)
        partition_year = partition_date.year
        partition_month = partition_date.month
        next_month_date = (partition_date.replace(day=28) + timedelta(days=4)).replace(day=1)
        
        partition_name = f"orders_{partition_year}{partition_month:02d}"
        start_date = partition_date.strftime("'%Y-%m-%d'")
        end_date = next_month_date.strftime("'%Y-%m-%d'")
        
        # Create the partition
        op.execute(f"""
        CREATE TABLE IF NOT EXISTS {partition_name} PARTITION OF orders
        FOR VALUES FROM ({start_date}) TO ({end_date});
        """)
        
        # Create indexes for the partition
        op.execute(f"""
        CREATE INDEX IF NOT EXISTS {partition_name}_user_id_idx ON {partition_name} (user_id);
        """)
        
        op.execute(f"""
        CREATE INDEX IF NOT EXISTS {partition_name}_created_at_idx ON {partition_name} (created_at);
        """)
    
    # Add a function to automatically create future partitions
    op.execute("""
    CREATE OR REPLACE FUNCTION create_orders_partition()
    RETURNS TRIGGER AS $$
    DECLARE
        partition_date DATE;
        partition_name TEXT;
        start_date TEXT;
        end_date TEXT;
    BEGIN
        -- Calculate the next month after the latest existing partition
        SELECT date_trunc('month', MAX(upper(range_bounds)))
        INTO partition_date
        FROM pg_catalog.pg_range r
        JOIN pg_catalog.pg_class c ON c.relname = r.rngtypid::regtype::text
        WHERE c.relkind = 'r' AND c.relname LIKE 'orders_%';
        
        -- If no partitions exist, start with next month
        IF partition_date IS NULL THEN
            partition_date := date_trunc('month', now()) + interval '1 month';
        END IF;
        
        -- Create a partition for the next month
        partition_name := 'orders_' || to_char(partition_date, 'YYYYMM');
        start_date := to_char(partition_date, 'YYYY-MM-DD');
        end_date := to_char(partition_date + interval '1 month', 'YYYY-MM-DD');
        
        EXECUTE format('
            CREATE TABLE IF NOT EXISTS %I PARTITION OF orders
            FOR VALUES FROM (%L) TO (%L)',
            partition_name, start_date, end_date
        );
        
        -- Create indexes for the new partition
        EXECUTE format('
            CREATE INDEX IF NOT EXISTS %I ON %I (user_id)',
            partition_name || '_user_id_idx', partition_name
        );
        
        EXECUTE format('
            CREATE INDEX IF NOT EXISTS %I ON %I (created_at)',
            partition_name || '_created_at_idx', partition_name
        );
        
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    """)
    
    # Create a trigger to run monthly to create new partitions
    op.execute("""
    CREATE OR REPLACE FUNCTION orders_partition_maintenance_trigger()
    RETURNS TRIGGER AS $$
    BEGIN
        PERFORM create_orders_partition();
        RETURN NULL;
    END;
    $$ LANGUAGE plpgsql;
    """)
    
    op.execute("""
    CREATE TRIGGER orders_partition_maintenance
    AFTER INSERT ON orders
    FOR EACH STATEMENT
    EXECUTE FUNCTION orders_partition_maintenance_trigger();
    """)
    
    # Add a maintenance function to detach and archive old partitions
    op.execute("""
    CREATE OR REPLACE FUNCTION archive_old_orders_partitions()
    RETURNS void AS $$
    DECLARE
        partition_date DATE;
        partition_name TEXT;
        archive_date DATE := current_date - interval '1 year';
    BEGIN
        -- Find partitions older than 1 year
        FOR partition_name IN
            SELECT relname
            FROM pg_catalog.pg_class c
            JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
            WHERE c.relkind = 'r'
            AND n.nspname = 'public'
            AND c.relname LIKE 'orders_%'
            AND c.relname ~ '^orders_[0-9]{6}$'
            AND to_date(substring(c.relname, 8, 6), 'YYYYMM') < archive_date
        LOOP
            -- Detach the partition
            EXECUTE format(
                'ALTER TABLE orders DETACH PARTITION %I',
                partition_name
            );
            
            -- Here you could add code to move the detached partition to archive storage
            -- For example, export to S3, or move to a separate archive schema
            
            -- For now, we'll just add a comment to mark it as archived
            EXECUTE format(
                'COMMENT ON TABLE %I IS %L',
                partition_name,
                'Archived ' || current_date
            );
        END LOOP;
    END;
    $$ LANGUAGE plpgsql;
    """)


def downgrade():
    # Drop the trigger and functions
    op.execute("DROP TRIGGER IF EXISTS orders_partition_maintenance ON orders;")
    op.execute("DROP FUNCTION IF EXISTS orders_partition_maintenance_trigger();")
    op.execute("DROP FUNCTION IF EXISTS create_orders_partition();")
    op.execute("DROP FUNCTION IF EXISTS archive_old_orders_partitions();")
    
    # Find all partitions to detach and drop
    op.execute("""
    DO $$
    DECLARE
        partition_name TEXT;
    BEGIN
        FOR partition_name IN
            SELECT relname
            FROM pg_catalog.pg_class c
            JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
            WHERE c.relkind = 'r'
            AND n.nspname = 'public'
            AND c.relname LIKE 'orders_%'
            AND c.relname ~ '^orders_[0-9]{6}$'
        LOOP
            -- Detach the partition
            EXECUTE format(
                'ALTER TABLE orders DETACH PARTITION %I',
                partition_name
            );
            
            -- Drop the detached table
            EXECUTE format(
                'DROP TABLE IF EXISTS %I',
                partition_name
            );
        END LOOP;
    END;
    $$ LANGUAGE plpgsql;
    """)
    
    # Convert the parent table back to a regular table
    op.execute("ALTER TABLE orders SET NOT partition_by;") 