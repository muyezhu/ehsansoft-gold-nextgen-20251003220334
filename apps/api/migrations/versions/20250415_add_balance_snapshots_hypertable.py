"""Create TimescaleDB hypertable for balance snapshots.

Revision ID: 20250415_balance_snapshots
Revises: 20250415_orders_partitions
Create Date: 2025-04-15 10:30:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID, JSONB

# revision identifiers, used by Alembic.
revision = '20250415_balance_snapshots'
down_revision = '20250415_orders_partitions'
branch_labels = None
depends_on = None


def upgrade():
    # First, create the balance_snapshots table
    op.create_table(
        'balance_snapshots',
        sa.Column('id', UUID, primary_key=True),
        sa.Column('user_id', UUID, nullable=False),
        sa.Column('timestamp', sa.TIMESTAMP(timezone=True), nullable=False),
        sa.Column('gold_balance', sa.Numeric(precision=19, scale=8), nullable=False),
        sa.Column('fiat_balance', sa.Numeric(precision=19, scale=2), nullable=False),
        sa.Column('portfolio_value', sa.Numeric(precision=19, scale=2), nullable=True),
        sa.Column('gold_price', sa.Numeric(precision=19, scale=2), nullable=True),
        sa.Column('additional_data', JSONB, nullable=True),
        sa.Column('created_at', sa.TIMESTAMP(timezone=True), server_default=sa.text('now()'), nullable=False),
    )
    
    # Create a standard index on user_id for quick lookups by user
    op.create_index('balance_snapshots_user_id_idx', 'balance_snapshots', ['user_id'])
    
    # Create an extension for TimescaleDB if it doesn't exist
    op.execute('CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;')
    
    # Convert the table to a hypertable partitioned on the timestamp column
    # Using a 7-day chunk interval as specified in the requirements
    op.execute(
        "SELECT create_hypertable('balance_snapshots', 'timestamp', chunk_time_interval => interval '7 days');"
    )
    
    # Add compression policy
    # Compress chunks that are older than 30 days
    op.execute("""
    ALTER TABLE balance_snapshots SET (
        timescaledb.compress,
        timescaledb.compress_segmentby = 'user_id'
    );
    """)
    
    # Add compression policy - compress data older than 30 days
    op.execute("""
    SELECT add_compression_policy('balance_snapshots', interval '30 days');
    """)
    
    # Create a continuous aggregate view for daily user balances
    op.execute("""
    CREATE MATERIALIZED VIEW daily_user_balances
    WITH (timescaledb.continuous) AS
    SELECT
        user_id,
        time_bucket('1 day', timestamp) AS day,
        AVG(gold_balance) AS avg_gold_balance,
        AVG(fiat_balance) AS avg_fiat_balance,
        AVG(portfolio_value) AS avg_portfolio_value,
        LAST(gold_price, timestamp) AS last_gold_price
    FROM balance_snapshots
    GROUP BY user_id, time_bucket('1 day', timestamp);
    """)
    
    # Add refresh policy to update the continuous aggregate
    op.execute("""
    SELECT add_continuous_aggregate_policy('daily_user_balances',
        start_offset => interval '14 days',
        end_offset => interval '1 hour',
        schedule_interval => interval '1 day');
    """)
    
    # Create a trigger function to update user balances
    op.execute("""
    CREATE OR REPLACE FUNCTION update_balance_snapshot()
    RETURNS TRIGGER AS $$
    BEGIN
        INSERT INTO balance_snapshots (
            id, user_id, timestamp, gold_balance, fiat_balance, 
            portfolio_value, gold_price, additional_data
        )
        VALUES (
            gen_random_uuid(), NEW.user_id, now(), 
            NEW.gold_balance, NEW.fiat_balance,
            (NEW.gold_balance * (SELECT price FROM gold_prices ORDER BY timestamp DESC LIMIT 1)),
            (SELECT price FROM gold_prices ORDER BY timestamp DESC LIMIT 1),
            jsonb_build_object('source', TG_TABLE_NAME, 'action', TG_OP)
        );
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    """)
    
    # Add a trigger to wallet updates to capture balance snapshots
    op.execute("""
    CREATE TRIGGER wallet_balance_snapshot
    AFTER UPDATE OF gold_balance, fiat_balance ON wallet
    FOR EACH ROW
    EXECUTE FUNCTION update_balance_snapshot();
    """)
    
    # Create a retention policy to automatically drop old chunks
    op.execute("""
    SELECT add_retention_policy('balance_snapshots', interval '1 year');
    """)


def downgrade():
    # Drop the trigger
    op.execute("DROP TRIGGER IF EXISTS wallet_balance_snapshot ON wallet;")
    
    # Drop the trigger function
    op.execute("DROP FUNCTION IF EXISTS update_balance_snapshot;")
    
    # Remove the continuous aggregate policy
    op.execute("SELECT remove_continuous_aggregate_policy('daily_user_balances', if_exists => true);")
    
    # Drop the materialized view
    op.execute("DROP MATERIALIZED VIEW IF EXISTS daily_user_balances;")
    
    # Remove the compression policy
    op.execute("SELECT remove_compression_policy('balance_snapshots', if_exists => true);")
    
    # Remove the retention policy
    op.execute("SELECT remove_retention_policy('balance_snapshots', if_exists => true);")
    
    # Drop the balance_snapshots table - TimescaleDB will handle the hypertable cleanup
    op.drop_table('balance_snapshots') 