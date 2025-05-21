"""
Chart of Accounts for double-entry accounting.

This module defines the Account model and system accounts for the accounting system.
It follows standard accounting principles with account types like assets, liabilities,
equity, revenue, and expenses.
"""
from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional, Any
from sqlmodel import Field, SQLModel, Column, String, Text, Boolean, DateTime
from sqlalchemy.sql import func


class AccountType(str, Enum):
    """Standard account types in double-entry accounting."""
    ASSET = "asset"
    LIABILITY = "liability"
    EQUITY = "equity"
    REVENUE = "revenue"
    EXPENSE = "expense"


class AccountCategory(str, Enum):
    """Categories to organize accounts."""
    CASH = "cash"
    BANK = "bank"
    CRYPTO = "crypto"
    GOLD = "gold"
    RECEIVABLE = "receivable"
    PAYABLE = "payable"
    CAPITAL = "capital"
    RETAINED_EARNINGS = "retained_earnings"
    SALES = "sales"
    FEE_REVENUE = "fee_revenue"
    OPERATIONAL = "operational"
    TAX = "tax"
    FINANCIAL = "financial"
    OTHER = "other"


class Account(SQLModel, table=True):
    """
    Account model for organizing ledger entries.
    
    Each account represents a specific financial account in the chart of accounts.
    """
    __tablename__ = "accounts"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    code: str = Field(
        sa_column=Column(String(20), index=True, unique=True),
        description="Unique account code (e.g., 'ASSET-CASH-001')"
    )
    name: str = Field(
        sa_column=Column(String(100), unique=True),
        description="Human-readable account name"
    )
    description: Optional[str] = Field(
        default=None,
        sa_column=Column(Text),
        description="Detailed account description"
    )
    account_type: AccountType = Field(
        sa_column=Column(String(20), index=True),
        description="Type of account (asset, liability, equity, revenue, expense)"
    )
    category: Optional[AccountCategory] = Field(
        default=None,
        sa_column=Column(String(30), index=True),
        description="Category for organizing accounts"
    )
    currency: Optional[str] = Field(
        default=None,
        sa_column=Column(String(3)),
        description="Primary currency for this account (ISO currency code)"
    )
    is_system: bool = Field(
        default=False,
        description="Whether this is a system account (cannot be deleted)"
    )
    is_active: bool = Field(
        default=True,
        description="Whether this account is active"
    )
    parent_id: Optional[int] = Field(
        default=None,
        sa_column=Column(String(20), index=True),
        description="Parent account ID for hierarchical organization (optional)"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime(timezone=True), server_default=func.now()),
        description="When the account was created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime(timezone=True), onupdate=func.now()),
        description="When the account was last updated"
    )
    
    def __repr__(self):
        """Return string representation of Account."""
        return f"<Account {self.code}: {self.name}>"
    
    @property
    def as_dict(self) -> Dict[str, Any]:
        """Convert Account to dictionary."""
        return {
            "id": self.id,
            "code": self.code,
            "name": self.name,
            "description": self.description,
            "account_type": self.account_type,
            "category": self.category,
            "currency": self.currency,
            "is_system": self.is_system,
            "is_active": self.is_active,
            "parent_id": self.parent_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }


# System accounts for double-entry accounting
SYSTEM_ACCOUNTS = [
    # Asset accounts
    {
        "code": "ASSET-CASH-001",
        "name": "Cash on Hand",
        "description": "Physical cash held by the company",
        "account_type": AccountType.ASSET,
        "category": AccountCategory.CASH,
        "currency": "IRT",
        "is_system": True
    },
    {
        "code": "ASSET-BANK-001",
        "name": "Main Bank Account",
        "description": "Primary bank account for operational funds",
        "account_type": AccountType.ASSET,
        "category": AccountCategory.BANK,
        "currency": "IRT",
        "is_system": True
    },
    {
        "code": "ASSET-GOLD-001",
        "name": "Gold Holdings",
        "description": "Bullion and gold-backed assets",
        "account_type": AccountType.ASSET,
        "category": AccountCategory.GOLD,
        "currency": "XAU",
        "is_system": True
    },
    {
        "code": "ASSET-CRYPTO-001",
        "name": "Cryptocurrency Holdings",
        "description": "Cryptocurrency assets",
        "account_type": AccountType.ASSET,
        "category": AccountCategory.CRYPTO,
        "currency": "USD",
        "is_system": True
    },
    {
        "code": "ASSET-REC-001",
        "name": "Accounts Receivable",
        "description": "Money owed to the company by customers",
        "account_type": AccountType.ASSET,
        "category": AccountCategory.RECEIVABLE,
        "currency": "IRT",
        "is_system": True
    },
    
    # Liability accounts
    {
        "code": "LIAB-PAY-001",
        "name": "Accounts Payable",
        "description": "Money owed by the company to suppliers",
        "account_type": AccountType.LIABILITY,
        "category": AccountCategory.PAYABLE,
        "currency": "IRT",
        "is_system": True
    },
    {
        "code": "LIAB-CUST-001",
        "name": "Customer Balances",
        "description": "Customer funds held on platform",
        "account_type": AccountType.LIABILITY,
        "category": AccountCategory.PAYABLE,
        "currency": "IRT",
        "is_system": True
    },
    {
        "code": "LIAB-GOLD-001",
        "name": "Customer Gold Balances",
        "description": "Customer gold holdings on platform",
        "account_type": AccountType.LIABILITY,
        "category": AccountCategory.PAYABLE,
        "currency": "XAU",
        "is_system": True
    },
    
    # Equity accounts
    {
        "code": "EQTY-CAP-001",
        "name": "Share Capital",
        "description": "Capital contributed by shareholders",
        "account_type": AccountType.EQUITY,
        "category": AccountCategory.CAPITAL,
        "currency": "IRT",
        "is_system": True
    },
    {
        "code": "EQTY-RE-001",
        "name": "Retained Earnings",
        "description": "Accumulated profits/losses",
        "account_type": AccountType.EQUITY,
        "category": AccountCategory.RETAINED_EARNINGS,
        "currency": "IRT",
        "is_system": True
    },
    
    # Revenue accounts
    {
        "code": "REV-SALES-001",
        "name": "Gold Sales",
        "description": "Revenue from gold sales",
        "account_type": AccountType.REVENUE,
        "category": AccountCategory.SALES,
        "currency": "IRT",
        "is_system": True
    },
    {
        "code": "REV-FEE-001",
        "name": "Transaction Fees",
        "description": "Revenue from transaction fees",
        "account_type": AccountType.REVENUE,
        "category": AccountCategory.FEE_REVENUE,
        "currency": "IRT",
        "is_system": True
    },
    {
        "code": "REV-FEE-002",
        "name": "Withdrawal Fees",
        "description": "Revenue from withdrawal fees",
        "account_type": AccountType.REVENUE,
        "category": AccountCategory.FEE_REVENUE,
        "currency": "IRT",
        "is_system": True
    },
    
    # Expense accounts
    {
        "code": "EXP-OPS-001",
        "name": "Operational Expenses",
        "description": "Day-to-day operational costs",
        "account_type": AccountType.EXPENSE,
        "category": AccountCategory.OPERATIONAL,
        "currency": "IRT",
        "is_system": True
    },
    {
        "code": "EXP-TAX-001",
        "name": "Tax Expenses",
        "description": "Tax related expenses",
        "account_type": AccountType.EXPENSE,
        "category": AccountCategory.TAX,
        "currency": "IRT",
        "is_system": True
    },
    {
        "code": "EXP-FIN-001",
        "name": "Financial Expenses",
        "description": "Bank fees and financial costs",
        "account_type": AccountType.EXPENSE,
        "category": AccountCategory.FINANCIAL,
        "currency": "IRT",
        "is_system": True
    }
]


async def initialize_system_accounts(db_session):
    """
    Initialize the system with predefined accounts.
    
    Args:
        db_session: Database session.
    """
    for account_data in SYSTEM_ACCOUNTS:
        # Check if account already exists
        account = await db_session.execute(
            f"SELECT id FROM accounts WHERE code = '{account_data['code']}'"
        )
        account = account.scalar_one_or_none()
        
        if not account:
            # Create new account
            new_account = Account(**account_data)
            db_session.add(new_account)
    
    await db_session.commit()


async def get_account_by_code(db_session, code: str) -> Optional[Account]:
    """
    Get an account by its code.
    
    Args:
        db_session: Database session.
        code: Account code.
        
    Returns:
        Optional[Account]: The account, if found.
    """
    account = await db_session.execute(
        f"SELECT * FROM accounts WHERE code = '{code}'"
    )
    return account.scalar_one_or_none()


async def get_all_accounts(db_session, active_only: bool = True) -> List[Account]:
    """
    Get all accounts.
    
    Args:
        db_session: Database session.
        active_only: Whether to return only active accounts.
        
    Returns:
        List[Account]: List of accounts.
    """
    query = "SELECT * FROM accounts"
    if active_only:
        query += " WHERE is_active = TRUE"
    
    accounts = await db_session.execute(query)
    return accounts.scalars().all()


async def register_accounts_init(app):
    """
    Initialize the chart of accounts.
    This function is called during application startup in the lifespan context manager.
    
    Args:
        app: The FastAPI application (not used, but kept for consistency with other init functions).
    """
    from app.core.database import db_session
    import logging
    
    logger = logging.getLogger(__name__)
    logger.info("Initializing chart of accounts")
    
    try:
        async with db_session() as session:
            await initialize_system_accounts(session)
        logger.info("Chart of accounts initialized successfully")
    except Exception as e:
        logger.error(f"Error initializing chart of accounts: {str(e)}")
        # Don't raise the exception to avoid breaking startup
        # The migration should ensure the table exists 