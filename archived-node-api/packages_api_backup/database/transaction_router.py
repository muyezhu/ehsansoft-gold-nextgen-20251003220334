"""
Transaction Router Middleware

This module provides middleware for routing transaction queries to the appropriate
database shard based on date range.
"""
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Union, Any, Callable

from fastapi import Request, Response, Depends
from sqlalchemy.orm import Session
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp

from database.transaction_sharding import TransactionShardManager
from database.db import get_db


class TransactionRouter:
    """
    Transaction routing service for directing queries to appropriate shards.
    
    This class is used to abstract the sharding details away from the application code,
    providing a unified interface for querying transaction data across shards.
    """
    
    def __init__(self, shard_manager: TransactionShardManager):
        """
        Initialize the transaction router.
        
        Args:
            shard_manager: The transaction shard manager to use
        """
        self.shard_manager = shard_manager
    
    async def get_transactions(
        self,
        session: Session,
        user_id: Optional[int] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        transaction_type: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 100,
        offset: int = 0,
        order_by: str = "transaction_date DESC"
    ) -> List[Dict[str, Any]]:
        """
        Get transactions across shards with filtering options.
        
        Args:
            session: SQLAlchemy session
            user_id: Filter by user ID (optional)
            start_date: Filter by start date (optional)
            end_date: Filter by end date (optional)
            transaction_type: Filter by transaction type (optional)
            status: Filter by transaction status (optional)
            limit: Maximum number of results (default: 100)
            offset: Offset for pagination (default: 0)
            order_by: Order by clause (default: "transaction_date DESC")
            
        Returns:
            List of transaction dictionaries
        """
        # Determine which shards to query based on date range
        shards = []
        
        if start_date and end_date:
            shards = self.shard_manager.get_shards_for_date_range(start_date, end_date)
        elif start_date:
            # If only start date is provided, query from start date to now
            shards = self.shard_manager.get_shards_for_date_range(
                start_date, 
                datetime.utcnow() + timedelta(days=1)
            )
        elif end_date:
            # If only end date is provided, use a reasonable start date
            default_start = datetime.utcnow() - timedelta(days=365 * 5)  # 5 years ago
            shards = self.shard_manager.get_shards_for_date_range(default_start, end_date)
        else:
            # Without date filters, use all shards but order them appropriately
            shards = self.shard_manager.get_all_shards()
            if "DESC" in order_by.upper():
                shards.reverse()  # Newest shards first for DESC order
        
        if not shards:
            return []
        
        # Build query conditions
        conditions = []
        params: Dict[str, Any] = {}
        
        if user_id is not None:
            conditions.append("user_id = :user_id")
            params["user_id"] = user_id
        
        if start_date is not None:
            conditions.append("transaction_date >= :start_date")
            params["start_date"] = start_date
        
        if end_date is not None:
            conditions.append("transaction_date < :end_date")
            params["end_date"] = end_date
        
        if transaction_type is not None:
            conditions.append("transaction_type = :transaction_type")
            params["transaction_type"] = transaction_type
        
        if status is not None:
            conditions.append("status = :status")
            params["status"] = status
        
        where_clause = " AND ".join(conditions) if conditions else "1=1"
        
        # Execute query across shards (implementation from shard_manager)
        from sqlalchemy import text
        
        results = []
        remaining_limit = limit
        
        # Connect to database
        with session.connection() as connection:
            # Query each shard in order
            for shard in shards:
                # Adjust limit for each query to avoid over-fetching
                query = text(f"""
                    SELECT * FROM {shard.name}
                    WHERE {where_clause}
                    ORDER BY {order_by}
                    LIMIT :limit OFFSET :offset
                """)
                
                query_params = {**params, "limit": remaining_limit, "offset": offset}
                result = connection.execute(query, query_params)
                
                shard_results = [dict(row._mapping) for row in result]
                results.extend(shard_results)
                
                # Update remaining limit and offset for next shard
                fetched = len(shard_results)
                if fetched > 0:
                    if offset > 0:
                        # We've satisfied the offset in this shard, so reset it for next shard
                        offset = max(0, offset - fetched)
                    
                    remaining_limit -= fetched
                    
                    # If we've reached the limit, stop querying
                    if remaining_limit <= 0:
                        break
        
        return results[:limit]  # Ensure we don't return more than requested
    
    async def get_transaction_by_id(
        self, 
        session: Session, 
        transaction_id: int
    ) -> Optional[Dict[str, Any]]:
        """
        Get a single transaction by ID, searching across all shards.
        
        Args:
            session: SQLAlchemy session
            transaction_id: Transaction ID to look for
            
        Returns:
            Transaction dictionary or None if not found
        """
        from sqlalchemy import text
        
        # Get all shards
        shards = self.shard_manager.get_all_shards()
        
        # Search each shard for the transaction
        with session.connection() as connection:
            for shard in shards:
                query = text(f"""
                    SELECT * FROM {shard.name}
                    WHERE id = :transaction_id
                    LIMIT 1
                """)
                
                result = connection.execute(query, {"transaction_id": transaction_id})
                row = result.fetchone()
                
                if row:
                    return dict(row._mapping)
        
        return None
    
    async def get_transaction_count(
        self,
        session: Session,
        user_id: Optional[int] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        transaction_type: Optional[str] = None,
        status: Optional[str] = None
    ) -> int:
        """
        Get the total count of transactions across shards with filtering options.
        
        Args:
            session: SQLAlchemy session
            user_id: Filter by user ID (optional)
            start_date: Filter by start date (optional)
            end_date: Filter by end date (optional)
            transaction_type: Filter by transaction type (optional)
            status: Filter by transaction status (optional)
            
        Returns:
            Total count of matching transactions
        """
        # Determine which shards to query
        shards = []
        
        if start_date and end_date:
            shards = self.shard_manager.get_shards_for_date_range(start_date, end_date)
        elif start_date:
            shards = self.shard_manager.get_shards_for_date_range(
                start_date, 
                datetime.utcnow() + timedelta(days=1)
            )
        elif end_date:
            default_start = datetime.utcnow() - timedelta(days=365 * 5)
            shards = self.shard_manager.get_shards_for_date_range(default_start, end_date)
        else:
            shards = self.shard_manager.get_all_shards()
        
        if not shards:
            return 0
        
        # Build query conditions
        conditions = []
        params: Dict[str, Any] = {}
        
        if user_id is not None:
            conditions.append("user_id = :user_id")
            params["user_id"] = user_id
        
        if start_date is not None:
            conditions.append("transaction_date >= :start_date")
            params["start_date"] = start_date
        
        if end_date is not None:
            conditions.append("transaction_date < :end_date")
            params["end_date"] = end_date
        
        if transaction_type is not None:
            conditions.append("transaction_type = :transaction_type")
            params["transaction_type"] = transaction_type
        
        if status is not None:
            conditions.append("status = :status")
            params["status"] = status
        
        where_clause = " AND ".join(conditions) if conditions else "1=1"
        
        # Query count across shards
        total_count = 0
        from sqlalchemy import text
        
        with session.connection() as connection:
            for shard in shards:
                query = text(f"""
                    SELECT COUNT(*) FROM {shard.name}
                    WHERE {where_clause}
                """)
                
                result = connection.execute(query, params)
                count = result.scalar()
                
                if count:
                    total_count += count
        
        return total_count
    
    async def create_transaction(
        self,
        session: Session,
        transaction_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Create a new transaction in the appropriate shard.
        
        Args:
            session: SQLAlchemy session
            transaction_data: Transaction data dictionary
            
        Returns:
            Created transaction with ID
            
        Raises:
            ValueError: If transaction data is invalid
        """
        # Validate required fields
        required_fields = [
            "user_id", "amount", "transaction_type", 
            "transaction_date", "status"
        ]
        
        for field in required_fields:
            if field not in transaction_data:
                raise ValueError(f"Missing required field: {field}")
        
        # Ensure transaction_date is a datetime
        if not isinstance(transaction_data["transaction_date"], datetime):
            raise ValueError("transaction_date must be a datetime object")
        
        # Get the appropriate shard for insertion
        transaction_date = transaction_data["transaction_date"]
        
        # Use shard manager to insert transaction
        self.shard_manager.insert_transaction(session, transaction_data)
        
        # Return the transaction data with ID
        return transaction_data


class TransactionRouterMiddleware(BaseHTTPMiddleware):
    """
    Middleware for routing transaction queries to the appropriate shard.
    
    This middleware adds a transaction router to the request state, which can
    be used by route handlers to query transaction data across shards.
    """
    
    def __init__(
        self, 
        app: ASGIApp, 
        shard_manager: TransactionShardManager
    ):
        """
        Initialize the transaction router middleware.
        
        Args:
            app: The ASGI application
            shard_manager: The transaction shard manager to use
        """
        super().__init__(app)
        self.shard_manager = shard_manager
    
    async def dispatch(
        self, 
        request: Request, 
        call_next: Callable
    ) -> Response:
        """
        Process the request through the middleware.
        
        This adds a transaction router to the request state for use in route handlers.
        
        Args:
            request: The incoming request
            call_next: Function to call the next middleware/route handler
            
        Returns:
            The response from the next middleware/route handler
        """
        # Create transaction router and add to request state
        router = TransactionRouter(self.shard_manager)
        request.state.transaction_router = router
        
        # Process the request
        response = await call_next(request)
        
        return response


async def get_transaction_router(
    request: Request, 
    db: Session = Depends(get_db)
) -> TransactionRouter:
    """
    Dependency for getting the transaction router in route handlers.
    
    Args:
        request: The request object
        db: Database session
        
    Returns:
        The transaction router from request state
    """
    if hasattr(request.state, "transaction_router"):
        return request.state.transaction_router
    
    # If middleware is not installed, create a new router
    from database.transaction_sharding import TransactionShardManager
    from sqlalchemy import create_engine
    from core.config import get_settings
    
    settings = get_settings()
    engine = create_engine(settings.DATABASE_URL)
    shard_manager = TransactionShardManager(engine)
    
    return TransactionRouter(shard_manager) 