-- SQL queries to test the effectiveness of the newly created composite indexes

-- 1. Query to test the (userId, status, createdAt) index on transactions table
EXPLAIN ANALYZE
SELECT * FROM "transactions"
WHERE "userId" = 'user_id_sample'
  AND "status" = 'PENDING'
ORDER BY "createdAt" DESC
LIMIT 10;
-- This query should use the composite index for both filtering and sorting

-- 2. Query to test the (userId, status) index on orders table
EXPLAIN ANALYZE
SELECT * FROM "orders"
WHERE "userId" = 'user_id_sample'
  AND "status" = 'PENDING'
LIMIT 20;
-- This query should use the composite index for filtering

-- 3. Query to test performance at scale (1000 transactions per user)
-- Run this on a staging environment to verify p95 < 120ms per task requirements
EXPLAIN ANALYZE
SELECT COUNT(*) FROM "transactions"
WHERE "userId" = 'user_id_sample'
  AND "status" = 'PENDING';

-- 4. Query to test API endpoint pattern for retrieving user's orders by status
EXPLAIN ANALYZE
SELECT "id", "asset", "quantity", "price", "status", "createdAt"
FROM "orders"
WHERE "userId" = 'user_id_sample'
  AND "status" = 'COMPLETED'
ORDER BY "createdAt" DESC
LIMIT 50 OFFSET 0;

-- Notes for verifying index usage:
-- Look for "Index Scan" entries in the execution plan using the new indexes
-- Confirm that the execution time decreases with the new indexes
-- If you see "Sequential Scan" instead of "Index Scan", the index may not be used 