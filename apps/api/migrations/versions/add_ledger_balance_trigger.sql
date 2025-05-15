-- Create or replace function to check if ledger entries for a transaction are balanced (sum equals 0)
CREATE OR REPLACE FUNCTION check_balanced_transaction()
RETURNS TRIGGER AS $$
DECLARE
  balance DECIMAL(18, 8);
  tx_entries INTEGER;
BEGIN
  -- Calculate the sum of amounts for the transaction
  SELECT COALESCE(SUM(amount), 0), COUNT(*) 
  INTO balance, tx_entries
  FROM "ledger_entries" 
  WHERE "transactionId" = NEW."transactionId";
  
  -- Only check balance if we have at least two entries
  -- This allows inserting entries one by one and then validating once all are inserted
  IF tx_entries >= 2 THEN
    -- If sum is not 0 (within a small epsilon for floating-point precision), abort transaction
    IF ABS(balance) > 0.00000001 THEN
      RAISE EXCEPTION 'Transaction % is not balanced. Sum of ledger entries: %', NEW."transactionId", balance;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop the trigger if it exists to update it
DROP TRIGGER IF EXISTS ensure_balanced_transaction ON "ledger_entries";

-- Create trigger to check balance after a ledger entry is inserted
CREATE TRIGGER ensure_balanced_transaction
AFTER INSERT ON "ledger_entries"
FOR EACH ROW
EXECUTE FUNCTION check_balanced_transaction();

-- Create function and trigger to prevent updates or deletes that would unbalance a transaction
CREATE OR REPLACE FUNCTION prevent_unbalanced_changes()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Direct modification or deletion of ledger entries is not allowed. Entries must be reversed with compensating entries.';
END;
$$ LANGUAGE plpgsql;

-- Create trigger to prevent updates to ledger entries
CREATE TRIGGER prevent_ledger_updates
BEFORE UPDATE ON "ledger_entries"
FOR EACH ROW
EXECUTE FUNCTION prevent_unbalanced_changes();

-- Create trigger to prevent deletions of ledger entries
CREATE TRIGGER prevent_ledger_deletions
BEFORE DELETE ON "ledger_entries"
FOR EACH ROW
EXECUTE FUNCTION prevent_unbalanced_changes();

-- Add check constraint to prevent zero-amount entries
ALTER TABLE "ledger_entries" ADD CONSTRAINT non_zero_amount CHECK (amount <> 0);

-- Add column for transaction completion flag
-- This allows validation to be done once all entries are inserted
ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "ledger_balanced" BOOLEAN DEFAULT NULL;

-- Create function to validate a complete transaction has balanced ledger entries
CREATE OR REPLACE FUNCTION validate_transaction_balance(tx_id TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  balance DECIMAL(18, 8);
  tx_exists BOOLEAN;
BEGIN
  -- Check if transaction exists
  SELECT EXISTS(SELECT 1 FROM "transactions" WHERE "id" = tx_id) INTO tx_exists;
  
  IF NOT tx_exists THEN
    RAISE EXCEPTION 'Transaction % does not exist', tx_id;
  END IF;
  
  -- Calculate the sum of amounts for the transaction
  SELECT COALESCE(SUM(amount), 0) 
  INTO balance 
  FROM "ledger_entries" 
  WHERE "transactionId" = tx_id;
  
  -- If sum is not 0 (within a small epsilon for floating-point precision), return false
  IF ABS(balance) > 0.00000001 THEN
    RETURN FALSE;
  END IF;
  
  -- Update transaction to mark it as balanced
  UPDATE "transactions" SET "ledger_balanced" = TRUE WHERE "id" = tx_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql;

-- Add documentation comments
COMMENT ON FUNCTION check_balanced_transaction() IS 'Validates that all ledger entries for a transaction sum to zero (i.e., are balanced)';
COMMENT ON FUNCTION prevent_unbalanced_changes() IS 'Prevents direct modification of ledger entries, which would break the audit trail';
COMMENT ON FUNCTION validate_transaction_balance(TEXT) IS 'Manually validates that a transaction has balanced ledger entries and updates its status';
COMMENT ON COLUMN "transactions"."ledger_balanced" IS 'Flag indicating whether the transaction has been validated to have balanced ledger entries'; 