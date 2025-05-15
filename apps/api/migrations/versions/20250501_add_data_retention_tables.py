"""
Add data retention tables

Revision ID: 20250501_data_retention
Revises: 20250415_add_balance_snapshots_hypertable
Create Date: 2025-05-01 10:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = '20250501_data_retention'
down_revision: Union[str, None] = '20250415_add_balance_snapshots_hypertable'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types
    op.execute("""
        CREATE TYPE retention_period AS ENUM (
            '1_month', '3_months', '6_months', '1_year', '2_years', '3_years', 
            '5_years', '7_years', '10_years', 'indefinite'
        )
    """)
    
    op.execute("""
        CREATE TYPE retention_type AS ENUM (
            'standard', 'secure', 'legal_hold'
        )
    """)
    
    op.execute("""
        CREATE TYPE entity_type AS ENUM (
            'user_data', 'transaction', 'kyc_document', 'audit_log', 
            'session_data', 'communication', 'analytics', 'log', 'backup'
        )
    """)
    
    op.execute("""
        CREATE TYPE retention_status AS ENUM (
            'active', 'scheduled_for_deletion', 'deletion_approved', 'deleted', 'legal_hold'
        )
    """)
    
    # Create data_retention_policies table
    op.create_table(
        'data_retention_policies',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('name', sa.String(100), nullable=False, unique=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('entity_type', sa.Enum('user_data', 'transaction', 'kyc_document', 'audit_log', 
                                         'session_data', 'communication', 'analytics', 'log', 'backup',
                                         name='entity_type'), nullable=False),
        sa.Column('retention_period', sa.Enum('1_month', '3_months', '6_months', '1_year', '2_years', '3_years', 
                                              '5_years', '7_years', '10_years', 'indefinite',
                                              name='retention_period'), nullable=False),
        sa.Column('keep_days', sa.Integer(), nullable=False),
        sa.Column('retention_type', sa.Enum('standard', 'secure', 'legal_hold',
                                           name='retention_type'), nullable=False, server_default='standard'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('requires_approval', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('legal_basis', sa.String(100), nullable=True),
        sa.Column('metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('applies_to_tables', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='[]'),
        sa.Column('applies_to_columns', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('created_by', sa.String(100), nullable=True),
    )
    
    # Create retention tracking table
    op.create_table(
        'data_retention_tracking',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('policy_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('entity_type', sa.Enum('user_data', 'transaction', 'kyc_document', 'audit_log', 
                                         'session_data', 'communication', 'analytics', 'log', 'backup',
                                         name='entity_type'), nullable=False),
        sa.Column('entity_id', sa.String(100), nullable=False),
        sa.Column('entity_table', sa.String(100), nullable=False),
        sa.Column('status', sa.Enum('active', 'scheduled_for_deletion', 'deletion_approved', 'deleted', 'legal_hold',
                                   name='retention_status'), nullable=False, server_default='active'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('last_activity_date', sa.DateTime(), nullable=True),
        sa.Column('scheduled_deletion_date', sa.DateTime(), nullable=True),
        sa.Column('deletion_date', sa.DateTime(), nullable=True),
        sa.Column('approval_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('approved_by', sa.String(100), nullable=True),
        sa.Column('approval_date', sa.DateTime(), nullable=True),
        sa.Column('legal_hold_reason', sa.Text(), nullable=True),
        sa.Column('metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.ForeignKeyConstraint(['policy_id'], ['data_retention_policies.id'], ondelete='CASCADE'),
    )
    
    # Create indexes on tracking table
    op.create_index('ix_data_retention_tracking_entity_id', 'data_retention_tracking', ['entity_id'])
    op.create_index('ix_data_retention_tracking_entity_table', 'data_retention_tracking', ['entity_table'])
    op.create_index('ix_data_retention_tracking_status', 'data_retention_tracking', ['status'])
    op.create_index('ix_data_retention_tracking_scheduled_deletion_date', 'data_retention_tracking', ['scheduled_deletion_date'])
    
    # Create deletion logs table
    op.create_table(
        'data_deletion_logs',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('policy_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('tracking_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('entity_type', sa.Enum('user_data', 'transaction', 'kyc_document', 'audit_log', 
                                         'session_data', 'communication', 'analytics', 'log', 'backup',
                                         name='entity_type'), nullable=False),
        sa.Column('entity_id', sa.String(100), nullable=False),
        sa.Column('entity_table', sa.String(100), nullable=False),
        sa.Column('deletion_date', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('deletion_method', sa.Enum('standard', 'secure', 'legal_hold',
                                            name='retention_type'), nullable=False),
        sa.Column('performed_by', sa.String(100), nullable=False, server_default='system'),
        sa.Column('deletion_reason', sa.Text(), nullable=True),
        sa.Column('success', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.ForeignKeyConstraint(['policy_id'], ['data_retention_policies.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['tracking_id'], ['data_retention_tracking.id'], ondelete='SET NULL'),
    )
    
    # Create indexes on deletion logs table
    op.create_index('ix_data_deletion_logs_entity_id', 'data_deletion_logs', ['entity_id'])
    op.create_index('ix_data_deletion_logs_entity_table', 'data_deletion_logs', ['entity_table'])
    op.create_index('ix_data_deletion_logs_deletion_date', 'data_deletion_logs', ['deletion_date'])
    
    # Create unique composite constraint for entity tracking
    op.create_index(
        'uq_data_retention_tracking_entity',
        'data_retention_tracking',
        ['entity_type', 'entity_id', 'entity_table'],
        unique=True
    )
    
    # Add trigger to update updated_at timestamp on policy updates
    op.execute("""
        CREATE OR REPLACE FUNCTION update_updated_at_column()
        RETURNS TRIGGER AS $$
        BEGIN
            NEW.updated_at = now();
            RETURN NEW;
        END;
        $$ language 'plpgsql';
    """)
    
    op.execute("""
        CREATE TRIGGER update_data_retention_policy_updated_at
        BEFORE UPDATE ON data_retention_policies
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    """)


def downgrade() -> None:
    # Drop tables
    op.drop_table('data_deletion_logs')
    op.drop_table('data_retention_tracking')
    op.drop_table('data_retention_policies')
    
    # Drop trigger function
    op.execute("DROP FUNCTION IF EXISTS update_updated_at_column()")
    
    # Drop enum types
    op.execute("DROP TYPE IF EXISTS retention_status")
    op.execute("DROP TYPE IF EXISTS entity_type")
    op.execute("DROP TYPE IF EXISTS retention_type")
    op.execute("DROP TYPE IF EXISTS retention_period") 