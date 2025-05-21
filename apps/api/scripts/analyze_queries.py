#!/usr/bin/env python
"""
Script to analyze query performance for heavy database operations.

This script runs EXPLAIN ANALYZE on common database queries to verify
the effectiveness of the composite indexes and provide performance metrics.
"""
import os
import json
import logging
import asyncio
from datetime import datetime
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Get database URL from environment
DB_URL = os.environ.get("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/melligold")


# Test queries
TRANSACTION_HISTORY_QUERY = """
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) 
SELECT * FROM transactions 
WHERE user_id = :user_id 
ORDER BY created_at DESC 
LIMIT 20
"""

TRANSACTION_HISTORY_WITH_FILTERS_QUERY = """
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) 
SELECT * FROM transactions 
WHERE user_id = :user_id 
  AND transaction_type = :transaction_type 
  AND currency = :currency
ORDER BY created_at DESC 
LIMIT 20
"""

TRANSACTION_HISTORY_WITH_STATUS_QUERY = """
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) 
SELECT * FROM transactions 
WHERE user_id = :user_id 
  AND status = :status
ORDER BY created_at DESC 
LIMIT 20
"""

ORDER_HISTORY_QUERY = """
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) 
SELECT * FROM orders 
WHERE user_id = :user_id 
ORDER BY created_at DESC 
LIMIT 20
"""


async def analyze_query(session: AsyncSession, query: str, params: dict) -> dict:
    """
    Run EXPLAIN ANALYZE on a query and return the results.
    
    Args:
        session: Database session
        query: SQL query with EXPLAIN ANALYZE
        params: Query parameters
        
    Returns:
        Query execution plan and statistics
    """
    result = await session.execute(text(query), params)
    plan = result.fetchone()[0]
    return plan


async def print_query_analysis(plan: dict) -> None:
    """
    Print readable analysis of the query execution plan.
    
    Args:
        plan: Query execution plan from EXPLAIN ANALYZE
    """
    # Extract key metrics
    plan_node = plan[0]["Plan"]
    execution_time = plan[0]["Execution Time"]
    
    logger.info(f"Execution Time: {execution_time:.2f} ms")
    
    # Check if the query used indexes
    index_usage = find_index_usage(plan_node)
    if index_usage:
        logger.info("Index Usage:")
        for index in index_usage:
            logger.info(f"  - {index}")
    else:
        logger.warning("No indexes were used in this query!")
    
    # Print planning time
    planning_time = plan[0].get("Planning Time", 0)
    logger.info(f"Planning Time: {planning_time:.2f} ms")
    
    # Other important metrics
    logger.info(f"Total Cost: {plan_node.get('Total Cost', 0)}")
    
    # Warnings about potential issues
    if "Seq Scan" in json.dumps(plan_node):
        logger.warning("Sequential scan detected - consider adding indexes")
    
    if execution_time > 50:
        logger.warning(f"Slow query detected ({execution_time:.2f} ms) - needs optimization")
    else:
        logger.info("Query performance is good")


def find_index_usage(plan_node: dict) -> list:
    """
    Recursively find index usage in the query execution plan.
    
    Args:
        plan_node: Plan node from EXPLAIN ANALYZE
        
    Returns:
        List of indexes used
    """
    indexes = []
    
    # Check node type
    node_type = plan_node.get("Node Type")
    if "Index" in node_type:
        index_name = plan_node.get("Index Name")
        if index_name:
            indexes.append(f"{node_type} on {index_name}")
    
    # Check child nodes
    for key in ["Plans", "Plan"]:
        if key in plan_node:
            children = plan_node[key]
            if isinstance(children, list):
                for child in children:
                    indexes.extend(find_index_usage(child))
            elif isinstance(children, dict):
                indexes.extend(find_index_usage(children))
    
    return indexes


async def main() -> None:
    """Main function to run query analysis."""
    # Create engine and session
    engine = create_async_engine(DB_URL)
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    
    async with async_session() as session:
        logger.info("Analyzing transaction history query...")
        plan = await analyze_query(
            session, 
            TRANSACTION_HISTORY_QUERY, 
            {"user_id": 1}
        )
        await print_query_analysis(plan)
        
        logger.info("\nAnalyzing transaction history with filters query...")
        plan = await analyze_query(
            session, 
            TRANSACTION_HISTORY_WITH_FILTERS_QUERY, 
            {
                "user_id": 1, 
                "transaction_type": "deposit", 
                "currency": "IRT"
            }
        )
        await print_query_analysis(plan)
        
        logger.info("\nAnalyzing transaction history with status query...")
        plan = await analyze_query(
            session, 
            TRANSACTION_HISTORY_WITH_STATUS_QUERY, 
            {
                "user_id": 1, 
                "status": "completed"
            }
        )
        await print_query_analysis(plan)
        
        logger.info("\nAnalyzing order history query...")
        plan = await analyze_query(
            session, 
            ORDER_HISTORY_QUERY, 
            {"user_id": 1}
        )
        await print_query_analysis(plan)


if __name__ == "__main__":
    asyncio.run(main()) 