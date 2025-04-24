"""Core database tables

Revision ID: 20250501_core_tables
Revises: 20250415_add_bank_cards_table
Create Date: 2025-05-01 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
import sqlmodel
from sqlalchemy.dialects.postgresql import JSON

# revision identifiers, used by Alembic.
revision = '20250501_core_tables'
down_revision = '20250415_add_bank_cards_table'
branch_labels = None
depends_on = None


def upgrade():
    # ### Create pages table ###
    op.create_table('pages',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('slug', sa.String(length=255), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('meta_description', sa.String(length=255), nullable=True),
        sa.Column('meta_keywords', sa.String(length=255), nullable=True),
        sa.Column('is_published', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_pages_slug'), 'pages', ['slug'], unique=True)
    op.create_index(op.f('ix_pages_is_published'), 'pages', ['is_published'], unique=False)

    # ### Create original_pages table ###
    op.create_table('original_pages',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('slug', sa.String(length=255), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('raw_html', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_original_pages_slug'), 'original_pages', ['slug'], unique=True)

    # ### Create notifications table ###
    op.create_table('notifications',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('user_id', sa.String(length=100), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('type', sa.String(length=50), nullable=False),
        sa.Column('reference_id', sa.String(length=100), nullable=True),
        sa.Column('reference_type', sa.String(length=50), nullable=True),
        sa.Column('is_read', sa.Boolean(), nullable=False, default=False),
        sa.Column('is_delivered', sa.Boolean(), nullable=False, default=False),
        sa.Column('email_delivered', sa.Boolean(), nullable=False, default=False),
        sa.Column('sms_delivered', sa.Boolean(), nullable=False, default=False),
        sa.Column('push_delivered', sa.Boolean(), nullable=False, default=False),
        sa.Column('action_url', sa.String(length=255), nullable=True),
        sa.Column('action_text', sa.String(length=50), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('read_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_notifications_user_id'), 'notifications', ['user_id'], unique=False)
    op.create_index(op.f('ix_notifications_reference_id'), 'notifications', ['reference_id'], unique=False)
    op.create_index(op.f('ix_notifications_created_at'), 'notifications', ['created_at'], unique=False)

    # ### Create wallets table ###
    op.create_table('wallets',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('user_id', sa.String(length=100), nullable=False),
        sa.Column('currency', sa.String(length=10), nullable=False),
        sa.Column('balance', sa.Numeric(precision=24, scale=8), nullable=False, default=0),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_wallets_user_id'), 'wallets', ['user_id'], unique=False)
    op.create_unique_constraint('uq_wallets_user_id_currency', 'wallets', ['user_id', 'currency'])

    # ### Create wallet_transactions table ###
    op.create_table('wallet_transactions',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('wallet_id', sa.String(length=100), nullable=False),
        sa.Column('user_id', sa.String(length=100), nullable=False),
        sa.Column('amount', sa.Numeric(precision=24, scale=8), nullable=False),
        sa.Column('currency', sa.String(length=10), nullable=False),
        sa.Column('direction', sa.String(length=5), nullable=False),
        sa.Column('reference_id', sa.String(length=100), nullable=True),
        sa.Column('reference_type', sa.String(length=50), nullable=True),
        sa.Column('description', sa.String(length=255), nullable=True),
        sa.Column('balance_after', sa.Numeric(precision=24, scale=8), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['wallet_id'], ['wallets.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_wallet_transactions_wallet_id'), 'wallet_transactions', ['wallet_id'], unique=False)
    op.create_index(op.f('ix_wallet_transactions_user_id'), 'wallet_transactions', ['user_id'], unique=False)
    op.create_index(op.f('ix_wallet_transactions_reference_id'), 'wallet_transactions', ['reference_id'], unique=False)
    op.create_index(op.f('ix_wallet_transactions_created_at'), 'wallet_transactions', ['created_at'], unique=False)

    # ### Create wallet_snapshots table ###
    op.create_table('wallet_snapshots',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('wallet_id', sa.String(length=100), nullable=False),
        sa.Column('user_id', sa.String(length=100), nullable=False),
        sa.Column('currency', sa.String(length=10), nullable=False),
        sa.Column('balance', sa.Numeric(precision=24, scale=8), nullable=False),
        sa.Column('equivalent_value', sa.Numeric(precision=24, scale=8), nullable=True),
        sa.Column('snapshot_time', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['wallet_id'], ['wallets.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_wallet_snapshots_wallet_id'), 'wallet_snapshots', ['wallet_id'], unique=False)
    op.create_index(op.f('ix_wallet_snapshots_user_id'), 'wallet_snapshots', ['user_id'], unique=False)
    op.create_index(op.f('ix_wallet_snapshots_snapshot_time'), 'wallet_snapshots', ['snapshot_time'], unique=False)

    # ### Create audit_logs table ###
    op.create_table('audit_logs',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('timestamp', sa.DateTime(), nullable=False),
        sa.Column('user_id', sa.String(length=100), nullable=True),
        sa.Column('action', sa.String(length=50), nullable=False),
        sa.Column('resource_type', sa.String(length=100), nullable=False),
        sa.Column('resource_id', sa.String(length=100), nullable=True),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('ip_address', sa.String(length=45), nullable=True),
        sa.Column('user_agent', sa.String(length=255), nullable=True),
        sa.Column('metadata', JSON(), nullable=True),
        sa.Column('previous_hash', sa.String(length=64), nullable=True),
        sa.Column('hash', sa.String(length=64), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_audit_logs_timestamp'), 'audit_logs', ['timestamp'], unique=False)
    op.create_index(op.f('ix_audit_logs_user_id'), 'audit_logs', ['user_id'], unique=False)
    op.create_index(op.f('ix_audit_logs_resource_type'), 'audit_logs', ['resource_type'], unique=False)
    op.create_index(op.f('ix_audit_logs_resource_id'), 'audit_logs', ['resource_id'], unique=False)
    op.create_index(op.f('ix_audit_logs_hash'), 'audit_logs', ['hash'], unique=False)


def downgrade():
    op.drop_table('audit_logs')
    op.drop_table('wallet_snapshots')
    op.drop_table('wallet_transactions')
    op.drop_table('wallets')
    op.drop_table('notifications')
    op.drop_table('original_pages')
    op.drop_table('pages') 