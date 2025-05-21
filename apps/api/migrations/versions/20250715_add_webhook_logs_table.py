"""
Add webhook_logs table.

Revision ID: 20250715_add_webhook_logs
Revises: 20250710_add_chart_of_accounts
Create Date: 2025-07-15 10:00:00.000000
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSON


# Revision identifiers
revision = '20250715_add_webhook_logs'
down_revision = '20250710_add_chart_of_accounts'
branch_labels = None
depends_on = None


def upgrade():
    """Upgrade database with webhook_logs table."""
    op.create_table(
        'webhook_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('service', sa.String(50), nullable=False),
        sa.Column('event_type', sa.String(100), nullable=False),
        sa.Column('payload', JSON, nullable=True),
        sa.Column('raw_payload', sa.Text(), nullable=True),
        sa.Column('signature_valid', sa.Boolean(), nullable=False, default=False),
        sa.Column('processed', sa.Boolean(), nullable=False, default=False),
        sa.Column('success', sa.Boolean(), nullable=True),
        sa.Column('result', JSON, nullable=True),
        sa.Column('error_message', sa.String(1000), nullable=True),
        sa.Column('received_at', sa.DateTime(), nullable=False),
        sa.Column('processed_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create indexes
    op.create_index('ix_webhook_logs_service', 'webhook_logs', ['service'])
    op.create_index('ix_webhook_logs_event_type', 'webhook_logs', ['event_type'])
    op.create_index('ix_webhook_logs_signature_valid', 'webhook_logs', ['signature_valid'])
    op.create_index('ix_webhook_logs_processed', 'webhook_logs', ['processed'])
    op.create_index('ix_webhook_logs_success', 'webhook_logs', ['success'])
    op.create_index('ix_webhook_logs_received_at', 'webhook_logs', ['received_at'])
    op.create_index('ix_webhook_logs_processed_at', 'webhook_logs', ['processed_at'])
    op.create_index('ix_webhook_logs_service_event_type', 'webhook_logs', ['service', 'event_type'])
    op.create_index('ix_webhook_logs_processed_success', 'webhook_logs', ['processed', 'success'])
    op.create_index('ix_webhook_logs_received_at_processed', 'webhook_logs', ['received_at', 'processed'])


def downgrade():
    """Downgrade database by removing webhook_logs table."""
    # Drop indexes
    op.drop_index('ix_webhook_logs_service', 'webhook_logs')
    op.drop_index('ix_webhook_logs_event_type', 'webhook_logs')
    op.drop_index('ix_webhook_logs_signature_valid', 'webhook_logs')
    op.drop_index('ix_webhook_logs_processed', 'webhook_logs')
    op.drop_index('ix_webhook_logs_success', 'webhook_logs')
    op.drop_index('ix_webhook_logs_received_at', 'webhook_logs')
    op.drop_index('ix_webhook_logs_processed_at', 'webhook_logs')
    op.drop_index('ix_webhook_logs_service_event_type', 'webhook_logs')
    op.drop_index('ix_webhook_logs_processed_success', 'webhook_logs')
    op.drop_index('ix_webhook_logs_received_at_processed', 'webhook_logs')
    
    # Drop table
    op.drop_table('webhook_logs') 