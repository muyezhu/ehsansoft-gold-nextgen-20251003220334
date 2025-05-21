"""
Transaction History Sharding Utility

This module provides database sharding functionality for transaction history tables,
implementing date-based partitioning to improve query performance and scalability.
"""
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple, Union
import logging
from dataclasses import dataclass

from sqlalchemy import text, Table, MetaData, Column, DateTime, Integer, String, ForeignKey, create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError, ProgrammingError
from sqlalchemy.schema import CreateTable
from sqlalchemy.sql import select, func
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

@dataclass
class ShardInfo:
    """Information about a transaction history shard."""
    name: str
    start_date: datetime
    end_date: datetime
    row_count: int = 0
    size_bytes: int = 0
    
    @property
    def date_range_str(self) -> str:
        """Get a formatted string representation of the date range."""
        start_str = self.start_date.strftime("%Y-%m-%d")
        end_str = self.end_date.strftime("%Y-%m-%d")
        return f"{start_str} to {end_str}"
    
    @property
    def is_active(self) -> bool:
        """Check if the current date falls within this shard's range."""
        now = datetime.utcnow()
        return self.start_date <= now <= self.end_date


class TransactionShardManager:
    """
    Manages database sharding for transaction history based on date ranges.
    
    This class handles:
    - Creating new shards based on date ranges
    - Routing queries to the appropriate shard
    - Managing shard metadata
    - Executing cross-shard queries
    """
    
    # Partition suffix format: transactions_YYYYMM
    SHARD_SUFFIX_FORMAT = "%Y%m"
    
    # Base table name
    BASE_TABLE_NAME = "transactions"
    
    # Default sharding interval (monthly)
    DEFAULT_INTERVAL_MONTHS = 1
    
    def __init__(
        self,
        engine: Engine,
        base_table_name: str = BASE_TABLE_NAME,
        interval_months: int = DEFAULT_INTERVAL_MONTHS,
        max_future_shards: int = 3,
        auto_create_shards: bool = True
    ):
        """
        Initialize the shard manager.
        
        Args:
            engine: SQLAlchemy engine for database connection
            base_table_name: Base name of the table to shard (default: transactions)
            interval_months: Number of months per shard (default: 1 month)
            max_future_shards: Maximum number of future shards to create (default: 3)
            auto_create_shards: Whether to automatically create shards (default: True)
        """
        self.engine = engine
        self.base_table_name = base_table_name
        self.interval_months = interval_months
        self.max_future_shards = max_future_shards
        self.auto_create_shards = auto_create_shards
        self.metadata = MetaData()
        
        # Initialize shard cache
        self._shard_cache: Dict[str, ShardInfo] = {}
        
        # Load existing shards
        self._load_existing_shards()
        
        # Create future shards if needed
        if auto_create_shards:
            self._ensure_future_shards()
    
    def _load_existing_shards(self) -> None:
        """Load existing shards from the database."""
        try:
            with self.engine.connect() as connection:
                # Query inheritance tables from PostgreSQL's information schema
                query = text("""
                    SELECT 
                        child.relname AS table_name, 
                        pg_catalog.pg_get_constraintdef(c.oid) AS constraint_def
                    FROM pg_catalog.pg_class parent
                    JOIN pg_catalog.pg_inherits i ON i.inhparent = parent.oid
                    JOIN pg_catalog.pg_class child ON i.inhrelid = child.oid
                    JOIN pg_catalog.pg_namespace n ON n.oid = child.relnamespace
                    JOIN pg_catalog.pg_constraint c ON c.conrelid = child.oid
                    WHERE parent.relname = :base_table
                    AND c.contype = 'c'  -- Check constraint
                    AND n.nspname = 'public'
                """)
                
                result = connection.execute(query, {"base_table": self.base_table_name})
                
                for row in result:
                    table_name = row.table_name
                    constraint_def = row.constraint_def
                    
                    # Parse date range from constraint definition
                    # Example: CHECK (transaction_date >= '2023-01-01'::date AND transaction_date < '2023-02-01'::date)
                    try:
                        constraint_parts = constraint_def.split("'")
                        start_date_str = constraint_parts[1]
                        end_date_str = constraint_parts[3]
                        
                        start_date = datetime.strptime(start_date_str, "%Y-%m-%d")
                        end_date = datetime.strptime(end_date_str, "%Y-%m-%d")
                        
                        # Get row count and size
                        stats_query = text(f"""
                            SELECT COUNT(*) as row_count,
                                   pg_total_relation_size('{table_name}') as size_bytes
                            FROM {table_name}
                        """)
                        stats_result = connection.execute(stats_query).fetchone()
                        
                        shard_info = ShardInfo(
                            name=table_name,
                            start_date=start_date,
                            end_date=end_date,
                            row_count=stats_result.row_count if stats_result else 0,
                            size_bytes=stats_result.size_bytes if stats_result else 0
                        )
                        
                        self._shard_cache[table_name] = shard_info
                        logger.info(f"Loaded existing shard: {table_name} ({shard_info.date_range_str})")
                    
                    except (IndexError, ValueError) as e:
                        logger.warning(f"Could not parse constraint for {table_name}: {e}")
                
                logger.info(f"Loaded {len(self._shard_cache)} existing shards")
        
        except SQLAlchemyError as e:
            logger.error(f"Error loading existing shards: {e}")
    
    def _ensure_future_shards(self) -> None:
        """Ensure that future shards are created."""
        today = datetime.utcnow().replace(day=1)  # First day of current month
        
        # Create current month shard if it doesn't exist
        current_shard_name = self._get_shard_name(today)
        if current_shard_name not in self._shard_cache:
            self._create_shard_for_month(today)
        
        # Create future shards
        for i in range(1, self.max_future_shards + 1):
            future_date = today + timedelta(days=32 * i)
            future_date = future_date.replace(day=1)  # First day of future month
            future_shard_name = self._get_shard_name(future_date)
            
            if future_shard_name not in self._shard_cache:
                self._create_shard_for_month(future_date)
    
    def _get_shard_name(self, date: datetime) -> str:
        """
        Get the shard name for a specific date.
        
        Args:
            date: The date to get the shard name for
            
        Returns:
            The shard table name
        """
        suffix = date.strftime(self.SHARD_SUFFIX_FORMAT)
        return f"{self.base_table_name}_{suffix}"
    
    def _create_shard_for_month(self, month_start: datetime) -> ShardInfo:
        """
        Create a new shard for a specific month.
        
        Args:
            month_start: First day of the month to create a shard for
            
        Returns:
            ShardInfo for the new shard
        """
        # Calculate shard date range
        start_date = month_start.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # Calculate end date (start of next month)
        if month_start.month == 12:
            end_date = datetime(month_start.year + 1, 1, 1)
        else:
            end_date = datetime(month_start.year, month_start.month + 1, 1)
        
        # Generate shard name
        shard_name = self._get_shard_name(start_date)
        
        try:
            with self.engine.connect() as connection:
                # Create inheritance table
                create_query = text(f"""
                    CREATE TABLE IF NOT EXISTS {shard_name} (
                        CHECK (transaction_date >= '{start_date.strftime("%Y-%m-%d")}'::date AND 
                               transaction_date < '{end_date.strftime("%Y-%m-%d")}'::date)
                    ) INHERITS ({self.base_table_name});
                """)
                
                connection.execute(create_query)
                
                # Create indexes for the shard
                index_queries = [
                    text(f"CREATE INDEX IF NOT EXISTS {shard_name}_user_id_idx ON {shard_name}(user_id);"),
                    text(f"CREATE INDEX IF NOT EXISTS {shard_name}_transaction_date_idx ON {shard_name}(transaction_date);"),
                    text(f"CREATE INDEX IF NOT EXISTS {shard_name}_transaction_type_idx ON {shard_name}(transaction_type);")
                ]
                
                for query in index_queries:
                    connection.execute(query)
                
                connection.commit()
                
                shard_info = ShardInfo(
                    name=shard_name,
                    start_date=start_date,
                    end_date=end_date,
                    row_count=0,
                    size_bytes=0
                )
                
                self._shard_cache[shard_name] = shard_info
                logger.info(f"Created new shard: {shard_name} ({shard_info.date_range_str})")
                
                return shard_info
        
        except SQLAlchemyError as e:
            logger.error(f"Error creating shard {shard_name}: {e}")
            raise
    
    def get_shard_for_date(self, date: datetime) -> Optional[ShardInfo]:
        """
        Get the shard for a specific date.
        
        Args:
            date: The date to get the shard for
            
        Returns:
            ShardInfo for the shard or None if not found
        """
        for shard_info in self._shard_cache.values():
            if shard_info.start_date <= date < shard_info.end_date:
                return shard_info
        
        return None
    
    def get_shards_for_date_range(self, start_date: datetime, end_date: datetime) -> List[ShardInfo]:
        """
        Get all shards that overlap with a date range.
        
        Args:
            start_date: Start of the date range
            end_date: End of the date range
            
        Returns:
            List of ShardInfo objects that overlap with the date range
        """
        overlapping_shards = []
        
        for shard_info in self._shard_cache.values():
            # Check if shard overlaps with the requested date range
            if (start_date < shard_info.end_date and end_date > shard_info.start_date):
                overlapping_shards.append(shard_info)
        
        # Sort by start date
        overlapping_shards.sort(key=lambda s: s.start_date)
        
        return overlapping_shards
    
    def get_all_shards(self) -> List[ShardInfo]:
        """
        Get all available shards.
        
        Returns:
            List of all ShardInfo objects
        """
        shards = list(self._shard_cache.values())
        shards.sort(key=lambda s: s.start_date)
        return shards
    
    def get_active_shard(self) -> Optional[ShardInfo]:
        """
        Get the currently active shard.
        
        Returns:
            The currently active ShardInfo or None if not found
        """
        now = datetime.utcnow()
        return self.get_shard_for_date(now)
    
    def get_insertion_table_for_date(self, date: datetime) -> str:
        """
        Get the table name where a transaction with the given date should be inserted.
        
        Args:
            date: The transaction date
            
        Returns:
            The table name for insertion
            
        Raises:
            ValueError: If no shard exists for the date and auto-creation is disabled
        """
        shard = self.get_shard_for_date(date)
        
        if shard is None and self.auto_create_shards:
            # Create new shard for this date
            month_start = date.replace(day=1)
            shard = self._create_shard_for_month(month_start)
        
        if shard is None:
            raise ValueError(f"No shard exists for date {date} and auto-creation is disabled")
        
        return shard.name
    
    def insert_transaction(
        self, 
        session: Session, 
        transaction_data: Dict, 
        transaction_date_field: str = "transaction_date"
    ) -> None:
        """
        Insert a transaction into the appropriate shard.
        
        Args:
            session: SQLAlchemy session
            transaction_data: Transaction data dictionary
            transaction_date_field: Field name for transaction date (default: "transaction_date")
            
        Raises:
            ValueError: If transaction date is missing or no shard exists for the date
        """
        if transaction_date_field not in transaction_data:
            raise ValueError(f"Transaction data missing required field: {transaction_date_field}")
        
        transaction_date = transaction_data[transaction_date_field]
        
        if not isinstance(transaction_date, datetime):
            raise ValueError(f"Transaction date must be a datetime object")
        
        # Get table for insertion
        table_name = self.get_insertion_table_for_date(transaction_date)
        
        # Insert into specific table
        insert_query = text(f"""
            INSERT INTO {table_name} ({', '.join(transaction_data.keys())})
            VALUES ({', '.join([':' + k for k in transaction_data.keys()])})
            RETURNING id
        """)
        
        result = session.execute(insert_query, transaction_data)
        transaction_id = result.fetchone()[0]
        
        logger.debug(f"Inserted transaction {transaction_id} into shard {table_name}")
    
    def query_transactions(
        self,
        session: Session,
        user_id: Optional[int] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 100,
        offset: int = 0,
        order_by: str = "transaction_date DESC"
    ) -> List[Dict]:
        """
        Query transactions across shards.
        
        Args:
            session: SQLAlchemy session
            user_id: Filter by user ID (optional)
            start_date: Filter by start date (optional)
            end_date: Filter by end date (optional)
            limit: Maximum number of results (default: 100)
            offset: Offset for pagination (default: 0)
            order_by: Order by clause (default: "transaction_date DESC")
            
        Returns:
            List of transaction dictionaries
        """
        # Determine which shards to query
        if start_date and end_date:
            shards = self.get_shards_for_date_range(start_date, end_date)
        elif start_date:
            shards = self.get_shards_for_date_range(start_date, datetime.utcnow() + timedelta(days=1))
        elif end_date:
            # Use a reasonable start date if not provided (e.g., 5 years ago)
            default_start = datetime.utcnow() - timedelta(days=365 * 5)
            shards = self.get_shards_for_date_range(default_start, end_date)
        else:
            # Without date filters, use all shards but order them by relevance
            # (newest shards first for DESC order, oldest first for ASC order)
            shards = self.get_all_shards()
            if "DESC" in order_by.upper():
                shards.reverse()
        
        if not shards:
            logger.warning("No shards found for query criteria")
            return []
        
        # Build query conditions
        conditions = []
        params = {}
        
        if user_id is not None:
            conditions.append("user_id = :user_id")
            params["user_id"] = user_id
        
        if start_date is not None:
            conditions.append("transaction_date >= :start_date")
            params["start_date"] = start_date
        
        if end_date is not None:
            conditions.append("transaction_date < :end_date")
            params["end_date"] = end_date
        
        where_clause = " AND ".join(conditions) if conditions else "1=1"
        
        # Execute queries on individual shards and combine results
        results = []
        
        with self.engine.connect() as connection:
            for shard in shards:
                query = text(f"""
                    SELECT * FROM {shard.name}
                    WHERE {where_clause}
                    ORDER BY {order_by}
                    LIMIT :limit OFFSET :offset
                """)
                
                query_params = {**params, "limit": limit, "offset": offset}
                result = connection.execute(query, query_params)
                
                for row in result:
                    results.append(dict(row._mapping))
                
                # If we have enough results, stop querying other shards
                if len(results) >= limit:
                    results = results[:limit]
                    break
        
        return results
    
    def create_initial_partition_setup(self, session: Session) -> None:
        """
        Create the initial partition setup for a new transaction table.
        This creates the parent table and initial partitions for current and future months.
        
        Args:
            session: SQLAlchemy session
        """
        try:
            # Create parent table if it doesn't exist
            create_parent_query = text(f"""
                CREATE TABLE IF NOT EXISTS {self.base_table_name} (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER NOT NULL,
                    amount NUMERIC(18, 8) NOT NULL,
                    transaction_type VARCHAR(50) NOT NULL,
                    transaction_date TIMESTAMP WITH TIME ZONE NOT NULL,
                    description TEXT,
                    reference_id VARCHAR(100),
                    status VARCHAR(20) NOT NULL,
                    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
                );
                
                CREATE INDEX IF NOT EXISTS {self.base_table_name}_user_id_idx 
                ON {self.base_table_name}(user_id);
                
                CREATE INDEX IF NOT EXISTS {self.base_table_name}_transaction_date_idx 
                ON {self.base_table_name}(transaction_date);
                
                CREATE INDEX IF NOT EXISTS {self.base_table_name}_transaction_type_idx 
                ON {self.base_table_name}(transaction_type);
            """)
            
            session.execute(create_parent_query)
            session.commit()
            
            logger.info(f"Created parent table {self.base_table_name}")
            
            # Create trigger function to route inserts to appropriate partition
            trigger_function_query = text(f"""
                CREATE OR REPLACE FUNCTION {self.base_table_name}_insert_trigger()
                RETURNS TRIGGER AS $$
                DECLARE
                    partition_date TEXT;
                    partition_name TEXT;
                BEGIN
                    partition_date := to_char(NEW.transaction_date, 'YYYYMM');
                    partition_name := '{self.base_table_name}_' || partition_date;
                    
                    -- Check if the partition exists
                    IF NOT EXISTS (
                        SELECT 1 FROM pg_class c
                        JOIN pg_namespace n ON n.oid = c.relnamespace
                        WHERE c.relname = partition_name AND n.nspname = 'public'
                    ) THEN
                        -- Partition doesn't exist, raise exception
                        RAISE EXCEPTION 'Partition % does not exist for this date', partition_name;
                    END IF;
                    
                    -- Insert into the proper partition
                    EXECUTE 'INSERT INTO ' || partition_name || ' VALUES (($1).*) RETURNING id'
                    USING NEW
                    INTO NEW.id;
                    
                    RETURN NEW;
                EXCEPTION
                    WHEN OTHERS THEN
                        -- Log error and insert into parent as fallback
                        RAISE WARNING 'Insert into partition failed: %, falling back to parent table', SQLERRM;
                        RETURN NEW;
                END;
                $$ LANGUAGE plpgsql;
            """)
            
            session.execute(trigger_function_query)
            
            # Create trigger on parent table
            trigger_query = text(f"""
                DROP TRIGGER IF EXISTS insert_trigger ON {self.base_table_name};
                
                CREATE TRIGGER insert_trigger
                    BEFORE INSERT ON {self.base_table_name}
                    FOR EACH ROW EXECUTE FUNCTION {self.base_table_name}_insert_trigger();
            """)
            
            session.execute(trigger_query)
            session.commit()
            
            logger.info(f"Created partition routing trigger for {self.base_table_name}")
            
            # Create initial partitions
            # Current month plus future months defined by max_future_shards
            self._ensure_future_shards()
            
        except SQLAlchemyError as e:
            session.rollback()
            logger.error(f"Error creating initial partition setup: {e}")
            raise

    def get_shard_statistics(self) -> List[Dict]:
        """
        Get statistics for all shards.
        
        Returns:
            List of dictionaries with shard statistics
        """
        stats = []
        
        with self.engine.connect() as connection:
            for shard_info in self.get_all_shards():
                # Get updated statistics
                stats_query = text(f"""
                    SELECT 
                        COUNT(*) as row_count,
                        pg_total_relation_size('{shard_info.name}') as size_bytes,
                        MIN(transaction_date) as min_date,
                        MAX(transaction_date) as max_date
                    FROM {shard_info.name}
                """)
                
                result = connection.execute(stats_query).fetchone()
                
                if result:
                    stats.append({
                        "name": shard_info.name,
                        "start_date": shard_info.start_date.isoformat(),
                        "end_date": shard_info.end_date.isoformat(),
                        "row_count": result.row_count,
                        "size_bytes": result.size_bytes,
                        "size_mb": round(result.size_bytes / (1024 * 1024), 2),
                        "is_active": shard_info.is_active,
                        "min_date": result.min_date.isoformat() if result.min_date else None,
                        "max_date": result.max_date.isoformat() if result.max_date else None,
                    })
        
        return stats

    def create_maintenance_procedures(self, session: Session) -> None:
        """
        Create stored procedures for shard maintenance tasks.
        
        Args:
            session: SQLAlchemy session
        """
        try:
            # Create procedure to rebuild indexes on a shard
            rebuild_indexes_query = text(f"""
                CREATE OR REPLACE PROCEDURE rebuild_shard_indexes(shard_name TEXT)
                LANGUAGE plpgsql
                AS $$
                DECLARE
                    idx_name TEXT;
                BEGIN
                    FOR idx_name IN 
                        SELECT indexname FROM pg_indexes 
                        WHERE tablename = shard_name
                    LOOP
                        EXECUTE 'REINDEX INDEX ' || idx_name;
                    END LOOP;
                END;
                $$;
            """)
            
            session.execute(rebuild_indexes_query)
            
            # Create procedure to archive old shards
            archive_shard_query = text(f"""
                CREATE OR REPLACE PROCEDURE archive_shard(
                    shard_name TEXT, 
                    archive_table TEXT DEFAULT '{self.base_table_name}_archive'
                )
                LANGUAGE plpgsql
                AS $$
                BEGIN
                    -- Create archive table if it doesn't exist
                    EXECUTE 'CREATE TABLE IF NOT EXISTS ' || archive_table || ' (LIKE {self.base_table_name})';
                    
                    -- Move data to archive
                    EXECUTE 'INSERT INTO ' || archive_table || ' SELECT * FROM ' || shard_name;
                    
                    -- Clear the shard
                    EXECUTE 'TRUNCATE TABLE ' || shard_name;
                    
                    -- Optimize the shard
                    EXECUTE 'VACUUM FULL ' || shard_name;
                END;
                $$;
            """)
            
            session.execute(archive_shard_query)
            
            session.commit()
            logger.info("Created maintenance procedures for shards")
            
        except SQLAlchemyError as e:
            session.rollback()
            logger.error(f"Error creating maintenance procedures: {e}")
            raise 