-- Add composite indexes for improved query performance

-- Create composite index on transactions table for (userId, status, createdAt)
-- This will optimize queries that filter by user and status, and sort by creation date
-- Common queries like "Get all pending transactions for user X ordered by date"
CREATE INDEX IF NOT EXISTS "transactions_userId_status_createdAt_idx" 
ON "transactions" ("userId", "status", "createdAt");

-- Create composite index on orders table for (userId, status)
-- This will optimize queries that filter by user and status
-- Common queries like "Get all completed orders for user X"
CREATE INDEX IF NOT EXISTS "orders_userId_status_idx" 
ON "orders" ("userId", "status");

-- Add EXPLAIN ANALYZE comments to verify index usage
COMMENT ON INDEX "transactions_userId_status_createdAt_idx" IS 
'Composite index to optimize user transaction queries filtering by status and sorted by date';

COMMENT ON INDEX "orders_userId_status_idx" IS 
'Composite index to optimize user order queries filtering by status'; 