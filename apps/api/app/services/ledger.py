"""
Ledger service implementing double-entry accounting for all financial transactions.

This ensures that all money movements are properly accounted for with no funds
being created or destroyed outside of the proper business logic.
"""

import uuid
import logging
from datetime import datetime
from decimal import Decimal
from typing import Optional, List, Dict, Any, Tuple
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.ledger import LedgerEntry
from app.models.audit import AuditLog, AuditActionType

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

async def verify_ledger_balance(db: Session) -> bool:
    """
    Verify that the ledger is balanced (sum of all entries = 0).
    
    Args:
        db: Database session
        
    Returns:
        True if the ledger is balanced, False otherwise
    """
    try:
        # Sum all entries
        result = db.query(db.func.sum(LedgerEntry.amount)).one()
        total = result[0] or Decimal('0')
        
        # Check if balanced (allow for small rounding errors)
        return abs(total) < Decimal('0.000001')
    
    except Exception as e:
        logger.error(f"Error verifying ledger balance: {str(e)}")
        return False 