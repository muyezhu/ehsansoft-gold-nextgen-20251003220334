-- Enable pgcrypto extension for encryption functions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Create function to encrypt values
CREATE OR REPLACE FUNCTION encrypt_pii(data text, key text) RETURNS text AS $$
BEGIN
  RETURN pgp_sym_encrypt(data, key);
END;
$$ LANGUAGE plpgsql;

-- Create function to decrypt values
CREATE OR REPLACE FUNCTION decrypt_pii(data text, key text) RETURNS text AS $$
BEGIN
  RETURN pgp_sym_decrypt(data::bytea, key);
END;
$$ LANGUAGE plpgsql;

-- Create user_profiles table with encrypted columns
CREATE TABLE IF NOT EXISTS "user_profiles" (
  "id" TEXT PRIMARY KEY,
  "userId" INTEGER UNIQUE NOT NULL,
  "fullName" TEXT,
  "phoneNumber" TEXT,
  "nationalId" TEXT,
  "dateOfBirth" TEXT,
  "address" TEXT,
  "city" TEXT,
  "postalCode" TEXT,
  "country" VARCHAR(2),
  "bankAccountNumber" TEXT,
  "bankIban" TEXT,
  "isKycVerified" BOOLEAN NOT NULL DEFAULT false,
  "kycLevel" INTEGER NOT NULL DEFAULT 0,
  "withdrawalLimit" DECIMAL(18, 8) NOT NULL DEFAULT 1000.0,
  "transactionLimit" DECIMAL(18, 8) NOT NULL DEFAULT 10000.0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX "user_profiles_userId_idx" ON "user_profiles" ("userId");

-- Migrate data from users table to user_profiles with encryption
-- Fetch encryption key from environment variable
DO $$
DECLARE
    encryption_key TEXT := current_setting('app.encryption_key', true);
    user_record RECORD;
    profile_id TEXT;
BEGIN
    -- Set a fallback key if environment variable is not set (for development only)
    IF encryption_key IS NULL THEN
        encryption_key := 'MELLIGOLD_ENCRYPTION_KEY_DEV_ONLY';
        RAISE WARNING 'Using development encryption key. Set app.encryption_key for production!';
    END IF;
    
    FOR user_record IN SELECT * FROM users LOOP
        -- Generate a UUID for the profile
        profile_id := gen_random_uuid()::TEXT;
        
        -- Insert encrypted data into user_profiles
        INSERT INTO "user_profiles" (
            "id", 
            "userId", 
            "fullName", 
            "phoneNumber", 
            "country",
            "isKycVerified", 
            "kycLevel", 
            "withdrawalLimit", 
            "transactionLimit",
            "createdAt", 
            "updatedAt"
        ) VALUES (
            profile_id,
            user_record.id,
            CASE WHEN user_record.full_name IS NOT NULL THEN 
                encrypt_pii(user_record.full_name, encryption_key) ELSE NULL END,
            CASE WHEN user_record.phone_number IS NOT NULL THEN 
                encrypt_pii(user_record.phone_number, encryption_key) ELSE NULL END,
            user_record.country,
            user_record.has_completed_kyc,
            user_record.kyc_level,
            user_record.withdrawal_limit,
            user_record.transaction_limit,
            user_record.created_at,
            user_record.updated_at
        );
    END LOOP;
END $$;

-- Update users table - remove columns that have been moved to user_profiles
ALTER TABLE users 
  DROP COLUMN IF EXISTS full_name,
  DROP COLUMN IF EXISTS phone_number,
  DROP COLUMN IF EXISTS country,
  DROP COLUMN IF EXISTS has_completed_kyc,
  DROP COLUMN IF EXISTS kyc_level,
  DROP COLUMN IF EXISTS withdrawal_limit,
  DROP COLUMN IF EXISTS transaction_limit;

-- Add comments for documentation
COMMENT ON TABLE "user_profiles" IS 'Stores encrypted personally identifiable information (PII) separated from main user data';
COMMENT ON COLUMN "user_profiles"."fullName" IS 'Encrypted full name using pgp_sym_encrypt';
COMMENT ON COLUMN "user_profiles"."phoneNumber" IS 'Encrypted phone number using pgp_sym_encrypt';
COMMENT ON COLUMN "user_profiles"."nationalId" IS 'Encrypted national ID number using pgp_sym_encrypt';
COMMENT ON COLUMN "user_profiles"."dateOfBirth" IS 'Encrypted date of birth using pgp_sym_encrypt (stored as ISO date string)';
COMMENT ON COLUMN "user_profiles"."address" IS 'Encrypted address using pgp_sym_encrypt';
COMMENT ON COLUMN "user_profiles"."city" IS 'Encrypted city using pgp_sym_encrypt';
COMMENT ON COLUMN "user_profiles"."postalCode" IS 'Encrypted postal code using pgp_sym_encrypt';
COMMENT ON COLUMN "user_profiles"."bankAccountNumber" IS 'Encrypted bank account number using pgp_sym_encrypt';
COMMENT ON COLUMN "user_profiles"."bankIban" IS 'Encrypted IBAN using pgp_sym_encrypt'; 