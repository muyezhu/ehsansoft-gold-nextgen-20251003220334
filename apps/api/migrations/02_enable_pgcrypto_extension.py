"""
Migration to enable pgcrypto extension for column-level encryption.
"""
from alembic import op

# revision identifiers, used by Alembic.
revision = '02_enable_pgcrypto'
down_revision = '01_create_balance_snapshots'
branch_labels = None
depends_on = None


def upgrade():
    # Enable the pgcrypto extension which provides cryptographic functions
    op.execute('CREATE EXTENSION IF NOT EXISTS pgcrypto;')
    
    # Create a table to store sensitive user data with encrypted columns
    op.execute('''
    CREATE TABLE IF NOT EXISTS user_sensitive_data (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR(36) NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        
        -- Encrypted address information
        encrypted_full_address TEXT,
        encrypted_phone_number TEXT,
        
        -- Encrypted payment information
        encrypted_card_number TEXT,
        encrypted_bank_account TEXT,
        
        -- Encrypted personal identifiers
        encrypted_national_id TEXT,
        encrypted_tax_id TEXT,
        
        -- Metadata
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
    );
    ''')
    
    # Add indexes
    op.execute('CREATE INDEX idx_user_sensitive_data_user_id ON user_sensitive_data(user_id);')
    
    # Create a trigger to automatically update the updated_at timestamp
    op.execute('''
    CREATE OR REPLACE FUNCTION update_modified_column()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = now();
        RETURN NEW;
    END;
    $$ language 'plpgsql';
    ''')
    
    op.execute('''
    CREATE TRIGGER update_user_sensitive_data_updated_at
    BEFORE UPDATE ON user_sensitive_data
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();
    ''')
    
    # Create encryption/decryption functions using pgcrypto
    op.execute('''
    CREATE OR REPLACE FUNCTION encrypt_value(value TEXT, key TEXT)
    RETURNS TEXT AS $$
    BEGIN
        RETURN encode(
            pgp_sym_encrypt(
                value,
                key,
                'compress-algo=2, cipher-algo=aes256'
            ),
            'base64'
        );
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;
    ''')
    
    op.execute('''
    CREATE OR REPLACE FUNCTION decrypt_value(encrypted_value TEXT, key TEXT)
    RETURNS TEXT AS $$
    DECLARE
        decrypted TEXT;
    BEGIN
        BEGIN
            decrypted := pgp_sym_decrypt(
                decode(encrypted_value, 'base64'),
                key
            );
            RETURN decrypted;
        EXCEPTION WHEN OTHERS THEN
            RETURN NULL;
        END;
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;
    ''')


def downgrade():
    # Drop functions
    op.execute('DROP FUNCTION IF EXISTS encrypt_value;')
    op.execute('DROP FUNCTION IF EXISTS decrypt_value;')
    
    # Drop trigger and function
    op.execute('DROP TRIGGER IF EXISTS update_user_sensitive_data_updated_at ON user_sensitive_data;')
    op.execute('DROP FUNCTION IF EXISTS update_modified_column;')
    
    # Drop table
    op.execute('DROP TABLE IF EXISTS user_sensitive_data;')
    
    # Don't drop the pgcrypto extension as it might be used by other applications 