"""
Service for managing balance snapshots and analytics using TimescaleDB.
Provides functions to record snapshots and fetch time-series analytics of user balances.
"""
import logging
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from fastapi import Depends, HTTPException
from sqlalchemy import text
from sqlmodel import Session, select

from app.database import get_session
from app.models.balance_snapshot import (
    BalanceSnapshot, 
    BalanceSnapshotCreate,
    BalanceSnapshotRead,
    BalanceSummary
)
from app.models.wallet import Wallet

# Configure logger
logger = logging.getLogger(__name__)


class BalanceSnapshotService:
    """Service for managing balance snapshots"""
    
    def __init__(self, session: Session = Depends(get_session)):
        self.session = session
    
    async def create_snapshot(self, snapshot_data: BalanceSnapshotCreate) -> BalanceSnapshotRead:
        """
        Create a new balance snapshot.
        
        Args:
            snapshot_data: Data for the new snapshot
            
        Returns:
            The created snapshot
        """
        db_snapshot = BalanceSnapshot.from_orm(snapshot_data)
        
        try:
            self.session.add(db_snapshot)
            self.session.commit()
            self.session.refresh(db_snapshot)
            return db_snapshot
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error creating balance snapshot: {str(e)}")
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to create balance snapshot: {str(e)}"
            )
    
    async def create_snapshots_for_all_wallets(self) -> int:
        """
        Create snapshots for all wallets in the system.
        This is typically run as a scheduled task.
        
        Returns:
            Number of snapshots created
        """
        try:
            # Get all active wallets
            wallets = self.session.exec(
                select(Wallet).where(Wallet.is_active == True)
            ).all()
            
            snapshots_created = 0
            current_time = datetime.utcnow()
            
            for wallet in wallets:
                # Create snapshot for each wallet
                snapshot = BalanceSnapshot(
                    user_id=wallet.user_id,
                    wallet_id=wallet.id,
                    balance=wallet.balance,
                    balance_usd=wallet.balance_usd,
                    timestamp=current_time,
                    metadata={"source": "scheduled_task"}
                )
                
                self.session.add(snapshot)
                snapshots_created += 1
            
            self.session.commit()
            logger.info(f"Created {snapshots_created} balance snapshots")
            return snapshots_created
            
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error creating balance snapshots for all wallets: {str(e)}")
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to create balance snapshots: {str(e)}"
            )
    
    async def get_user_balance_history(
        self, 
        user_id: str,
        start_date: datetime,
        end_date: datetime = None,
        wallet_id: Optional[str] = None,
        interval: str = "1 day"
    ) -> List[Dict[str, Any]]:
        """
        Get historical balance data for a user with specified time interval.
        
        Args:
            user_id: The user ID to fetch history for
            start_date: Start date for the history period
            end_date: End date for the history period (defaults to now)
            wallet_id: Optional wallet ID to filter by
            interval: Time bucket interval (1 hour, 1 day, 1 week, etc.)
            
        Returns:
            List of balance history points
        """
        if end_date is None:
            end_date = datetime.utcnow()
        
        try:
            # Build the query based on whether wallet_id is provided
            wallet_filter = ""
            params = {"user_id": user_id, "start_date": start_date, "end_date": end_date}
            
            if wallet_id:
                wallet_filter = "AND wallet_id = :wallet_id"
                params["wallet_id"] = wallet_id
            
            # Execute raw SQL query to use TimescaleDB time_bucket function
            query = text(f"""
            SELECT
                time_bucket(:interval, timestamp) AS bucket_time,
                AVG(balance) AS avg_balance,
                AVG(balance_usd) AS avg_balance_usd,
                MIN(balance) AS min_balance,
                MAX(balance) AS max_balance,
                LAST(balance, timestamp) AS end_balance
            FROM balance_snapshots
            WHERE 
                user_id = :user_id
                {wallet_filter}
                AND timestamp BETWEEN :start_date AND :end_date
            GROUP BY bucket_time
            ORDER BY bucket_time ASC
            """)
            
            params["interval"] = interval
            
            result = self.session.execute(query, params).fetchall()
            
            # Convert result to list of dictionaries
            history = [
                {
                    "timestamp": row.bucket_time,
                    "avg_balance": float(row.avg_balance),
                    "avg_balance_usd": float(row.avg_balance_usd),
                    "min_balance": float(row.min_balance),
                    "max_balance": float(row.max_balance),
                    "end_balance": float(row.end_balance)
                }
                for row in result
            ]
            
            return history
            
        except Exception as e:
            logger.error(f"Error fetching balance history: {str(e)}")
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to retrieve balance history: {str(e)}"
            )
    
    async def get_daily_balance_summary(
        self,
        user_id: str,
        days: int = 30,
        wallet_id: Optional[str] = None
    ) -> List[BalanceSummary]:
        """
        Get daily balance summary from the continuous aggregate view.
        
        Args:
            user_id: The user ID to fetch summary for
            days: Number of days to look back
            wallet_id: Optional wallet ID to filter by
            
        Returns:
            List of daily balance summaries
        """
        try:
            start_date = datetime.utcnow() - timedelta(days=days)
            
            # Build the query based on whether wallet_id is provided
            wallet_filter = ""
            params = {"user_id": user_id, "start_date": start_date}
            
            if wallet_id:
                wallet_filter = "AND wallet_id = :wallet_id"
                params["wallet_id"] = wallet_id
            
            # Query the continuous aggregate view
            query = text(f"""
            SELECT
                day,
                user_id,
                wallet_id,
                avg_balance,
                min_balance,
                max_balance,
                end_balance
            FROM daily_balance_summary
            WHERE 
                user_id = :user_id
                {wallet_filter}
                AND day >= :start_date
            ORDER BY day ASC
            """)
            
            result = self.session.execute(query, params).fetchall()
            
            # Convert result to BalanceSummary objects
            summaries = [
                BalanceSummary(
                    day=row.day,
                    user_id=row.user_id,
                    wallet_id=row.wallet_id,
                    avg_balance=row.avg_balance,
                    min_balance=row.min_balance,
                    max_balance=row.max_balance,
                    end_balance=row.end_balance
                )
                for row in result
            ]
            
            return summaries
            
        except Exception as e:
            logger.error(f"Error fetching daily balance summary: {str(e)}")
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to retrieve daily balance summary: {str(e)}"
            ) 