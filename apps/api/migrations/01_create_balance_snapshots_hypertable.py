"""
Migration to create the balance_snapshots hypertable using Timescale.
This migration sets up continuous aggregation for balance tracking with 7-day chunks.
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID, JSONB
from datetime import datetime
import uuid

# revision identifiers, used by Alembic.
revision = '01_create_balance_snapshots'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    # Create extension if not exists
    op.execute('CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;')
    
    # Create the balance_snapshots table
    op.create_table(
        'balance_snapshots',
        sa.Column('id', UUID(as_uuid=True), primary_key=True, default=uuid.uuid4),
        sa.Column('user_id', sa.String(36), nullable=False, index=True),
        sa.Column('wallet_id', sa.String(36), nullable=False, index=True),
        sa.Column('balance', sa.Numeric(precision=19, scale=8), nullable=False),
        sa.Column('balance_usd', sa.Numeric(precision=19, scale=2), nullable=False),
        sa.Column('timestamp', sa.TIMESTAMP(timezone=True), nullable=False, default=datetime.utcnow),
        sa.Column('metadata', JSONB, nullable=True),
    )
    
    # Create indexes
    op.create_index('idx_balance_snapshots_user_id', 'balance_snapshots', ['user_id'])
    op.create_index('idx_balance_snapshots_wallet_id', 'balance_snapshots', ['wallet_id'])
    op.create_index('idx_balance_snapshots_timestamp', 'balance_snapshots', ['timestamp'])
    
    # Create foreign key constraints
    op.create_foreign_key(
        'fk_balance_snapshots_user_id', 'balance_snapshots', 'users',
        ['user_id'], ['id'], ondelete='CASCADE'
    )
    op.create_foreign_key(
        'fk_balance_snapshots_wallet_id', 'balance_snapshots', 'wallets',
        ['wallet_id'], ['id'], ondelete='CASCADE'
    )
    
    # Convert to hypertable
    op.execute(
        "SELECT create_hypertable('balance_snapshots', 'timestamp', "
        "chunk_time_interval => INTERVAL '7 days');"
    )
    
    # Create continuous aggregate view for daily balances
    op.execute("""
    CREATE MATERIALIZED VIEW daily_balance_summary
    WITH (timescaledb.continuous) AS
    SELECT
        time_bucket('1 day', timestamp) AS day,
        user_id,
        wallet_id,
        AVG(balance) AS avg_balance,
        MIN(balance) AS min_balance,
        MAX(balance) AS max_balance,
        LAST(balance, timestamp) AS end_balance
    FROM balance_snapshots
    GROUP BY day, user_id, wallet_id;
    """)
    
    # Set refresh policy for continuous aggregate - refresh every day
    op.execute("""
    SELECT add_continuous_aggregate_policy('daily_balance_summary',
        start_offset => INTERVAL '30 days',
        end_offset => INTERVAL '1 hour',
        schedule_interval => INTERVAL '1 day');
    """)


def downgrade():
    # Remove continuous aggregate policy
    op.execute("SELECT remove_continuous_aggregate_policy('daily_balance_summary');")
    
    # Drop continuous aggregate view
    op.execute("DROP MATERIALIZED VIEW daily_balance_summary;")
    
    # Drop the table (this will also remove the hypertable)
    op.drop_table('balance_snapshots') 