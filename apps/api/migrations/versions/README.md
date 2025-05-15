# PII Encryption Migration

This directory contains migration scripts for encrypting personally identifiable information (PII) in the database using PostgreSQL's pgcrypto extension.

## Migration Overview

1. `02_enable_pgcrypto_extension.py`: Enables the pgcrypto extension and creates encryption/decryption functions
2. `encrypt_user_profile.sql`: Creates the user_profiles table with encrypted columns and migrates data from the users table

## Running the Migrations

### Prerequisites

1. Ensure you have PostgreSQL 12+ installed with administrator privileges
2. Set the encryption key environment variable:
   ```
   export MELLIGOLD_ENCRYPTION_KEY="your-secure-key-here"
   ```
   or in PostgreSQL:
   ```sql
   SET app.encryption_key = 'your-secure-key-here';
   ```

### Step 1: Enable pgcrypto and create functions

Run the first migration to enable the pgcrypto extension:

```bash
alembic upgrade 02_enable_pgcrypto
```

This creates:
- The pgcrypto extension
- Encryption/decryption functions
- Initial user_sensitive_data table (for legacy support)

### Step 2: Create user_profiles table and migrate data

Run the SQL migration script to create the user_profiles table and migrate data:

```bash
psql -d your_database -f apps/api/migrations/versions/encrypt_user_profile.sql
```

This script:
1. Creates the user_profiles table with columns for encrypted data
2. Creates encrypt_pii and decrypt_pii functions
3. Migrates data from the users table to user_profiles, encrypting sensitive fields
4. Removes the migrated columns from the users table

### Verify the Migration

To verify the migration was successful, you can run:

```sql
-- Check that user profiles were created
SELECT COUNT(*) FROM user_profiles;

-- Check that data is encrypted
SELECT "fullName", "phoneNumber" FROM user_profiles LIMIT 5;

-- Verify decryption works (replace with your actual encryption key)
SELECT 
  decrypt_pii("fullName", 'your-encryption-key-here') AS decrypted_name,
  decrypt_pii("phoneNumber", 'your-encryption-key-here') AS decrypted_phone
FROM user_profiles LIMIT 5;
```

## Rollback Procedure

If you need to roll back the migration:

1. Restore the columns to the users table:
```sql
ALTER TABLE users 
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS phone_number TEXT,
  ADD COLUMN IF NOT EXISTS country VARCHAR(2),
  ADD COLUMN IF NOT EXISTS has_completed_kyc BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS kyc_level INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS withdrawal_limit NUMERIC(18, 8) DEFAULT 1000.0,
  ADD COLUMN IF NOT EXISTS transaction_limit NUMERIC(18, 8) DEFAULT 10000.0;
```

2. Copy data back from user_profiles to users:
```sql
UPDATE users u
SET 
  full_name = decrypt_pii(up."fullName", 'your-encryption-key-here'),
  phone_number = decrypt_pii(up."phoneNumber", 'your-encryption-key-here'),
  country = up.country,
  has_completed_kyc = up."isKycVerified",
  kyc_level = up."kycLevel",
  withdrawal_limit = up."withdrawalLimit",
  transaction_limit = up."transactionLimit"
FROM user_profiles up
WHERE u.id = up."userId";
```

3. Drop the user_profiles table:
```sql
DROP TABLE IF EXISTS user_profiles;
```

## Security Notes

- Store the encryption key securely, separate from the application code
- Rotate the encryption key periodically using a key rotation strategy
- Ensure only authorized services have access to the decryption functions
- Monitor database access to detect unauthorized attempts to access encrypted data 