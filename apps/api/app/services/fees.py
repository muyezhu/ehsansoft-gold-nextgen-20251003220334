"""
Fee calculation and processing service.

This module provides functions for calculating fees based on configurable
fee schedules and creating fee-related ledger entries.
"""
from decimal import Decimal
from typing import Dict, Tuple, Optional, List, Any
from datetime import datetime
import uuid

from sqlmodel import Session

from app.core.config import settings
from app.models.transaction import Transaction
from app.models.ledger_entry import LedgerEntry
from app.database.chart_of_accounts import AccountType


class FeeType:
    """Fee types supported by the system."""
    TRADE = "trade"
    WITHDRAWAL = "withdrawal"
    DEPOSIT = "deposit"
    TRANSFER = "transfer"


class FeeCalculationMethod:
    """Methods for calculating fees."""
    PERCENTAGE = "percentage"  # Fee as percentage of amount
    FIXED = "fixed"            # Fixed fee amount
    TIERED = "tiered"          # Tiered fee based on amount
    HYBRID = "hybrid"          # Combination of percentage and fixed


# Default fee configuration
DEFAULT_FEE_CONFIG = {
    FeeType.TRADE: {
        "method": FeeCalculationMethod.PERCENTAGE,
        "value": Decimal(settings.TRADE_FEE_BPS) / Decimal(10000),  # Convert BPS to decimal
        "min_fee": Decimal("0.001"),  # Minimum fee
        "max_fee": Decimal("100.0"),  # Maximum fee
        "account_code": "REV-FEE-001"  # Revenue account for trade fees
    },
    FeeType.WITHDRAWAL: {
        "method": FeeCalculationMethod.FIXED,
        "value": Decimal("0.5"),  # Fixed fee
        "account_code": "REV-FEE-002"  # Revenue account for withdrawal fees
    },
    FeeType.DEPOSIT: {
        "method": FeeCalculationMethod.FIXED,
        "value": Decimal("0.0"),  # No fee for deposits
        "account_code": "REV-FEE-001"
    },
    FeeType.TRANSFER: {
        "method": FeeCalculationMethod.PERCENTAGE,
        "value": Decimal("0.001"),  # 0.1%
        "min_fee": Decimal("0.1"),
        "account_code": "REV-FEE-001"
    }
}


def calculate_fee(
    amount: Decimal,
    fee_type: str,
    currency: str,
    custom_fee_config: Optional[Dict[str, Any]] = None
) -> Tuple[Decimal, str]:
    """
    Calculate fee based on amount, fee type, and currency.
    
    Args:
        amount: Transaction amount
        fee_type: Type of fee (trade, withdrawal, etc.)
        currency: Currency code
        custom_fee_config: Optional custom fee configuration
        
    Returns:
        Tuple[Decimal, str]: Calculated fee amount and fee account code
    """
    # Use custom config if provided, otherwise use default
    fee_config = custom_fee_config.get(fee_type, {}) if custom_fee_config else DEFAULT_FEE_CONFIG.get(fee_type, {})
    
    if not fee_config:
        # Fallback to zero fee if no configuration exists
        return Decimal("0"), ""
    
    method = fee_config.get("method", FeeCalculationMethod.FIXED)
    account_code = fee_config.get("account_code", "REV-FEE-001")
    
    if method == FeeCalculationMethod.FIXED:
        fee = Decimal(str(fee_config.get("value", 0)))
    
    elif method == FeeCalculationMethod.PERCENTAGE:
        # Calculate percentage fee
        percentage = Decimal(str(fee_config.get("value", 0)))
        fee = amount * percentage
        
        # Apply minimum and maximum fee if configured
        min_fee = Decimal(str(fee_config.get("min_fee", 0)))
        max_fee = fee_config.get("max_fee")
        
        if fee < min_fee:
            fee = min_fee
        
        if max_fee and fee > Decimal(str(max_fee)):
            fee = Decimal(str(max_fee))
    
    elif method == FeeCalculationMethod.TIERED:
        # Get tier structure
        tiers = fee_config.get("tiers", [])
        fee = Decimal("0")
        
        # Find applicable tier
        for tier in tiers:
            if amount >= Decimal(str(tier.get("min", 0))) and amount <= Decimal(str(tier.get("max", float("inf")))):
                if tier.get("type") == FeeCalculationMethod.PERCENTAGE:
                    fee = amount * Decimal(str(tier.get("value", 0)))
                else:
                    fee = Decimal(str(tier.get("value", 0)))
                break
    
    elif method == FeeCalculationMethod.HYBRID:
        # Hybrid fee: fixed + percentage
        fixed = Decimal(str(fee_config.get("fixed_value", 0)))
        percentage = Decimal(str(fee_config.get("percentage_value", 0)))
        fee = fixed + (amount * percentage)
    
    else:
        # Default to zero fee for unknown method
        fee = Decimal("0")
    
    # Quantize to appropriate precision for currency
    from app.utils.money import quantize_amount
    fee = quantize_amount(fee, currency)
    
    return fee, account_code


async def create_fee_ledger_entries(
    db: Session,
    transaction_id: str,
    fee_amount: Decimal,
    fee_account_code: str,
    user_account_id: int,
    currency: str,
    description: str = "Fee"
) -> List[LedgerEntry]:
    """
    Create balanced ledger entries for a fee.
    
    Args:
        db: Database session
        transaction_id: Associated transaction ID
        fee_amount: Fee amount
        fee_account_code: Revenue account code for fees
        user_account_id: User's account ID
        currency: Currency code
        description: Description for the ledger entries
        
    Returns:
        List[LedgerEntry]: Created ledger entries
    """
    from app.database.chart_of_accounts import get_account_by_code
    
    # Get the fee revenue account
    fee_account = await get_account_by_code(db, fee_account_code)
    if not fee_account:
        raise ValueError(f"Fee account with code {fee_account_code} not found")
    
    # Create entries
    entries = []
    
    # Debit user account (negative amount)
    user_entry = LedgerEntry(
        id=str(uuid.uuid4()),
        transaction_id=transaction_id,
        account_id=user_account_id,
        account=f"user:{user_account_id}",  # Legacy field
        account_type=AccountType.ASSET,
        amount=-fee_amount,  # Negative for debit
        currency=currency,
        description=f"{description} - User Account",
        created_at=datetime.utcnow()
    )
    entries.append(user_entry)
    
    # Credit fee revenue account (positive amount)
    fee_entry = LedgerEntry(
        id=str(uuid.uuid4()),
        transaction_id=transaction_id,
        account_id=fee_account.id,
        account=fee_account_code,  # Legacy field
        account_type=AccountType.REVENUE,
        amount=fee_amount,  # Positive for credit
        currency=currency,
        description=f"{description} - Fee Revenue",
        created_at=datetime.utcnow()
    )
    entries.append(fee_entry)
    
    # Save entries to database
    for entry in entries:
        db.add(entry)
    
    return entries


async def process_transaction_fee(
    db: Session,
    transaction: Transaction,
    fee_type: str,
    user_account_id: int
) -> Decimal:
    """
    Calculate and process fee for a transaction.
    
    Args:
        db: Database session
        transaction: Transaction to process fee for
        fee_type: Type of fee (trade, withdrawal, etc.)
        user_account_id: User's account ID
        
    Returns:
        Decimal: Processed fee amount
    """
    # Calculate fee
    fee_amount, fee_account_code = calculate_fee(
        Decimal(str(transaction.amount)),
        fee_type,
        transaction.currency
    )
    
    if fee_amount > Decimal("0"):
        # Create fee ledger entries
        await create_fee_ledger_entries(
            db,
            transaction.id,
            fee_amount,
            fee_account_code,
            user_account_id,
            transaction.currency,
            f"{fee_type.capitalize()} Fee"
        )
        
        # Update transaction with fee metadata if needed
        if not transaction.metadata:
            transaction.metadata = {}
        
        transaction.metadata["fee"] = str(fee_amount)
        transaction.metadata["fee_type"] = fee_type
        
        db.add(transaction)
    
    return fee_amount 