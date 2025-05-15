-- Add table partitioning for transactions and ledger_entries tables
-- This improves query performance for time-based queries by only scanning relevant partitions

-- First, we need to create new partitioned tables and migrate data from the old tables

-- 1. Create partitioned transactions table
CREATE TABLE "transactions_partitioned" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "transactionType" TEXT NOT NULL,
    "amount" DECIMAL(18,8) NOT NULL,
    "currency" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "description" TEXT,
    "referenceId" TEXT,
    "paymentMethodId" TEXT,
    "recipientId" TEXT,
    "orderId" TEXT,
    "signature" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    
    CONSTRAINT "transactions_partitioned_pkey" PRIMARY KEY ("id", "createdAt"),
    CONSTRAINT "transactions_partitioned_referenceId_key" UNIQUE ("referenceId"),
    CONSTRAINT "transactions_partitioned_amount_check" CHECK ("amount" > 0),
    CONSTRAINT "transactions_partitioned_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "transactions_partitioned_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "payment_methods"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "transactions_partitioned_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "transactions_partitioned_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE
) PARTITION BY RANGE ("createdAt");

-- Create monthly partitions for the next 24 months (2 years)
DO $$
DECLARE
    start_date DATE := DATE_TRUNC('month', CURRENT_DATE);
    month_name TEXT;
    partition_name TEXT;
    partition_sql TEXT;
BEGIN
    FOR i IN 0..23 LOOP
        month_name := TO_CHAR(start_date + (i || ' month')::INTERVAL, 'YYYY_MM');
        partition_name := 'transactions_' || month_name;
        partition_sql := FORMAT('CREATE TABLE IF NOT EXISTS "%s" PARTITION OF "transactions_partitioned" 
                                FOR VALUES FROM (%L) TO (%L)',
                               partition_name,
                               start_date + (i || ' month')::INTERVAL,
                               start_date + ((i+1) || ' month')::INTERVAL);
        EXECUTE partition_sql;
    END LOOP;
END $$;

-- Create default partition for historical data
CREATE TABLE "transactions_default" PARTITION OF "transactions_partitioned"
    DEFAULT;

-- 2. Create partitioned ledger_entries table
CREATE TABLE "ledger_entries_partitioned" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "accountType" TEXT NOT NULL,
    "amount" DECIMAL(18,8) NOT NULL,
    "currency" TEXT NOT NULL,
    "description" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "ledger_entries_partitioned_pkey" PRIMARY KEY ("id", "createdAt"),
    CONSTRAINT "ledger_entries_partitioned_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transactions_partitioned"("id") ON DELETE CASCADE ON UPDATE CASCADE
) PARTITION BY RANGE ("createdAt");

-- Create monthly partitions for the next 24 months (2 years)
DO $$
DECLARE
    start_date DATE := DATE_TRUNC('month', CURRENT_DATE);
    month_name TEXT;
    partition_name TEXT;
    partition_sql TEXT;
BEGIN
    FOR i IN 0..23 LOOP
        month_name := TO_CHAR(start_date + (i || ' month')::INTERVAL, 'YYYY_MM');
        partition_name := 'ledger_entries_' || month_name;
        partition_sql := FORMAT('CREATE TABLE IF NOT EXISTS "%s" PARTITION OF "ledger_entries_partitioned" 
                                FOR VALUES FROM (%L) TO (%L)',
                               partition_name,
                               start_date + (i || ' month')::INTERVAL,
                               start_date + ((i+1) || ' month')::INTERVAL);
        EXECUTE partition_sql;
    END LOOP;
END $$;

-- Create default partition for historical data
CREATE TABLE "ledger_entries_default" PARTITION OF "ledger_entries_partitioned"
    DEFAULT;

-- 3. Create indexes on partitioned tables
-- For transactions
CREATE INDEX "transactions_partitioned_userId_idx" ON "transactions_partitioned" ("userId");
CREATE INDEX "transactions_partitioned_status_idx" ON "transactions_partitioned" ("status");
CREATE INDEX "transactions_partitioned_transactionType_idx" ON "transactions_partitioned" ("transactionType");
CREATE INDEX "transactions_partitioned_createdAt_idx" ON "transactions_partitioned" ("createdAt");
CREATE INDEX "transactions_partitioned_userId_status_createdAt_idx" ON "transactions_partitioned" ("userId", "status", "createdAt");

-- For ledger_entries
CREATE INDEX "ledger_entries_partitioned_transactionId_idx" ON "ledger_entries_partitioned" ("transactionId");
CREATE INDEX "ledger_entries_partitioned_accountId_idx" ON "ledger_entries_partitioned" ("accountId");
CREATE INDEX "ledger_entries_partitioned_accountType_idx" ON "ledger_entries_partitioned" ("accountType");
CREATE INDEX "ledger_entries_partitioned_createdAt_idx" ON "ledger_entries_partitioned" ("createdAt");

-- 4. Add comments for documentation
COMMENT ON TABLE "transactions_partitioned" IS 'Partitioned table for financial transactions, split monthly by creation date';
COMMENT ON TABLE "ledger_entries_partitioned" IS 'Partitioned table for ledger entries, split monthly by creation date';

-- 5. Migration strategy documentation
/*
MIGRATION NOTES:

To migrate data from existing tables to partitioned tables:

1. Run this script to create the partitioned tables
2. Migrate data with:
   INSERT INTO transactions_partitioned SELECT * FROM transactions;
   INSERT INTO ledger_entries_partitioned SELECT * FROM ledger_entries;

3. Verify data integrity with:
   SELECT COUNT(*) FROM transactions;
   SELECT COUNT(*) FROM transactions_partitioned;
   SELECT COUNT(*) FROM ledger_entries;
   SELECT COUNT(*) FROM ledger_entries_partitioned;

4. If counts match, rename tables:
   ALTER TABLE transactions RENAME TO transactions_old;
   ALTER TABLE transactions_partitioned RENAME TO transactions;
   ALTER TABLE ledger_entries RENAME TO ledger_entries_old;
   ALTER TABLE ledger_entries_partitioned RENAME TO ledger_entries;

5. Update any triggers and views to reference the new tables
6. Test thoroughly before dropping the old tables
*/

-- 6. Test query to verify partitioning works correctly
/*
EXPLAIN ANALYZE
SELECT * FROM transactions_partitioned
WHERE "createdAt" >= (CURRENT_DATE - INTERVAL '30 days')
  AND "createdAt" < CURRENT_DATE
ORDER BY "createdAt" DESC;

The query plan should show that only the relevant partitions are scanned.
*/ 