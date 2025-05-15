"""Add CHECK constraint and DEFERRABLE INITIALLY DEFERRED foreign keys

Revision ID: 20250516_add_check_constraint
Revises: 20250502_add_optimized_indexes
Create Date: 2025-05-16 14:30:00.000000

This migration:
1. Adds CHECK constraints to ensure transaction amounts are positive
2. Modifies foreign keys to be DEFERRABLE INITIALLY DEFERRED to avoid deadlocks
   during complex transaction operations
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.schema import AddConstraint, DropConstraint


# revision identifiers, used by Alembic.
revision = '20250516_add_check_constraint'
down_revision = '20250502_add_optimized_indexes'
branch_labels = None
depends_on = None


def upgrade():
    # Add CHECK constraint for wallet_transactions table
    op.execute("""
    ALTER TABLE wallet_transactions 
    ADD CONSTRAINT ck_wallet_transactions_amount_positive 
    CHECK (amount > 0);
    """)
    
    # Add CHECK constraint for transactions table
    op.execute("""
    ALTER TABLE transactions
    ADD CONSTRAINT ck_transactions_amount_positive
    CHECK (amount > 0);
    """)
    
    # Modify wallet_id foreign key in wallet_transactions to be DEFERRABLE INITIALLY DEFERRED
    # First drop the existing foreign key
    op.execute("""
    ALTER TABLE wallet_transactions
    DROP CONSTRAINT IF EXISTS wallet_transactions_wallet_id_fkey;
    """)
    
    # Then recreate it as DEFERRABLE INITIALLY DEFERRED
    op.execute("""
    ALTER TABLE wallet_transactions
    ADD CONSTRAINT wallet_transactions_wallet_id_fkey
    FOREIGN KEY (wallet_id) REFERENCES wallets(id)
    DEFERRABLE INITIALLY DEFERRED;
    """)
    
    # Modify user_id foreign key in wallet_transactions to be DEFERRABLE INITIALLY DEFERRED
    op.execute("""
    ALTER TABLE wallet_transactions
    DROP CONSTRAINT IF EXISTS wallet_transactions_user_id_fkey;
    """)
    
    op.execute("""
    ALTER TABLE wallet_transactions
    ADD CONSTRAINT wallet_transactions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id)
    DEFERRABLE INITIALLY DEFERRED;
    """)
    
    # Modify user_id foreign key in wallets to be DEFERRABLE INITIALLY DEFERRED
    op.execute("""
    ALTER TABLE wallets
    DROP CONSTRAINT IF EXISTS wallets_user_id_fkey;
    """)
    
    op.execute("""
    ALTER TABLE wallets
    ADD CONSTRAINT wallets_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id)
    DEFERRABLE INITIALLY DEFERRED;
    """)
    
    # Modify order_id foreign key in transactions to be DEFERRABLE INITIALLY DEFERRED
    op.execute("""
    ALTER TABLE transactions
    DROP CONSTRAINT IF EXISTS transactions_order_id_fkey;
    """)
    
    op.execute("""
    ALTER TABLE transactions
    ADD CONSTRAINT transactions_order_id_fkey
    FOREIGN KEY (order_id) REFERENCES orders(id)
    DEFERRABLE INITIALLY DEFERRED;
    """)
    
    # Modify user_id foreign key in transactions to be DEFERRABLE INITIALLY DEFERRED
    op.execute("""
    ALTER TABLE transactions
    DROP CONSTRAINT IF EXISTS transactions_user_id_fkey;
    """)
    
    op.execute("""
    ALTER TABLE transactions
    ADD CONSTRAINT transactions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id)
    DEFERRABLE INITIALLY DEFERRED;
    """)


def downgrade():
    # Remove CHECK constraints
    op.execute("""
    ALTER TABLE wallet_transactions 
    DROP CONSTRAINT IF EXISTS ck_wallet_transactions_amount_positive;
    """)
    
    op.execute("""
    ALTER TABLE transactions
    DROP CONSTRAINT IF EXISTS ck_transactions_amount_positive;
    """)
    
    # Restore normal foreign keys for wallet_transactions
    op.execute("""
    ALTER TABLE wallet_transactions
    DROP CONSTRAINT IF EXISTS wallet_transactions_wallet_id_fkey;
    """)
    
    op.execute("""
    ALTER TABLE wallet_transactions
    ADD CONSTRAINT wallet_transactions_wallet_id_fkey
    FOREIGN KEY (wallet_id) REFERENCES wallets(id);
    """)
    
    op.execute("""
    ALTER TABLE wallet_transactions
    DROP CONSTRAINT IF EXISTS wallet_transactions_user_id_fkey;
    """)
    
    op.execute("""
    ALTER TABLE wallet_transactions
    ADD CONSTRAINT wallet_transactions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id);
    """)
    
    # Restore normal foreign keys for wallets
    op.execute("""
    ALTER TABLE wallets
    DROP CONSTRAINT IF EXISTS wallets_user_id_fkey;
    """)
    
    op.execute("""
    ALTER TABLE wallets
    ADD CONSTRAINT wallets_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id);
    """)
    
    # Restore normal foreign keys for transactions
    op.execute("""
    ALTER TABLE transactions
    DROP CONSTRAINT IF EXISTS transactions_order_id_fkey;
    """)
    
    op.execute("""
    ALTER TABLE transactions
    ADD CONSTRAINT transactions_order_id_fkey
    FOREIGN KEY (order_id) REFERENCES orders(id);
    """)
    
    op.execute("""
    ALTER TABLE transactions
    DROP CONSTRAINT IF EXISTS transactions_user_id_fkey;
    """)
    
    op.execute("""
    ALTER TABLE transactions
    ADD CONSTRAINT transactions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id);
    """) 