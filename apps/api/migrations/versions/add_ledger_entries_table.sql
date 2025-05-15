-- Create ledger_entries table for double-entry accounting
CREATE TABLE IF NOT EXISTS "ledger_entries" (
  "id" TEXT PRIMARY KEY,
  "transactionId" TEXT NOT NULL,
  "accountId" TEXT NOT NULL,
  "accountType" TEXT NOT NULL,
  "amount" DECIMAL(18, 8) NOT NULL,
  "currency" TEXT NOT NULL,
  "description" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("transactionId") REFERENCES "transactions" ("id") ON DELETE CASCADE
);

-- Create indexes for ledger_entries
CREATE INDEX "ledger_entries_transactionId_idx" ON "ledger_entries" ("transactionId");
CREATE INDEX "ledger_entries_accountId_idx" ON "ledger_entries" ("accountId");
CREATE INDEX "ledger_entries_accountType_idx" ON "ledger_entries" ("accountType");
CREATE INDEX "ledger_entries_createdAt_idx" ON "ledger_entries" ("createdAt");

-- Create function to check if ledger entries for a transaction are balanced (sum equals 0)
CREATE OR REPLACE FUNCTION check_balanced_transaction()
RETURNS TRIGGER AS $$
DECLARE
  balance DECIMAL(18, 8);
BEGIN
  -- Calculate the sum of amounts for the transaction
  SELECT COALESCE(SUM(amount), 0) 
  INTO balance 
  FROM "ledger_entries" 
  WHERE "transactionId" = NEW."transactionId";
  
  -- If sum is not 0 (within a small epsilon for floating-point precision), abort transaction
  IF ABS(balance) > 0.00000001 THEN
    RAISE EXCEPTION 'Transaction % is not balanced. Sum of ledger entries: %', NEW."transactionId", balance;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to check balance after a ledger entry is inserted
CREATE TRIGGER ensure_balanced_transaction
AFTER INSERT ON "ledger_entries"
FOR EACH ROW
EXECUTE FUNCTION check_balanced_transaction();

-- Add a comment explaining the purpose of the ledger_entries table
COMMENT ON TABLE "ledger_entries" IS 'Stores double-entry accounting records for all financial transactions. Each transaction must have balanced entries (sum = 0).'; 