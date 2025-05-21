"""Create chart of accounts table

Revision ID: 20250710_chart_of_accounts
Revises: 20250620_add_admin_dashboard_materialized_views
Create Date: 2025-07-10 10:00:00

"""
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from alembic import op

# revision identifiers, used by Alembic.
revision = "20250710_chart_of_accounts"
down_revision = "20250620_add_admin_dashboard_materialized_views"
branch_labels = None
depends_on = None


def upgrade():
    # Create accounts table
    op.create_table(
        "accounts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("code", sa.String(20), nullable=False, index=True, unique=True),
        sa.Column("name", sa.String(100), nullable=False, unique=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("account_type", sa.String(20), nullable=False, index=True),
        sa.Column("category", sa.String(30), nullable=True, index=True),
        sa.Column("currency", sa.String(3), nullable=True),
        sa.Column("is_system", sa.Boolean(), nullable=False, default=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, default=True),
        sa.Column("parent_id", sa.String(20), nullable=True, index=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    
    # Add account_id to ledger_entries if it doesn't exist
    op.execute("SELECT column_name FROM information_schema.columns WHERE table_name='ledger_entries' AND column_name='accountId'")
    has_account_id = op.get_bind().fetchone()
    
    if not has_account_id:
        op.add_column(
            "ledger_entries",
            sa.Column("accountId", sa.Integer(), nullable=True),
        )
        op.create_index(
            "ix_ledger_entries_account_id", "ledger_entries", ["accountId"]
        )
    
    # Add foreign key to ledger_entries.account_id referencing accounts.id
    op.execute("SELECT constraint_name FROM information_schema.table_constraints WHERE constraint_name='fk_ledger_entries_accountId'")
    has_fk = op.get_bind().fetchone()
    
    if not has_fk:
        op.create_foreign_key(
            "fk_ledger_entries_accountId",
            "ledger_entries",
            "accounts",
            ["accountId"],
            ["id"],
        )


def downgrade():
    # Remove foreign key from ledger_entries.account_id
    op.execute("SELECT constraint_name FROM information_schema.table_constraints WHERE constraint_name='fk_ledger_entries_accountId'")
    has_fk = op.get_bind().fetchone()
    
    if has_fk:
        op.drop_constraint(
            "fk_ledger_entries_accountId",
            "ledger_entries",
            type_="foreignkey",
        )
    
    # Remove account_id column from ledger_entries
    op.execute("SELECT column_name FROM information_schema.columns WHERE table_name='ledger_entries' AND column_name='accountId'")
    has_account_id = op.get_bind().fetchone()
    
    if has_account_id:
        op.drop_index("ix_ledger_entries_account_id", "ledger_entries")
        op.drop_column("ledger_entries", "accountId")
    
    # Drop accounts table
    op.drop_table("accounts") 