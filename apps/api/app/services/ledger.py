"""
Ledger service for double-entry accounting operations.

This module provides functions for creating and managing ledger entries
that follow double-entry accounting principles, ensuring that all transactions
maintain a balanced state (credits = debits).
"""

import uuid
import logging
from datetime import datetime
from decimal import Decimal
from typing import Optional, List, Dict, Any, Tuple, Union
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError

from app.models.ledger import LedgerEntry
from app.models.audit import AuditLog, AuditActionType
from app.models.transaction import Transaction
from app.core.exceptions import BalanceException, DatabaseException

# Setup logging
logger = logging.getLogger(__name__)

# Ledger account types
class AccountType:
    """Constants for ledger account types"""
    # Asset accounts (positive balance = company has this asset)
    USER_WALLET = "user_wallet"  # User funds held by the platform
    PLATFORM_WALLET = "platform_wallet"  # Platform's own funds
    
    # Liability accounts (positive balance = company owes this)
    USER_BALANCE = "user_balance"  # Funds owed to users
    PENDING_WITHDRAWAL = "pending_withdrawal"  # Withdrawals in process
    
    # Revenue accounts (positive balance = income to the platform)
    TRADING_FEES = "trading_fees"  # Fees collected on trades
    WITHDRAWAL_FEES = "withdrawal_fees"  # Fees collected on withdrawals
    
    # Expense accounts (positive balance = expense to the platform)
    PAYMENT_PROCESSING = "payment_processing"  # Payment processing costs
    OPERATIONAL_EXPENSES = "operational_expenses"  # General operational costs

class LedgerEntryCreate(BaseModel):
    """Data for creating a ledger entry"""
    account: str
    amount: Decimal
    transaction_id: str
    reference_id: Optional[str] = None
    description: Optional[str] = None

class LedgerEntryResponse(BaseModel):
    """Response model for a ledger entry"""
    id: str
    account: str
    amount: Decimal
    transaction_id: str
    reference_id: Optional[str] = None
    description: Optional[str] = None
    created_at: datetime

class LedgerService:
    """
    Service for managing double-entry accounting ledger.
    
    Ensures that all financial operations are properly recorded with
    balanced debits and credits across different accounts.
    """
    
    @staticmethod
    async def verify_ledger_balance(db: Session) -> bool:
        """
        Verify that all ledger entries are balanced across the entire ledger.
        
        Args:
            db: Database session
            
        Returns:
            True if all transactions are balanced, False otherwise
        """
        # Get all transactions that have not been validated for balance
        unvalidated_txs = db.execute(
            "SELECT id FROM transactions WHERE ledger_balanced IS NULL"
        ).fetchall()
        
        success = True
        for tx in unvalidated_txs:
            tx_id = tx[0]
            # Use the PostgreSQL function to validate the balance
            result = db.execute(
                "SELECT validate_transaction_balance(:tx_id)",
                {"tx_id": tx_id}
            ).scalar()
            
            if not result:
                logger.error(f"Transaction {tx_id} has unbalanced ledger entries")
                success = False
        
        return success
    
    @staticmethod
    async def validate_transaction_balance(db: Session, transaction_id: str) -> bool:
        """
        Validate that a specific transaction has balanced ledger entries.
        
        Args:
            db: Database session
            transaction_id: ID of the transaction to validate
            
        Returns:
            True if transaction is balanced, False otherwise
        """
        try:
            result = db.execute(
                "SELECT validate_transaction_balance(:tx_id)",
                {"tx_id": transaction_id}
            ).scalar()
            return bool(result)
        except Exception as e:
            logger.error(f"Error validating transaction {transaction_id}: {str(e)}")
            return False
    
    @staticmethod
    def create_transaction_with_entries(
        db: Session,
        user_id: str,
        transaction_type: str,
        currency: str,
        amount: Decimal,
        entries: List[Dict[str, Union[str, Decimal]]],
        description: Optional[str] = None,
        reference_id: Optional[str] = None,
        metadata: Optional[Dict] = None,
        order_id: Optional[str] = None,
    ) -> Transaction:
        """
        Create a new transaction with associated ledger entries.
        
        Args:
            db: Database session
            user_id: ID of the user initiating the transaction
            transaction_type: Type of transaction (e.g., DEPOSIT, WITHDRAWAL)
            currency: Currency code (e.g., XAU, IRT)
            amount: Total transaction amount (positive value)
            entries: List of ledger entries (must sum to zero)
                Each entry should have:
                - account_id: ID of the account affected
                - account_type: Type of the account (e.g., WALLET, REVENUE)
                - amount: Amount for this entry (positive for credit, negative for debit)
                - description: Optional description for this entry
            description: Optional transaction description
            reference_id: Optional external reference ID
            metadata: Optional additional transaction data
            order_id: Optional ID of related order
            
        Returns:
            The created transaction
            
        Raises:
            BalanceException: If ledger entries don't sum to zero
            DatabaseException: If any database operation fails
        """
        # Validate that entries sum to zero (within small epsilon for floating point precision)
        entries_sum = sum(Decimal(entry["amount"]) for entry in entries)
        if abs(entries_sum) > Decimal("0.00000001"):
            raise BalanceException(
                f"Ledger entries must sum to zero. Current sum: {entries_sum}"
            )
        
        # Create transaction
        transaction_id = str(uuid.uuid4())
        transaction = Transaction(
            id=transaction_id,
            user_id=user_id,
            transaction_type=transaction_type,
            amount=amount,
            currency=currency,
            status="PENDING",
            description=description,
            reference_id=reference_id,
            order_id=order_id,
            metadata=metadata,
            ledger_balanced=None,  # Will be set to TRUE once entries are validated
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
        )
        
        try:
            # Start a database transaction
            db.add(transaction)
            db.flush()  # Get the transaction ID
            
            # Create ledger entries
            for entry in entries:
                ledger_entry = LedgerEntry(
                    id=str(uuid.uuid4()),
                    transaction_id=transaction.id,
                    account_id=entry["account_id"],
                    account_type=entry["account_type"],
                    amount=entry["amount"],
                    currency=currency,
                    description=entry.get("description"),
                    metadata=entry.get("metadata"),
                    created_at=datetime.utcnow(),
                )
                db.add(ledger_entry)
            
            # Flush to trigger the AFTER-INSERT trigger
            db.flush()
            
            # Manually validate the transaction balance as a final check
            result = db.execute(
                "SELECT validate_transaction_balance(:tx_id)",
                {"tx_id": transaction.id}
            ).scalar()
            
            if not result:
                db.rollback()
                raise BalanceException("Transaction entries are not balanced")
            
            # Commit everything in one transaction
            db.commit()
            return transaction
            
        except IntegrityError as e:
            db.rollback()
            # If the trigger raised an exception for unbalanced entries
            if "not balanced" in str(e):
                raise BalanceException("Transaction entries are not balanced")
            raise DatabaseException(f"Failed to create transaction: {str(e)}")
        except Exception as e:
            db.rollback()
            raise DatabaseException(f"Error creating transaction: {str(e)}")
    
    @staticmethod
    def get_ledger_entries(
        db: Session,
        transaction_id: Optional[str] = None,
        account_id: Optional[str] = None,
        account_type: Optional[str] = None,
        limit: int = 100,
        offset: int = 0,
    ) -> List[LedgerEntry]:
        """
        Get ledger entries with optional filtering.
        
        Args:
            db: Database session
            transaction_id: Optional transaction ID to filter by
            account_id: Optional account ID to filter by
            account_type: Optional account type to filter by
            limit: Maximum number of entries to return
            offset: Offset for pagination
            
        Returns:
            List of ledger entries
        """
        query = db.query(LedgerEntry)
        
        if transaction_id:
            query = query.filter(LedgerEntry.transaction_id == transaction_id)
        if account_id:
            query = query.filter(LedgerEntry.account_id == account_id)
        if account_type:
            query = query.filter(LedgerEntry.account_type == account_type)
        
        query = query.order_by(LedgerEntry.created_at.desc())
        query = query.limit(limit).offset(offset)
        
        return query.all()
    
    @staticmethod
    def get_account_balance(
        db: Session,
        account_id: str,
        account_type: Optional[str] = None,
        currency: Optional[str] = None,
    ) -> Decimal:
        """
        Calculate the balance for a specific account.
        
        Args:
            db: Database session
            account_id: ID of the account
            account_type: Optional account type to filter by
            currency: Optional currency to filter by
            
        Returns:
            Current balance of the account
        """
        query = db.query(LedgerEntry)
        query = query.filter(LedgerEntry.account_id == account_id)
        
        if account_type:
            query = query.filter(LedgerEntry.account_type == account_type)
        if currency:
            query = query.filter(LedgerEntry.currency == currency)
        
        total = sum(entry.amount for entry in query.all())
        return total

async def post_entry(
    db: Session,
    debit_account: str,
    credit_account: str,
    amount: Decimal,
    transaction_id: str,
    user_id: Optional[str] = None,
    reference_id: Optional[str] = None,
    description: Optional[str] = None
) -> Tuple[Dict, Dict]:
    """
    Post a double entry to the ledger.
    
    Creates two balanced entries: one debit and one credit.
    
    Args:
        db: Database session
        debit_account: Account to debit (increase)
        credit_account: Account to credit (decrease)
        amount: Amount of the transaction (always positive)
        transaction_id: Related transaction ID
        user_id: ID of the user related to this entry (if applicable)
        reference_id: Optional reference ID
        description: Optional description of the entry
        
    Returns:
        Tuple containing the debit and credit entries
        
    Raises:
        HTTPException: If the entry could not be posted
    """
    if amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Transaction amount must be positive"
        )
    
    try:
        # Create unique IDs for the entries
        debit_id = str(uuid.uuid4())
        credit_id = str(uuid.uuid4())
        
        # Start a transaction
        db.begin_nested()
        
        # Create debit entry (asset/expense increases)
        debit_entry = LedgerEntry(
            id=debit_id,
            account=debit_account,
            amount=amount,  # Positive amount
            transaction_id=transaction_id,
            reference_id=reference_id,
            description=f"DEBIT: {description}" if description else f"DEBIT to {debit_account}",
            user_id=user_id,
            created_at=datetime.utcnow()
        )
        
        # Create credit entry (liability/revenue increases)
        credit_entry = LedgerEntry(
            id=credit_id,
            account=credit_account,
            amount=-amount,  # Negative amount
            transaction_id=transaction_id,
            reference_id=reference_id,
            description=f"CREDIT: {description}" if description else f"CREDIT to {credit_account}",
            user_id=user_id,
            created_at=datetime.utcnow()
        )
        
        # Add entries to the database
        db.add(debit_entry)
        db.add(credit_entry)
        
        # Create an audit log entry
        audit_log = AuditLog(
            id=str(uuid.uuid4()),
            user_id=user_id,
            action=AuditActionType.TRANSACTION,
            resource_type="ledger_entry",
            resource_id=transaction_id,
            description=f"Double-entry posted: {debit_account} ↔ {credit_account} for {amount}",
            event_metadata={
                "debit_account": debit_account,
                "credit_account": credit_account,
                "amount": str(amount),
                "transaction_id": transaction_id,
                "debit_id": debit_id,
                "credit_id": credit_id
            }
        )
        db.add(audit_log)
        
        # Commit transaction
        db.commit()
        
        # Return the created entries
        return debit_entry.as_dict, credit_entry.as_dict
    
    except Exception as e:
        # Rollback transaction on any error
        db.rollback()
        logger.error(f"Error posting ledger entry: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to post ledger entry"
        )

async def get_account_balance(
    db: Session,
    account: str,
    user_id: Optional[str] = None
) -> Decimal:
    """
    Get the current balance of an account.
    
    Args:
        db: Database session
        account: Account name to get balance for
        user_id: If provided, only include entries for this user
        
    Returns:
        Current balance of the account
    """
    try:
        # Build query
        query = db.query(
            db.func.sum(LedgerEntry.amount).label("balance")
        ).filter(LedgerEntry.account == account)
        
        # Add user filter if provided
        if user_id:
            query = query.filter(LedgerEntry.user_id == user_id)
        
        # Execute query
        result = query.one()
        
        # Return balance (or 0 if no entries)
        return Decimal(result.balance) if result.balance else Decimal('0')
    
    except Exception as e:
        logger.error(f"Error getting account balance: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get account balance"
        )

async def get_ledger_entries(
    db: Session,
    transaction_id: Optional[str] = None,
    account: Optional[str] = None,
    user_id: Optional[str] = None,
    limit: int = 100,
    offset: int = 0
) -> List[Dict]:
    """
    Get ledger entries with optional filtering.
    
    Args:
        db: Database session
        transaction_id: Filter by transaction ID
        account: Filter by account name
        user_id: Filter by user ID
        limit: Maximum number of entries to return
        offset: Number of entries to skip
        
    Returns:
        List of ledger entries
    """
    try:
        # Build base query
        query = db.query(LedgerEntry)
        
        # Apply filters
        if transaction_id:
            query = query.filter(LedgerEntry.transaction_id == transaction_id)
        if account:
            query = query.filter(LedgerEntry.account == account)
        if user_id:
            query = query.filter(LedgerEntry.user_id == user_id)
        
        # Add sorting and pagination
        query = query.order_by(LedgerEntry.created_at.desc())
        query = query.limit(limit).offset(offset)
        
        # Execute query
        entries = query.all()
        
        # Convert to dictionaries
        return [entry.as_dict for entry in entries]
    
    except Exception as e:
        logger.error(f"Error getting ledger entries: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get ledger entries"
        ) 