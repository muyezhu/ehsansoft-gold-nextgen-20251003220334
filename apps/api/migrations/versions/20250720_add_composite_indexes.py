"""
Add composite indexes to improve query performance.

Revision ID: 20250720_add_composite_indexes
Revises: 20250715_add_webhook_logs_table
Create Date: 2025-07-20 15:30:00.000000
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic
revision = '20250720_add_composite_indexes'
down_revision = '20250715_add_webhook_logs_table'  # Adjust this to the latest migration
branch_labels = None
depends_on = None


def upgrade():
    """Add composite indexes for improved query performance."""
    # Add composite index for transactions table
    # This optimizes queries that filter by user_id and order by created_at (common for transaction history)
    op.create_index(
        'ix_transactions_user_id_created_at',
        'transactions',
        ['user_id', 'created_at'],
        postgresql_concurrently=True  # Create index concurrently to avoid locking the table
    )
    
    # Add composite index for transactions with filters by type and currency
    op.create_index(
        'ix_transactions_user_id_type_currency',
        'transactions',
        ['user_id', 'transaction_type', 'currency'],
        postgresql_concurrently=True
    )
    
    # Add composite index for transactions with status filter
    op.create_index(
        'ix_transactions_user_id_status_created_at',
        'transactions',
        ['user_id', 'status', 'created_at'],
        postgresql_concurrently=True
    )
    
    # Add composite index for orders table
    op.create_index(
        'ix_orders_user_id_status_created_at',
        'orders',
        ['user_id', 'status', 'created_at'],
        postgresql_concurrently=True
    )
    
    # Add composite index for ledger entries
    op.create_index(
        'ix_ledger_entries_transaction_id_account_id',
        'ledger_entries',
        ['transaction_id', 'account_id'],
        postgresql_concurrently=True
    )


def downgrade():
    """Remove composite indexes."""
    op.drop_index('ix_transactions_user_id_created_at', table_name='transactions')
    op.drop_index('ix_transactions_user_id_type_currency', table_name='transactions')
    op.drop_index('ix_transactions_user_id_status_created_at', table_name='transactions')
    op.drop_index('ix_orders_user_id_status_created_at', table_name='orders')
    op.drop_index('ix_ledger_entries_transaction_id_account_id', table_name='ledger_entries') 