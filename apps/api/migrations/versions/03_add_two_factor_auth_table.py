"""Add two_factor_auth table for 2FA support

Revision ID: 03_add_two_factor_auth
Revises: 02_enable_pgcrypto_extension
Create Date: 2023-06-03 10:24:56.789012

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
import json

# revision identifiers, used by Alembic.
revision = '03_add_two_factor_auth'
down_revision = '02_enable_pgcrypto_extension'
branch_labels = None
depends_on = None


def upgrade():
    """
    Create the two_factor_auth table for storing 2FA information.
    """
    # Create the two_factor_auth table
    op.create_table(
        'two_factor_auth',
        sa.Column('user_id', sa.String(), nullable=False),
        sa.Column('secret', sa.String(255), nullable=False),
        sa.Column('is_enabled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('backup_codes', sa.String(1000), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name='fk_two_factor_auth_user_id', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('user_id')
    )
    
    # Add index for faster lookups
    op.create_index('ix_two_factor_auth_user_id', 'two_factor_auth', ['user_id'], unique=True)
    
    # Setup trigger to automatically update updated_at timestamp
    op.execute("""
    CREATE OR REPLACE FUNCTION update_two_factor_auth_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = now();
        RETURN NEW;
    END;
    $$ language 'plpgsql';
    """)
    
    op.execute("""
    CREATE TRIGGER trig_update_two_factor_auth_updated_at 
    BEFORE UPDATE ON two_factor_auth
    FOR EACH ROW EXECUTE PROCEDURE update_two_factor_auth_updated_at();
    """)
    
    # Add encryption for the secret column using pgcrypto
    op.execute("""
    CREATE OR REPLACE FUNCTION encrypt_two_factor_secret() RETURNS TRIGGER AS $$
    BEGIN
        -- Encrypt the secret using pgp_sym_encrypt
        NEW.secret = pgp_sym_encrypt(
            NEW.secret,
            current_setting('app.encryption_key')
        );
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    """)
    
    op.execute("""
    CREATE TRIGGER trig_encrypt_two_factor_secret
    BEFORE INSERT OR UPDATE OF secret ON two_factor_auth
    FOR EACH ROW EXECUTE PROCEDURE encrypt_two_factor_secret();
    """)
    
    # Add decryption function for the secret column
    op.execute("""
    CREATE OR REPLACE FUNCTION decrypt_two_factor_secret(encrypted_secret text) RETURNS text AS $$
    BEGIN
        -- Decrypt the secret using pgp_sym_decrypt
        RETURN pgp_sym_decrypt(
            encrypted_secret,
            current_setting('app.encryption_key')
        );
    END;
    $$ LANGUAGE plpgsql;
    """)
    
    # Create a view that automatically decrypts the secret
    op.execute("""
    CREATE OR REPLACE VIEW vw_two_factor_auth AS
    SELECT
        user_id,
        decrypt_two_factor_secret(secret) AS decrypted_secret,
        is_enabled,
        backup_codes,
        created_at,
        updated_at
    FROM two_factor_auth;
    """)


def downgrade():
    """
    Remove the two_factor_auth table and related objects.
    """
    # Drop the view
    op.execute("DROP VIEW IF EXISTS vw_two_factor_auth;")
    
    # Drop the functions
    op.execute("DROP FUNCTION IF EXISTS decrypt_two_factor_secret(text);")
    op.execute("DROP FUNCTION IF EXISTS encrypt_two_factor_secret();")
    op.execute("DROP FUNCTION IF EXISTS update_two_factor_auth_updated_at();")
    
    # Drop the table
    op.drop_index('ix_two_factor_auth_user_id', table_name='two_factor_auth')
    op.drop_table('two_factor_auth') 