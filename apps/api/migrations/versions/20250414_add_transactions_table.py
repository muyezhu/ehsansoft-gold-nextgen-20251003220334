"""Create transactions table

Revision ID: d2f8f3ac89c1
Revises: 7e4b2c91a6d2
Create Date: 2025-04-14 16:30:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'd2f8f3ac89c1'
down_revision = '7e4b2c91a6d2'  # This should match your last migration ID
branch_labels = None
depends_on = None


def upgrade():
    # Create transactions table
    op.create_table(
        'transactions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False, index=True),
        sa.Column('transaction_type', sa.String(20), nullable=False, index=True),
        sa.Column('amount', sa.Float(), nullable=False),
        sa.Column('currency', sa.String(10), nullable=False, index=True),
        sa.Column('status', sa.String(20), nullable=False, index=True, server_default='pending'),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('reference_id', sa.String(100), nullable=False, unique=True, index=True),
        sa.Column('payment_method_id', sa.Integer(), nullable=True),
        sa.Column('recipient_id', sa.Integer(), nullable=True),
        sa.Column('order_id', sa.Integer(), nullable=True),
        sa.Column('signature', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP'), onupdate=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('completed_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['payment_method_id'], ['payment_methods.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['recipient_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['order_id'], ['orders.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create indexes for better query performance
    op.create_index('ix_transactions_user_id', 'transactions', ['user_id'])
    op.create_index('ix_transactions_transaction_type', 'transactions', ['transaction_type'])
    op.create_index('ix_transactions_currency', 'transactions', ['currency'])
    op.create_index('ix_transactions_status', 'transactions', ['status'])
    op.create_index('ix_transactions_reference_id', 'transactions', ['reference_id'], unique=True)
    op.create_index('ix_transactions_created_at', 'transactions', ['created_at'])
    
    # Create composite index for common queries
    op.create_index(
        'ix_transactions_user_status_date',
        'transactions',
        ['user_id', 'status', 'created_at']
    )


def downgrade():
    # Drop indexes
    op.drop_index('ix_transactions_user_status_date')
    op.drop_index('ix_transactions_created_at')
    op.drop_index('ix_transactions_reference_id')
    op.drop_index('ix_transactions_status')
    op.drop_index('ix_transactions_currency')
    op.drop_index('ix_transactions_transaction_type')
    op.drop_index('ix_transactions_user_id')
    
    # Drop table
    op.drop_table('transactions') 