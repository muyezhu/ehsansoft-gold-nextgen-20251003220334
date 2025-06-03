"""
Audit service for financial transactions and ledger entries.

This module provides functions to audit and validate that all financial
operations follow proper double-entry bookkeeping principles, where:
1. Each transaction has at least two ledger entries (debits and credits)
2. The sum of all entries for a transaction is exactly zero
3. Money is neither created nor destroyed

It also includes functions for detailed analysis of ledger entries.
"""

import uuid
import logging
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Optional, List, Dict, Any, Tuple, Set, Union
from sqlalchemy import func, and_, or_, select, text
from sqlalchemy.orm import Session
from fastapi import HTTPException, status, BackgroundTasks

from app.core.exceptions import BalanceException, DatabaseException
from app.models.transaction import Transaction
from app.models.ledger import LedgerEntry
# AuditLog is imported further down, AuditActionType is not directly used by log_admin_action
# but create_audit_log (imported below) uses it as a type hint.
from typing import Optional, Dict, Any # Added for log_admin_action type hints
# Setup logging
logger = logging.getLogger(__name__)

class LedgerAuditService:
    """
    Service for auditing financial transactions and ledger entries.
    
    This service ensures that all financial operations strictly follow
    double-entry accounting principles, where every credit has a corresponding
    debit, and the sum of all entries for a transaction is exactly zero.
    """
    
    @staticmethod
    async def audit_all_transactions(
        db: Session,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Audit all transactions to ensure proper double-entry accounting.
        
        Args:
            db: Database session
            start_date: Optional start date for audit range
            end_date: Optional end date for audit range
            
        Returns:
            Dict with audit results including:
            - total_transactions: Number of transactions audited
            - balanced_transactions: Number of balanced transactions
            - unbalanced_transactions: Number of unbalanced transactions
            - unbalanced_transaction_ids: List of unbalanced transaction IDs
            - integrity_score: Percentage of balanced transactions
        """
        query = db.query(Transaction)
        
        if start_date:
            query = query.filter(Transaction.created_at >= start_date)
        if end_date:
            query = query.filter(Transaction.created_at <= end_date)
            
        transactions = query.all()
        
        total_count = len(transactions)
        unbalanced_transactions = []
        
        for transaction in transactions:
            # Check if the transaction has balanced ledger entries
            balanced = await LedgerAuditService.validate_transaction_balance(
                db, transaction.id
            )
            
            if not balanced:
                unbalanced_transactions.append(transaction.id)
        
        balanced_count = total_count - len(unbalanced_transactions)
        integrity_score = (balanced_count / total_count) * 100 if total_count > 0 else 100
        
        return {
            "total_transactions": total_count,
            "balanced_transactions": balanced_count,
            "unbalanced_transactions": len(unbalanced_transactions),
            "unbalanced_transaction_ids": unbalanced_transactions,
            "integrity_score": round(integrity_score, 2)
        }
    
    @staticmethod
    async def validate_transaction_balance(db: Session, transaction_id: str) -> bool:
        """
        Validate that a transaction has balanced ledger entries (sum to zero).
        
        Args:
            db: Database session
            transaction_id: ID of the transaction to validate
            
        Returns:
            True if transaction is balanced, False otherwise
        """
        # Get all ledger entries for this transaction
        ledger_entries = db.query(LedgerEntry).filter(
            LedgerEntry.transaction_id == transaction_id
        ).all()
        
        # If there are no entries, the transaction is technically balanced (zero sum)
        if not ledger_entries:
            return True
        
        # If there's only one entry, it's definitely unbalanced
        if len(ledger_entries) < 2:
            return False
        
        # Calculate the sum of all entries
        total = sum(entry.amount for entry in ledger_entries)
        
        # The sum should be zero (allowing for small floating point errors)
        return abs(total) < Decimal("0.000001")
    
    @staticmethod
    async def fix_unbalanced_transaction(
        db: Session, 
        transaction_id: str,
        background_tasks: BackgroundTasks
    ) -> bool:
        """
        Attempt to fix an unbalanced transaction by adding a correction entry.
        
        Args:
            db: Database session
            transaction_id: ID of the unbalanced transaction
            background_tasks: Background tasks for audit logging
            
        Returns:
            True if fixed successfully, False otherwise
        """
        # Get all ledger entries for this transaction
        ledger_entries = db.query(LedgerEntry).filter(
            LedgerEntry.transaction_id == transaction_id
        ).all()
        
        # If there are no entries, we can't fix anything
        if not ledger_entries:
            return False
        
        # Calculate the imbalance
        total = sum(entry.amount for entry in ledger_entries)
        
        # If it's already balanced, we don't need to do anything
        if abs(total) < Decimal("0.000001"):
            return True
        
        # Create a correction entry to balance the transaction
        correction = LedgerEntry(
            id=str(uuid.uuid4()),
            account="correction_account",  # Special account for corrections
            amount=-total,  # Opposite of the imbalance
            transaction_id=transaction_id,
            description=f"Automatic correction to balance transaction {transaction_id}",
            user_id=None,  # System-generated entry
            created_at=datetime.utcnow()
        )
        
        try:
            db.add(correction)
            
            # Update the transaction with ledger_balanced=True
            transaction = db.query(Transaction).filter(
                Transaction.id == transaction_id
            ).first()
            
            if transaction:
                transaction.ledger_balanced = True
                transaction.updated_at = datetime.utcnow()
            
            # Create an audit log entry
            audit_log = AuditLog(
                id=str(uuid.uuid4()),
                action=AuditActionType.TRANSACTION_CORRECTION.value,
                entity_type="ledger_entry",
                entity_id=correction.id,
                description=f"Added correction entry for unbalanced transaction {transaction_id}",
                metadata={
                    "transaction_id": transaction_id,
                    "correction_amount": str(correction.amount),
                    "original_imbalance": str(total)
                },
                created_at=datetime.utcnow()
            )
            db.add(audit_log)
            
            db.commit()
            return True
            
        except Exception as e:
            db.rollback()
            logger.error(f"Error fixing unbalanced transaction {transaction_id}: {str(e)}")
            return False
    
    @staticmethod
    async def account_totals_report(
        db: Session,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> Dict[str, Decimal]:
        """
        Generate a report of all account totals.
        
        Args:
            db: Database session
            start_date: Optional start date for the report
            end_date: Optional end date for the report
            
        Returns:
            Dict mapping account names to their total balances
        """
        query = db.query(
            LedgerEntry.account,
            func.sum(LedgerEntry.amount).label("total")
        ).group_by(LedgerEntry.account)
        
        if start_date:
            query = query.filter(LedgerEntry.created_at >= start_date)
        if end_date:
            query = query.filter(LedgerEntry.created_at <= end_date)
            
        results = query.all()
        
        # Convert to dictionary
        return {account: total for account, total in results}
    
    @staticmethod
    async def overall_balance_check(db: Session) -> bool:
        """
        Check if the overall ledger system is balanced.
        
        In a properly balanced double-entry system, the sum of all ledger entries
        should be exactly zero.
        
        Args:
            db: Database session
            
        Returns:
            True if the system is balanced, False otherwise
        """
        total = db.query(func.sum(LedgerEntry.amount)).scalar() or Decimal("0")
        return abs(total) < Decimal("0.000001")
    
    @staticmethod
    async def day_end_balance_report(
        db: Session, 
        specific_date: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Generate a day-end balance report to validate ledger integrity.
        
        Args:
            db: Database session
            specific_date: Optional specific date for report (defaults to yesterday)
            
        Returns:
            Dict with balance report details including:
            - date: Report date
            - accounts: Dict mapping account names to their end-of-day balances
            - is_balanced: True if the overall system is balanced
            - total_transactions: Number of transactions for the day
            - total_entries: Number of ledger entries for the day
        """
        # Default to yesterday if no date specified
        report_date = specific_date or (datetime.utcnow() - timedelta(days=1)).replace(
            hour=23, minute=59, second=59, microsecond=999999
        )
        
        # Start of the day
        start_of_day = report_date.replace(hour=0, minute=0, second=0, microsecond=0)
        
        # Get all transactions for the day
        transactions = db.query(Transaction).filter(
            Transaction.created_at >= start_of_day,
            Transaction.created_at <= report_date
        ).all()
        
        # Get all ledger entries for the day
        entries = db.query(LedgerEntry).filter(
            LedgerEntry.created_at >= start_of_day,
            LedgerEntry.created_at <= report_date
        ).all()
        
        # Calculate account balances
        account_balances = {}
        for entry in entries:
            account = entry.account
            if account not in account_balances:
                account_balances[account] = Decimal("0")
            account_balances[account] += entry.amount
        
        # Check overall balance
        total = sum(account_balances.values())
        is_balanced = abs(total) < Decimal("0.000001")
        
        return {
            "date": report_date.date().isoformat(),
            "accounts": account_balances,
            "is_balanced": is_balanced,
            "total_transactions": len(transactions),
            "total_entries": len(entries),
            "total_imbalance": float(total) if total else 0
        }
    
    @staticmethod
    async def transaction_entry_count_report(db: Session) -> Dict[str, Any]:
        """
        Generate a report on transaction entry counts to identify
        possible accounting anomalies.
        
        Args:
            db: Database session
            
        Returns:
            Dict with transaction entry count statistics
        """
        # Subquery to count entries per transaction
        subquery = db.query(
            LedgerEntry.transaction_id,
            func.count().label("entry_count")
        ).group_by(LedgerEntry.transaction_id).subquery()
        
        # Get statistics on entry counts
        stats = db.query(
            func.count().label("transaction_count"),
            func.min(subquery.c.entry_count).label("min_entries"),
            func.max(subquery.c.entry_count).label("max_entries"),
            func.avg(subquery.c.entry_count).label("avg_entries")
        ).first()
        
        # Count transactions with single entries (potential issues)
        single_entry_count = db.query(func.count()).filter(
            subquery.c.entry_count == 1
        ).scalar() or 0
        
        # Count transactions with many entries (potential issues)
        many_entries_count = db.query(func.count()).filter(
            subquery.c.entry_count > 10
        ).scalar() or 0
        
        return {
            "transaction_count": stats[0] if stats else 0,
            "min_entries_per_transaction": stats[1] if stats else 0,
            "max_entries_per_transaction": stats[2] if stats else 0,
            "avg_entries_per_transaction": float(stats[3]) if stats and stats[3] else 0,
            "single_entry_transactions": single_entry_count,
            "many_entries_transactions": many_entries_count
        }


from sqlalchemy.ext.asyncio import AsyncSession
from app.models.audit import create_audit_log, AuditLog # AuditLog is imported here

# Note: AuditActionType is available from app.models.audit if strict enum mapping is needed later.

async def log_admin_action(
    db: AsyncSession,
    admin_id: int,
    action: str,  # e.g., "kyc_status_update_approved"
    resource_type: str,  # e.g., "kyc_verification"
    resource_id: str,
    details: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> AuditLog:
    """
    Logs an action performed by an administrator.

    Args:
        db: Async database session.
        admin_id: ID of the administrator performing the action.
        action: Description of the action (e.g., "kyc_status_update_approved").
        resource_type: Type of resource being affected (e.g., "kyc_verification").
        resource_id: ID of the resource being affected.
        details: Optional dictionary for additional metadata.
        ip_address: Optional IP address of the admin.
        user_agent: Optional user agent of the admin.

    Returns:
        The created AuditLog entry.
    """
    description = f"Admin {admin_id} performed {action} on {resource_type}:{resource_id}."

    # create_audit_log is a synchronous function, so we use db.run_sync
    # It expects a synchronous session, user_id, action (str works with model), etc.
    audit_entry = await db.run_sync(
        create_audit_log,  # The synchronous function to call
        user_id=admin_id,
        action=action,  # Pass the string action directly as per task instructions
        resource_type=resource_type,
        resource_id=resource_id,
        description=description,
        metadata=details,
        ip_address=ip_address,
        user_agent=user_agent
        # db session is implicitly passed by run_sync to the first arg of create_audit_log
    )

    # The create_audit_log function adds the entry to the session.
    # The commit is typically handled by the FastAPI request cycle that manages the AsyncSession.
    return audit_entry