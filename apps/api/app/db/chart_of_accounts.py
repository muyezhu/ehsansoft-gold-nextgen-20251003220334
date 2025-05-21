"""
Chart of Accounts module for the MelliGold financial system.

This module defines the chart of accounts used for all financial transactions
in the system, ensuring consistent accounting and reporting. The chart follows
double-entry accounting principles where each transaction consists of at least
two entries that must balance (sum to zero).

Account types follow standard accounting categories:
- Asset: Resources owned or controlled (positive balance = owned by company)
- Liability: Obligations owed (positive balance = owed by company)
- Equity: Residual interest after deducting liabilities
- Revenue: Income from operations
- Expense: Costs incurred in operations
"""

from enum import Enum
from sqlmodel import Field, SQLModel, Column, String, Integer, Boolean
from datetime import datetime
from typing import Optional, List


class AccountType(str, Enum):
    """Types of accounts in the chart of accounts."""
    ASSET = "asset"
    LIABILITY = "liability"
    EQUITY = "equity"
    REVENUE = "revenue"
    EXPENSE = "expense"


class AccountClass(str, Enum):
    """High level classification of accounts."""
    CUSTOMER = "customer"  # Customer-related accounts (deposits, withdrawals)
    OPERATIONAL = "operational"  # Company operation accounts
    PLATFORM = "platform"  # Platform-specific accounts (fees, commissions)
    SETTLEMENT = "settlement"  # Settlement and clearing accounts
    TREASURY = "treasury"  # Company treasury accounts
    REGULATORY = "regulatory"  # Regulatory and compliance accounts
    SYSTEM = "system"  # System accounts for internal operations


class Account(SQLModel, table=True):
    """
    Model representing an account in the chart of accounts.
    Each ledger entry must reference a valid account.
    """
    __tablename__ = "accounts"

    id: int = Field(primary_key=True)
    code: str = Field(
        sa_column=Column(String(20), unique=True, index=True),
        description="Unique account code (e.g., 'ASSET-CUSTOMER-GOLD')"
    )
    name: str = Field(
        sa_column=Column(String(100), unique=True),
        description="Human-readable account name"
    )
    description: str = Field(
        sa_column=Column(String(255)),
        description="Detailed description of the account purpose"
    )
    account_type: AccountType = Field(
        description="Type of account (asset, liability, etc.)"
    )
    account_class: AccountClass = Field(
        description="Class of account (customer, operational, etc.)"
    )
    is_active: bool = Field(
        default=True,
        description="Whether the account is active and can be used"
    )
    parent_id: Optional[int] = Field(
        default=None,
        foreign_key="accounts.id",
        description="Parent account ID for hierarchical structure"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        description="When the account was created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        description="When the account was last updated"
    )


# Default system accounts
SYSTEM_ACCOUNTS = [
    # Customer asset accounts
    {
        "code": "ASSET-CUSTOMER-GOLD",
        "name": "Customer Gold Assets",
        "description": "Tracks gold assets held on behalf of customers",
        "account_type": AccountType.ASSET,
        "account_class": AccountClass.CUSTOMER,
    },
    {
        "code": "ASSET-CUSTOMER-IRT",
        "name": "Customer IRT Assets",
        "description": "Tracks IRT assets held on behalf of customers",
        "account_type": AccountType.ASSET,
        "account_class": AccountClass.CUSTOMER,
    },
    
    # Customer liability accounts
    {
        "code": "LIABILITY-CUSTOMER-GOLD",
        "name": "Customer Gold Liabilities",
        "description": "Tracks gold owed to customers",
        "account_type": AccountType.LIABILITY,
        "account_class": AccountClass.CUSTOMER,
    },
    {
        "code": "LIABILITY-CUSTOMER-IRT",
        "name": "Customer IRT Liabilities",
        "description": "Tracks IRT owed to customers",
        "account_type": AccountType.LIABILITY,
        "account_class": AccountClass.CUSTOMER,
    },
    
    # Revenue accounts
    {
        "code": "REVENUE-FEES-TRADE",
        "name": "Trading Fee Revenue",
        "description": "Revenue from trading fees",
        "account_type": AccountType.REVENUE,
        "account_class": AccountClass.PLATFORM,
    },
    {
        "code": "REVENUE-FEES-WITHDRAWAL",
        "name": "Withdrawal Fee Revenue",
        "description": "Revenue from withdrawal fees",
        "account_type": AccountType.REVENUE,
        "account_class": AccountClass.PLATFORM,
    },
    
    # System accounts
    {
        "code": "ASSET-SYSTEM-GOLD-VAULT",
        "name": "Gold Vault",
        "description": "Physical gold holdings in vault",
        "account_type": AccountType.ASSET,
        "account_class": AccountClass.TREASURY,
    },
    {
        "code": "ASSET-SYSTEM-IRT-BANK",
        "name": "IRT Bank Account",
        "description": "Company bank account for IRT",
        "account_type": AccountType.ASSET,
        "account_class": AccountClass.TREASURY,
    },
    
    # Settlement accounts
    {
        "code": "ASSET-SETTLEMENT-PENDING-DEPOSITS",
        "name": "Pending Deposits",
        "description": "Tracks deposits in progress",
        "account_type": AccountType.ASSET,
        "account_class": AccountClass.SETTLEMENT,
    },
    {
        "code": "LIABILITY-SETTLEMENT-PENDING-WITHDRAWALS",
        "name": "Pending Withdrawals",
        "description": "Tracks withdrawals in progress",
        "account_type": AccountType.LIABILITY,
        "account_class": AccountClass.SETTLEMENT,
    },
    
    # Operational accounts
    {
        "code": "EXPENSE-OPERATIONAL-BANK-FEES",
        "name": "Bank Fees",
        "description": "Fees paid to banks for transfers",
        "account_type": AccountType.EXPENSE,
        "account_class": AccountClass.OPERATIONAL,
    },
    {
        "code": "EXPENSE-OPERATIONAL-VAULT-FEES",
        "name": "Vault Storage Fees",
        "description": "Fees paid for gold storage",
        "account_type": AccountType.EXPENSE,
        "account_class": AccountClass.OPERATIONAL,
    },
]


async def ensure_system_accounts_exist(db_session):
    """
    Ensure that all system accounts exist in the database.
    This should be called during application startup.
    """
    for account_data in SYSTEM_ACCOUNTS:
        # Check if account exists
        statement = f"SELECT id FROM accounts WHERE code = '{account_data['code']}'"
        result = await db_session.execute(statement)
        account = result.scalar_one_or_none()
        
        if not account:
            # Create account if it doesn't exist
            account = Account(**account_data)
            db_session.add(account)
    
    await db_session.commit()


async def get_account_by_code(db_session, code: str) -> Optional[Account]:
    """
    Get an account by its code.
    """
    statement = f"SELECT * FROM accounts WHERE code = '{code}'"
    result = await db_session.execute(statement)
    return result.scalar_one_or_none()


async def get_active_accounts(db_session) -> List[Account]:
    """
    Get all active accounts.
    """
    statement = "SELECT * FROM accounts WHERE is_active = true ORDER BY account_type, code"
    result = await db_session.execute(statement)
    return result.scalars().all() 