import math
from typing import List, Optional, Dict
from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.user import User
from app.models.wallet import WalletTransaction, CurrencyType, TransactionDirection
# Assuming TransactionType and TransactionStatus are not specific enums server-side for WalletTransaction
# We will use string values for filtering based on reference_type or other fields.

from app.services.auth import get_current_user # Corrected path if services.auth directly has it
# If get_current_user is in app.core.security as per previous observations:
# from app.core.security import get_current_user

from app.database.session import get_db # Corrected path
from pydantic import BaseModel, Field


# Pydantic Response Models
class TransactionDetailResponse(BaseModel):
    id: str
    wallet_id: str # This field is on WalletTransaction
    user_id: int
    amount: Decimal
    currency: CurrencyType
    direction: TransactionDirection
    reference_id: Optional[str] = None
    reference_type: Optional[str] = None # This will serve as 'type' for filtering and response
    description: Optional[str] = None
    balance_after: Decimal
    created_at: datetime

    # Derived or mapped fields
    type: Optional[str] = None # User-friendly type (e.g. deposit, withdrawal, buy, sell)
    status: Optional[str] = "completed" # WalletTransactions are factual ledger entries, generally 'completed'

    # Optional fields that might be added later or derived
    # fee: Optional[Decimal] = None
    # net_amount: Optional[Decimal] = None
    # source_destination_details: Optional[Dict] = None
    # notes: Optional[str] = None

    class Config:
        orm_mode = True
        json_encoders = {
            Decimal: lambda v: float(v) # Ensure Decimal is serialized as float
        }


class TransactionListResponse(BaseModel):
    transactions: List[TransactionDetailResponse]
    total_count: int
    current_page: int
    page_size: int
    total_pages: int


router = APIRouter(
    prefix="/transactions",
    tags=["Transactions"],
    responses={404: {"description": "Not found"}}
)

# Attempt to import get_current_user from the most likely location based on prior context
# This might need adjustment if the actual project structure differs.
# Assuming get_current_user is designed to work with FastAPI's dependency injection.
# If it's from app.core.security and not app.services.auth:
# from app.core.security import get_current_user


def map_reference_type_to_transaction_type(reference_type: Optional[str]) -> Optional[str]:
    if not reference_type:
        return "unknown"
    rt_lower = reference_type.lower()
    if "deposit" in rt_lower:
        return "deposit"
    if "withdrawal" in rt_lower:
        return "withdraw"
    if "order" in rt_lower: # Assuming 'order_buy' or 'order_sell' or just 'order'
        return "trade" # Or could try to be more specific if more info available
    if "transfer" in rt_lower:
        return "transfer"
    return rt_lower


@router.get("", response_model=TransactionListResponse)
async def list_transactions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Items per page"),
    transaction_type: Optional[str] = Query(None, alias="type", description="Filter by transaction type (e.g., deposit, withdrawal, trade)"),
    currency: Optional[CurrencyType] = Query(None, alias="asset", description="Filter by currency/asset"),
    # status_filter: Optional[str] = Query(None, alias="status", description="Filter by transaction status (e.g., completed, pending, failed)")
    # WalletTransaction does not have a 'status' field. All are considered 'completed'.
    # So, status_filter is effectively ignored for WalletTransaction querying.
):
    """
    Retrieve a list of wallet transactions for the authenticated user.
    Supports pagination and filtering by transaction type and currency.
    Note: The 'status' filter is not applicable as all wallet ledger entries are considered completed.
    """

    stmt = select(WalletTransaction).where(WalletTransaction.user_id == current_user.id)

    # Apply filtering
    if transaction_type:
        # This is a simplification. A robust solution might need a mapping or enum for reference_type.
        # For example, if frontend sends 'deposit', we search for reference_type 'deposit_crypto' or 'deposit_fiat'.
        # Here, we assume the frontend sends a value that can be directly (or with case-insensitivity) matched.
        # Or, we map known input types to reference_types.
        # For now, direct matching on reference_type, or a part of it.
        # Example: if type is 'deposit', search for reference_type containing 'deposit'
        stmt = stmt.where(func.lower(WalletTransaction.reference_type).contains(transaction_type.lower()))

    if currency:
        stmt = stmt.where(WalletTransaction.currency == currency)

    # Count total items matching filters
    count_stmt = select(func.count(WalletTransaction.id)).select_from(
        stmt.order_by(None).subquery(name="filtered_transactions_for_count")
    ) # Use WalletTransaction.id for counting
    total_count_result = await db.execute(count_stmt)
    total_count = total_count_result.scalar_one_or(0) # Use scalar_one_or(0) in case of no results

    # Apply ordering and pagination
    stmt = stmt.order_by(WalletTransaction.created_at.desc())
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)

    result = await db.execute(stmt)
    transactions_db = result.scalars().all()

    # Format response
    formatted_transactions: List[TransactionDetailResponse] = []
    for trans_db in transactions_db:
        tdr = TransactionDetailResponse.from_orm(trans_db)
        tdr.type = map_reference_type_to_transaction_type(trans_db.reference_type)
        # tdr.status is defaulted to "completed" in the Pydantic model
        formatted_transactions.append(tdr)

    total_pages = math.ceil(total_count / page_size) if total_count > 0 else 0

    return TransactionListResponse(
        transactions=formatted_transactions,
        total_count=total_count,
        current_page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
