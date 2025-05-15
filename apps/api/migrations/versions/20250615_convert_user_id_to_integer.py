"""Convert user_id fields to Integer

Revision ID: 20250615_convert_user_id_to_integer
Revises: 20250501_core_tables
Create Date: 2025-06-15 09:00:00.000000

This migration converts the users.id field and all related foreign keys
from UUID/String to Integer. This ensures consistent data types across the system
and improves query performance for joins on these fields.
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
import uuid
import itertools

# revision identifiers, used by Alembic.
revision = '20250615_convert_user_id_to_integer'
down_revision = '20250501_core_tables'
branch_labels = None
depends_on = None


def upgrade():
    # Create a connection for raw SQL execution
    conn = op.get_bind()
    
    # Step 1: Add temporary integer ID columns to the users table
    op.add_column('users', sa.Column('temp_id', sa.Integer(), nullable=True))
    
    # Step 2: Generate sequential IDs for all existing users
    # This creates a mapping from UUID to new integer ID
    users = conn.execute("SELECT id FROM users").fetchall()
    for i, (uuid_id,) in enumerate(users, start=1):
        conn.execute(f"UPDATE users SET temp_id = {i} WHERE id = '{uuid_id}'")
    
    # Step 3: Add temporary integer columns to tables with user_id foreign keys
    tables_with_fk = [
        ('wallets', 'user_id'),
        ('wallet_transactions', 'user_id'),
        ('wallet_snapshots', 'user_id'),
        ('notifications', 'user_id'),
        # Add other tables with user_id foreign keys here
    ]
    
    for table, fk_column in tables_with_fk:
        op.add_column(table, sa.Column(f'temp_{fk_column}', sa.Integer(), nullable=True))
    
    # Step 4: Populate temporary integer columns based on the mapping
    for table, fk_column in tables_with_fk:
        conn.execute(f"""
            UPDATE {table} t
            SET temp_{fk_column} = u.temp_id
            FROM users u
            WHERE t.{fk_column} = u.id
        """)
    
    # Step 5: Drop existing foreign key constraints
    for table, fk_column in tables_with_fk:
        # Get the constraint name
        constraint_name = f"{table}_{fk_column}_fkey"
        op.drop_constraint(constraint_name, table, type_='foreignkey')
    
    # Step 6: Rename primary key column and make it an integer in users table
    op.drop_constraint('users_pkey', 'users', type_='primary')
    op.drop_column('users', 'id')
    op.alter_column('users', 'temp_id', new_column_name='id', nullable=False)
    op.create_primary_key('users_pkey', 'users', ['id'])
    
    # Step 7: Update foreign key columns in all related tables
    for table, fk_column in tables_with_fk:
        op.drop_column(table, fk_column)
        op.alter_column(table, f'temp_{fk_column}', new_column_name=fk_column, nullable=False)
        
        # Recreate foreign key constraints
        op.create_foreign_key(
            f"{table}_{fk_column}_fkey",
            table,
            'users', 
            [fk_column], 
            ['id']
        )
    
    # Step 8: Recreate indexes that might have been dropped
    for table, fk_column in tables_with_fk:
        op.create_index(
            op.f(f'ix_{table}_{fk_column}'),
            table,
            [fk_column],
            unique=False
        )
    
    # Step 9: Create sequence for user IDs if it doesn't exist
    op.execute("CREATE SEQUENCE IF NOT EXISTS users_id_seq")
    op.execute("SELECT setval('users_id_seq', (SELECT MAX(id) FROM users))")
    op.execute("ALTER TABLE users ALTER COLUMN id SET DEFAULT nextval('users_id_seq')")


def downgrade():
    """
    Warning: Downgrading this migration is lossy. It will convert integer IDs back to UUIDs,
    but the original UUIDs are not preserved.
    """
    conn = op.get_bind()
    
    # Step 1: Add temporary UUID columns
    op.add_column('users', sa.Column('temp_id', postgresql.UUID(), nullable=True))
    
    # Step 2: Generate new UUIDs for all existing users
    conn.execute("UPDATE users SET temp_id = gen_random_uuid()")
    
    # Step 3: Add temporary UUID columns to tables with user_id foreign keys
    tables_with_fk = [
        ('wallets', 'user_id'),
        ('wallet_transactions', 'user_id'),
        ('wallet_snapshots', 'user_id'),
        ('notifications', 'user_id'),
        # Add other tables with user_id foreign keys here
    ]
    
    for table, fk_column in tables_with_fk:
        op.add_column(table, sa.Column(f'temp_{fk_column}', postgresql.UUID(), nullable=True))
    
    # Step 4: Populate temporary UUID columns based on the mapping
    for table, fk_column in tables_with_fk:
        conn.execute(f"""
            UPDATE {table} t
            SET temp_{fk_column} = u.temp_id
            FROM users u
            WHERE t.{fk_column} = u.id
        """)
    
    # Step 5: Drop existing foreign key constraints
    for table, fk_column in tables_with_fk:
        constraint_name = f"{table}_{fk_column}_fkey"
        op.drop_constraint(constraint_name, table, type_='foreignkey')
    
    # Step 6: Rename primary key column and make it a UUID in users table
    op.drop_constraint('users_pkey', 'users', type_='primary')
    op.drop_column('users', 'id')
    op.alter_column('users', 'temp_id', new_column_name='id', nullable=False)
    op.create_primary_key('users_pkey', 'users', ['id'])
    
    # Step 7: Update foreign key columns in all related tables
    for table, fk_column in tables_with_fk:
        op.drop_column(table, fk_column)
        op.alter_column(table, f'temp_{fk_column}', new_column_name=fk_column, nullable=False)
        
        # Recreate foreign key constraints
        op.create_foreign_key(
            f"{table}_{fk_column}_fkey",
            table,
            'users', 
            [fk_column], 
            ['id']
        )
    
    # Step 8: Recreate indexes that might have been dropped
    for table, fk_column in tables_with_fk:
        op.create_index(
            op.f(f'ix_{table}_{fk_column}'),
            table,
            [fk_column],
            unique=False
        )
    
    # Step 9: Remove the sequence
    op.execute("ALTER TABLE users ALTER COLUMN id DROP DEFAULT")
    op.execute("DROP SEQUENCE IF EXISTS users_id_seq") 