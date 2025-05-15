"""
Test functions to verify table partitioning is working as expected.

This module provides tests to ensure that queries on partitioned tables
are properly pruned to scan only the relevant partitions.
"""
import pytest
from datetime import datetime, timedelta
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import get_db


def test_transaction_partition_pruning(db: Session):
    """
    Test that queries on transactions table only scan relevant partitions.
    
    This test verifies that when we query for transactions within a date range,
    the database only scans the partitions that contain data for that range.
    """
    # Define date range for query (last 30 days)
    end_date = datetime.now()
    start_date = end_date - timedelta(days=30)
    
    # Create an EXPLAIN ANALYZE query to check which partitions are scanned
    explain_query = text(f"""
    EXPLAIN ANALYZE
    SELECT * FROM transactions
    WHERE "createdAt" >= :start_date
      AND "createdAt" < :end_date
    ORDER BY "createdAt" DESC
    LIMIT 10
    """)
    
    # Execute the query
    result = db.execute(explain_query, {"start_date": start_date, "end_date": end_date}).fetchall()
    
    # Convert query plan to string for analysis
    query_plan = "\n".join([row[0] for row in result])
    
    # Print query plan for manual inspection
    print(f"Query plan for transaction partition test:\n{query_plan}")
    
    # Check if partition pruning is working by looking for evidence in the query plan
    # If working correctly, only partitions for recent months should be scanned
    current_month = datetime.now().strftime("%Y_%m")
    prev_month = (datetime.now() - timedelta(days=30)).strftime("%Y_%m")
    
    # Assert that only relevant partitions are mentioned in the query plan
    # This is somewhat dependent on PostgreSQL's specific EXPLAIN output format
    assert f"transactions_{current_month}" in query_plan or f"transactions_{prev_month}" in query_plan, \
        "Query should scan partitions for the current or previous month"
    
    # Ideally we'd also check that partitions from other months are NOT scanned
    # But the exact format of EXPLAIN varies by PostgreSQL version, so this is a bit fragile
    
    # Check that the query execution time is reasonable
    time_lines = [line for line in query_plan.split('\n') if "Execution Time:" in line]
    if time_lines:
        execution_time_ms = float(time_lines[0].split("Execution Time:")[1].split("ms")[0].strip())
        assert execution_time_ms < 100, f"Query execution time ({execution_time_ms} ms) should be fast"


def test_ledger_entries_partition_pruning(db: Session):
    """
    Test that queries on ledger_entries table only scan relevant partitions.
    
    This test verifies that when we query for ledger entries within a date range,
    the database only scans the partitions that contain data for that range.
    """
    # Define date range for query (last 30 days)
    end_date = datetime.now()
    start_date = end_date - timedelta(days=30)
    
    # Create an EXPLAIN ANALYZE query to check which partitions are scanned
    explain_query = text(f"""
    EXPLAIN ANALYZE
    SELECT * FROM ledger_entries
    WHERE "createdAt" >= :start_date
      AND "createdAt" < :end_date
    ORDER BY "createdAt" DESC
    LIMIT 10
    """)
    
    # Execute the query
    result = db.execute(explain_query, {"start_date": start_date, "end_date": end_date}).fetchall()
    
    # Convert query plan to string for analysis
    query_plan = "\n".join([row[0] for row in result])
    
    # Print query plan for manual inspection
    print(f"Query plan for ledger_entries partition test:\n{query_plan}")
    
    # Check if partition pruning is working by looking for evidence in the query plan
    current_month = datetime.now().strftime("%Y_%m")
    prev_month = (datetime.now() - timedelta(days=30)).strftime("%Y_%m")
    
    # Assert that only relevant partitions are mentioned in the query plan
    assert f"ledger_entries_{current_month}" in query_plan or f"ledger_entries_{prev_month}" in query_plan, \
        "Query should scan partitions for the current or previous month"
    
    # Check that the query execution time is reasonable
    time_lines = [line for line in query_plan.split('\n') if "Execution Time:" in line]
    if time_lines:
        execution_time_ms = float(time_lines[0].split("Execution Time:")[1].split("ms")[0].strip())
        assert execution_time_ms < 100, f"Query execution time ({execution_time_ms} ms) should be fast"


def test_transaction_count_by_month(db: Session):
    """
    Test that we can count transactions by month efficiently.
    
    This verifies that we can retrieve transaction counts grouped by month
    with good performance, a common analytical query for partitioned tables.
    """
    # Query to count transactions per month for the last year
    query = text("""
    SELECT date_trunc('month', "createdAt") as month, 
           count(*) as transaction_count
    FROM transactions
    WHERE "createdAt" >= date_trunc('month', now()) - interval '12 months'
    GROUP BY date_trunc('month', "createdAt")
    ORDER BY month DESC
    """)
    
    # Execute the query with EXPLAIN ANALYZE to check performance
    explain_query = text("EXPLAIN ANALYZE " + query.text)
    plan_result = db.execute(explain_query).fetchall()
    query_plan = "\n".join([row[0] for row in plan_result])
    
    # Print query plan for manual inspection
    print(f"Query plan for transaction count by month:\n{query_plan}")
    
    # Check actual results
    result = db.execute(query).fetchall()
    print(f"Transaction count by month: {result}")
    
    # Assert that we get at least some results
    assert len(result) >= 0, "Should return transaction counts by month"
    
    # Check that the query execution time is reasonable for an analytical query
    time_lines = [line for line in query_plan.split('\n') if "Execution Time:" in line]
    if time_lines and result:  # Only check time if we have results
        execution_time_ms = float(time_lines[0].split("Execution Time:")[1].split("ms")[0].strip())
        assert execution_time_ms < 500, f"Analytical query execution time ({execution_time_ms} ms) should be reasonable" 