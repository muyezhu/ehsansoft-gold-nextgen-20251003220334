"""
Withdrawal API for securely processing fund withdrawals to user bank accounts.

This module handles:
1. Creating withdrawal requests
2. Validating bank account information
3. Processing withdrawals via banking API
4. Managing withdrawal status and notifications
"""

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, status
from typing import Dict, Optional, List
from pydantic import BaseModel, Field, validator, condecimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from uuid import uuid4
from decimal import Decimal
import logging
import httpx
import json
import time
from datetime import datetime, timedelta

from app.db.session import get_db
from app.models.wallet import (
    Wallet,
    WalletTransaction,
    TransactionType,
    TransactionStatus,
)
from app.models.user import User
from app.models.banking import BankAccount
from app.services.auth import get_current_user, get_admin_user
from app.services.wallet import update_wallet_balance
from app.services.ledger import post_entry, AccountType
from app.services.notification import send_notification
from app.core.config import settings
from app.core.security import check_mfa

# Configure logger
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/withdrawals", tags=["withdrawals"])

# Constants
MIN_WITHDRAWAL_AMOUNT = settings.MIN_WITHDRAWAL_AMOUNT or 50000  # 50,000 IRT
MAX_WITHDRAWAL_AMOUNT = settings.MAX_WITHDRAWAL_AMOUNT or 500000000  # 500,000,000 IRT
WITHDRAWAL_FEE_PERCENT = settings.WITHDRAWAL_FEE_PERCENT or 0.1  # 0.1%
MIN_WITHDRAWAL_FEE = settings.MIN_WITHDRAWAL_FEE or 10000  # 10,000 IRT
MAX_WITHDRAWAL_FEE = settings.MAX_WITHDRAWAL_FEE or 50000  # 50,000 IRT


class BankAccountRequest(BaseModel):
    """Bank account information for withdrawal."""

    account_number: str = Field(
        ..., min_length=10, max_length=26, description="Bank account number (IBAN)"
    )
    account_holder: str = Field(
        ..., min_length=2, max_length=100, description="Account holder name"
    )
    bank_name: str = Field(..., min_length=2, max_length=50, description="Bank name")

    @validator("account_number")
    def validate_account_number(cls, v):
        # Basic IBAN validation
        if not v.startswith("IR"):
            raise ValueError("IBAN must start with IR for Iranian accounts")
        if not v[2:].isdigit():
            raise ValueError("IBAN must contain only digits after country code")
        return v


class WithdrawalRequest(BaseModel):
    """Request to initiate a withdrawal."""

    amount: condecimal(ge=MIN_WITHDRAWAL_AMOUNT, le=MAX_WITHDRAWAL_AMOUNT) = Field(
        ...,
        description=f"Amount to withdraw (min: {MIN_WITHDRAWAL_AMOUNT}, max: {MAX_WITHDRAWAL_AMOUNT} IRT)",
    )
    bank_account_id: Optional[int] = Field(
        None, description="ID of saved bank account (if using saved account)"
    )
    bank_account: Optional[BankAccountRequest] = Field(
        None, description="Bank account details (if not using saved account)"
    )
    description: Optional[str] = Field(None, description="Purpose of withdrawal")
    mfa_code: str = Field(
        ..., min_length=6, max_length=6, description="MFA verification code"
    )

    @validator("bank_account_id", "bank_account")
    def validate_bank_account_info(cls, v, values, **kwargs):
        if "bank_account_id" in values and "bank_account" in values:
            if not values["bank_account_id"] and not values["bank_account"]:
                raise ValueError(
                    "Either bank_account_id or bank_account must be provided"
                )
        return v


class WithdrawalResponse(BaseModel):
    """Response containing withdrawal details."""

    transaction_id: str
    amount: Decimal
    fee: Decimal
    net_amount: Decimal
    status: str
    estimated_completion_time: Optional[str] = None
    created_at: str


class WithdrawalListResponse(BaseModel):
    """Response containing a list of withdrawals."""

    withdrawals: List[Dict]
    total: int
    page: int
    page_size: int


class AdminWithdrawalApproval(BaseModel):
    """Admin request to approve or reject a withdrawal."""

    action: str = Field(..., description="Action to take: 'approve' or 'reject'")
    reason: Optional[str] = Field(
        None, description="Reason for rejection (required if rejecting)"
    )

    @validator("action")
    def validate_action(cls, v):
        if v not in ["approve", "reject"]:
            raise ValueError("Action must be either 'approve' or 'reject'")
        return v

    @validator("reason")
    def validate_reason(cls, v, values, **kwargs):
        if "action" in values and values["action"] == "reject" and not v:
            raise ValueError("Reason is required when rejecting a withdrawal")
        return v


def calculate_withdrawal_fee(amount: Decimal) -> Decimal:
    """
    Calculate withdrawal fee based on amount.

    Args:
        amount: Withdrawal amount

    Returns:
        Fee amount
    """
    fee = amount * Decimal(str(WITHDRAWAL_FEE_PERCENT / 100))

    # Apply minimum and maximum fee limits
    if fee < Decimal(MIN_WITHDRAWAL_FEE):
        fee = Decimal(MIN_WITHDRAWAL_FEE)
    elif fee > Decimal(MAX_WITHDRAWAL_FEE):
        fee = Decimal(MAX_WITHDRAWAL_FEE)

    return fee


async def validate_bank_account(account_number: str) -> bool:
    """
    Validate a bank account number (IBAN).

    In a production environment, this would call a banking API.
    For now, we just do basic validation.

    Args:
        account_number: IBAN number

    Returns:
        Whether the account is valid
    """
    # In real implementation, verify with banking API
    # For now, just do basic check
    if account_number.startswith("IR") and len(account_number) >= 24:
        return True
    return False


async def initiate_bank_transfer(
    amount: Decimal,
    account_number: str,
    account_holder: str,
    description: str,
) -> Dict:
    """Initiate a bank transfer using the configured banking API."""

    if not settings.BANK_TRANSFER_API_URL:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Bank transfer service is not configured",
        )

    payload = {
        "amount": str(amount),
        "account_number": account_number,
        "account_holder": account_holder,
        "description": description,
    }

    headers = {}
    if settings.BANK_TRANSFER_API_KEY:
        headers["Authorization"] = f"Bearer {settings.BANK_TRANSFER_API_KEY}"

    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.post(
            settings.BANK_TRANSFER_API_URL,
            json=payload,
            headers=headers,
        )

        try:
            response.raise_for_status()
        except httpx.HTTPError as exc:
            logger.error(f"Bank transfer API error: {exc}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Bank transfer service error",
            ) from exc

    return response.json()


@router.post("", response_model=WithdrawalResponse)
async def create_withdrawal(
    request: WithdrawalRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new withdrawal request.

    This endpoint:
    1. Validates MFA code
    2. Checks if user has sufficient funds
    3. Creates a pending withdrawal
    4. Deducts funds from user's wallet
    5. Queues the withdrawal for admin approval

    Withdrawals require admin approval before processing.
    """
    # Verify MFA code
    mfa_verified = await check_mfa(current_user.id, request.mfa_code)
    if not mfa_verified:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid MFA code"
        )

    # Validate amount is positive (although the model should handle this with condecimal)
    if request.amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Withdrawal amount must be positive",
        )

    # Generate transaction ID
    transaction_id = str(uuid4())

    # Calculate fee
    fee = calculate_withdrawal_fee(request.amount)
    net_amount = request.amount - fee

    # Get bank account details
    bank_account = None
    if request.bank_account_id:
        # Get saved bank account
        result = await db.execute(
            select(BankAccount).where(
                BankAccount.id == request.bank_account_id,
                BankAccount.user_id == str(current_user.id),
            )
        )
        bank_account = result.scalar_one_or_none()

        if not bank_account:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Bank account not found"
            )

        account_number = bank_account.account_number
        account_holder = bank_account.account_holder
        bank_name = bank_account.bank_name
    else:
        # Use provided bank account
        if not request.bank_account:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Either bank_account_id or bank_account must be provided",
            )

        account_number = request.bank_account.account_number
        account_holder = request.bank_account.account_holder
        bank_name = request.bank_account.bank_name

    # Validate bank account
    if not await validate_bank_account(account_number):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid bank account number",
        )

    try:
        # Start transaction with proper isolation level
        async with db.begin():
            # Set transaction options for better concurrency
            await db.execute(
                """
            SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
            """
            )

            # Enable deferred constraints for this transaction
            await db.execute(
                """
            SET CONSTRAINTS ALL DEFERRED;
            """
            )

            # Check wallet balance with advisory lock
            # This prevents race conditions when multiple withdrawals are attempted simultaneously
            wallet_query = """
            SELECT wallets.id, wallets.balance
            FROM wallets
            WHERE wallets.user_id = :user_id
              AND wallets.currency = 'IRT'
            FOR UPDATE;
            """

            # Get advisory lock on the user ID to prevent concurrent withdrawals
            await db.execute(
                """
            SELECT pg_advisory_xact_lock(hashtext(:user_id)::bigint);
            """,
                {"user_id": str(current_user.id)},
            )

            wallet_result = await db.execute(
                wallet_query, {"user_id": str(current_user.id)}
            )
            wallet = wallet_result.fetchone()

            if not wallet or wallet.balance < request.amount:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient balance for withdrawal",
                )

            wallet_id = wallet.id

            # Create withdrawal transaction
            transaction = WalletTransaction(
                id=transaction_id,
                user_id=str(current_user.id),
                wallet_id=wallet_id,
                type=TransactionType.WITHDRAWAL,
                amount=request.amount,
                currency="IRT",
                status=TransactionStatus.PENDING,
                description=request.description
                or f"Withdrawal to {account_number[-4:]}",
                metadata={
                    "fee": str(fee),
                    "net_amount": str(net_amount),
                    "account_number": account_number,
                    "account_holder": account_holder,
                    "bank_name": bank_name,
                },
            )
            db.add(transaction)

            # Create fee transaction
            fee_transaction_id = str(uuid4())
            fee_transaction = WalletTransaction(
                id=fee_transaction_id,
                user_id=str(current_user.id),
                wallet_id=wallet_id,
                type=TransactionType.FEE,
                amount=fee,
                currency="IRT",
                status=TransactionStatus.COMPLETED,
                description=f"Fee for withdrawal {transaction_id}",
                reference_id=transaction_id,
            )
            db.add(fee_transaction)

            # Deduct from wallet - update balance
            # The wallet amount check was done above with FOR UPDATE
            await db.execute(
                """
            UPDATE wallets
            SET balance = balance - :amount,
                updated_at = NOW()
            WHERE id = :wallet_id
            """,
                {"amount": request.amount, "wallet_id": wallet_id},
            )

            # Create ledger entries (double-entry accounting)
            await post_entry(
                db=db,
                debit_account=AccountType.PENDING_WITHDRAWAL,
                credit_account=f"{AccountType.USER_WALLET}:{current_user.id}:IRT",
                amount=request.amount,
                transaction_id=transaction_id,
                user_id=str(current_user.id),
                description=f"Withdrawal request of {request.amount} IRT",
            )

            # Create audit log entry for withdrawal request
            await db.execute(
                """
            INSERT INTO audit_logs (
                id, timestamp, user_id, action, resource_type, resource_id, 
                description, ip_address, metadata
            ) VALUES (
                :id, NOW(), :user_id, 'WITHDRAWAL_REQUESTED', 'wallet_transaction', :tx_id,
                :description, :ip_address, :metadata
            )
            """,
                {
                    "id": str(uuid4()),
                    "user_id": str(current_user.id),
                    "tx_id": transaction_id,
                    "description": f"User requested withdrawal of {request.amount} IRT",
                    "ip_address": None,  # Would normally come from request
                    "metadata": json.dumps(
                        {
                            "amount": str(request.amount),
                            "fee": str(fee),
                            "net_amount": str(net_amount),
                            "bank_account": account_number[
                                -4:
                            ],  # Only store last 4 digits for security
                        }
                    ),
                },
            )

            # Transaction will be committed at the end of the context

        # Send notification
        background_tasks.add_task(
            send_notification,
            user_id=str(current_user.id),
            title="Withdrawal Request Received",
            content=f"Your withdrawal request for {net_amount} IRT has been received and is being processed.",
            notification_type="withdrawal",
            reference_id=transaction_id,
        )

        # Return response
        return WithdrawalResponse(
            transaction_id=transaction_id,
            amount=request.amount,
            fee=fee,
            net_amount=net_amount,
            status="pending",
            estimated_completion_time=(
                datetime.utcnow() + timedelta(hours=24)
            ).isoformat(),
            created_at=datetime.utcnow().isoformat(),
        )
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        logger.error(f"Error creating withdrawal: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process withdrawal request",
        )


@router.get("", response_model=WithdrawalListResponse)
async def list_withdrawals(
    page: int = 1,
    page_size: int = 10,
    status: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    List user's withdrawal transactions with pagination and filtering.
    """
    try:
        # Build query
        query = select(WalletTransaction).where(
            WalletTransaction.user_id == str(current_user.id),
            WalletTransaction.type == TransactionType.WITHDRAWAL,
        )

        # Apply filters
        if status:
            query = query.where(WalletTransaction.status == status)

        if from_date:
            query = query.where(
                WalletTransaction.created_at >= datetime.fromisoformat(from_date)
            )

        if to_date:
            query = query.where(
                WalletTransaction.created_at <= datetime.fromisoformat(to_date)
            )

        # Order by most recent first
        query = query.order_by(WalletTransaction.created_at.desc())

        # Get total count
        count_query = select([db.func.count()]).select_from(query.subquery())
        result = await db.execute(count_query)
        total = result.scalar_one()

        # Apply pagination
        query = query.offset((page - 1) * page_size).limit(page_size)

        # Execute query
        result = await db.execute(query)
        transactions = result.scalars().all()

        # Format response
        withdrawals = []
        for transaction in transactions:
            metadata = transaction.metadata or {}
            net_amount = metadata.get(
                "net_amount", float(transaction.amount) - float(transaction.fee or 0)
            )

            withdrawals.append(
                {
                    "transaction_id": transaction.id,
                    "amount": float(transaction.amount),
                    "fee": float(transaction.fee) if transaction.fee else 0,
                    "net_amount": net_amount,
                    "status": transaction.status,
                    "created_at": transaction.created_at.isoformat(),
                    "completed_at": (
                        transaction.completed_at.isoformat()
                        if transaction.completed_at
                        else None
                    ),
                    "description": transaction.description,
                    "bank_details": metadata.get("bank_account", {}),
                }
            )

        return {
            "withdrawals": withdrawals,
            "total": total,
            "page": page,
            "page_size": page_size,
        }

    except Exception as e:
        logger.error(f"Error listing withdrawals: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to list withdrawals",
        )


@router.get("/{transaction_id}", response_model=Dict)
async def get_withdrawal_status(
    transaction_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the status and details of a specific withdrawal.
    """
    try:
        # Get transaction
        result = await db.execute(
            select(WalletTransaction).where(
                WalletTransaction.id == transaction_id,
                WalletTransaction.type == TransactionType.WITHDRAWAL,
            )
        )
        transaction = result.scalar_one_or_none()

        if not transaction:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Withdrawal not found"
            )

        # Check permission
        if (
            str(transaction.user_id) != str(current_user.id)
            and not current_user.is_superuser
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to view this withdrawal",
            )

        # Format response
        metadata = transaction.metadata or {}
        bank_account = metadata.get("bank_account", {})
        net_amount = metadata.get(
            "net_amount", float(transaction.amount) - float(transaction.fee or 0)
        )

        return {
            "transaction_id": transaction.id,
            "user_id": transaction.user_id,
            "amount": float(transaction.amount),
            "fee": float(transaction.fee) if transaction.fee else 0,
            "net_amount": net_amount,
            "currency": transaction.currency,
            "status": transaction.status,
            "description": transaction.description,
            "created_at": transaction.created_at.isoformat(),
            "completed_at": (
                transaction.completed_at.isoformat()
                if transaction.completed_at
                else None
            ),
            "bank_account": {
                "account_number": bank_account.get("account_number", ""),
                "account_holder": bank_account.get("account_holder", ""),
                "bank_name": bank_account.get("bank_name", ""),
            },
            "admin_notes": metadata.get("admin_notes", ""),
            "estimated_completion_time": metadata.get("estimated_completion_time"),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting withdrawal status: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get withdrawal status",
        )


@router.post("/{transaction_id}/cancel", response_model=Dict)
async def cancel_withdrawal(
    transaction_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Cancel a pending withdrawal and refund the amount to the user's wallet.

    Only pending withdrawals can be cancelled.
    """
    try:
        async with db.begin():
            # Get transaction
            result = await db.execute(
                select(WalletTransaction).where(
                    WalletTransaction.id == transaction_id,
                    WalletTransaction.type == TransactionType.WITHDRAWAL,
                )
            )
            transaction = result.scalar_one_or_none()

            if not transaction:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND, detail="Withdrawal not found"
                )

            # Check permission
            if str(transaction.user_id) != str(current_user.id):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You don't have permission to cancel this withdrawal",
                )

            # Check if can be cancelled
            if transaction.status != TransactionStatus.PENDING:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot cancel withdrawal with status {transaction.status}",
                )

            # Update transaction status
            transaction.status = TransactionStatus.CANCELLED
            transaction.metadata = {
                **(transaction.metadata or {}),
                "cancelled_at": datetime.utcnow().isoformat(),
                "cancelled_by": str(current_user.id),
            }

            # Refund to wallet
            result = await db.execute(
                select(Wallet).where(Wallet.id == transaction.wallet_id)
            )
            wallet = result.scalar_one_or_none()

            if wallet:
                wallet.balance += float(transaction.amount)

                # Create ledger entries for refund
                await post_entry(
                    db=db,
                    debit_account=f"{AccountType.USER_WALLET}:{current_user.id}:IRT",
                    credit_account=AccountType.WITHDRAWAL_PENDING,
                    amount=Decimal(str(transaction.amount)),
                    transaction_id=f"{transaction_id}-refund",
                    user_id=str(current_user.id),
                    description=f"Refund of cancelled withdrawal {transaction_id}",
                )

        return {
            "success": True,
            "transaction_id": transaction_id,
            "status": "cancelled",
            "message": "Withdrawal cancelled successfully and funds returned to your wallet",
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error cancelling withdrawal: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to cancel withdrawal",
        )


@router.post("/admin/{transaction_id}/process", response_model=Dict)
async def admin_process_withdrawal(
    transaction_id: str,
    approval: AdminWithdrawalApproval,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Admin endpoint to approve or reject a withdrawal.

    Only superusers can access this endpoint.
    """
    try:
        async with db.begin():
            # Get transaction
            result = await db.execute(
                select(WalletTransaction).where(
                    WalletTransaction.id == transaction_id,
                    WalletTransaction.type == TransactionType.WITHDRAWAL,
                )
            )
            transaction = result.scalar_one_or_none()

            if not transaction:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND, detail="Withdrawal not found"
                )

            # Check if can be processed
            if transaction.status != TransactionStatus.PENDING:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot process withdrawal with status {transaction.status}",
                )

            metadata = transaction.metadata or {}
            bank_account = metadata.get("bank_account", {})
            net_amount = metadata.get(
                "net_amount", float(transaction.amount) - float(transaction.fee or 0)
            )

            if approval.action == "approve":
                # Update transaction status
                transaction.status = TransactionStatus.PROCESSING
                transaction.metadata = {
                    **metadata,
                    "approved_at": datetime.utcnow().isoformat(),
                    "approved_by": str(current_user.id),
                }

                # Initiate bank transfer
                transfer_result = await initiate_bank_transfer(
                    amount=Decimal(str(net_amount)),
                    account_number=bank_account.get("account_number", ""),
                    account_holder=bank_account.get("account_holder", ""),
                    description=f"Withdrawal {transaction_id}",
                )

                # Update transaction with transfer details
                transaction.metadata.update(
                    {
                        "transfer_details": transfer_result,
                        "estimated_completion_time": transfer_result.get(
                            "estimated_completion_time"
                        ),
                    }
                )

                # If transfer is successful, mark as completed
                if transfer_result.get("success"):
                    transaction.status = TransactionStatus.COMPLETED
                    transaction.completed_at = datetime.utcnow()
                    transaction.reference_id = transfer_result.get("transfer_id")

                    # Move funds from pending to completed in ledger
                    await post_entry(
                        db=db,
                        debit_account=AccountType.BANK_TRANSFERS,
                        credit_account=AccountType.WITHDRAWAL_PENDING,
                        amount=Decimal(str(net_amount)),
                        transaction_id=f"{transaction_id}-transfer",
                        user_id=str(transaction.user_id),
                        description=f"Bank transfer for withdrawal {transaction_id}",
                    )

                # Send notification to user
                background_tasks.add_task(
                    send_notification,
                    user_id=str(transaction.user_id),
                    type="withdrawal_processed",
                    title="Withdrawal Processed",
                    message=f"Your withdrawal for {net_amount} IRT has been processed",
                    data={
                        "transaction_id": transaction_id,
                        "status": transaction.status,
                        "estimated_completion_time": transfer_result.get(
                            "estimated_completion_time"
                        ),
                    },
                )

                return {
                    "success": True,
                    "transaction_id": transaction_id,
                    "status": transaction.status,
                    "message": "Withdrawal approved and processed successfully",
                    "transfer_id": transfer_result.get("transfer_id"),
                }
            else:  # reject
                # Update transaction status
                transaction.status = TransactionStatus.REJECTED
                transaction.metadata = {
                    **metadata,
                    "rejected_at": datetime.utcnow().isoformat(),
                    "rejected_by": str(current_user.id),
                    "rejection_reason": approval.reason,
                }

                # Refund to wallet
                result = await db.execute(
                    select(Wallet).where(Wallet.id == transaction.wallet_id)
                )
                wallet = result.scalar_one_or_none()

                if wallet:
                    wallet.balance += float(transaction.amount)

                    # Create ledger entries for refund
                    await post_entry(
                        db=db,
                        debit_account=f"{AccountType.USER_WALLET}:{transaction.user_id}:IRT",
                        credit_account=AccountType.WITHDRAWAL_PENDING,
                        amount=Decimal(str(transaction.amount)),
                        transaction_id=f"{transaction_id}-refund",
                        user_id=str(transaction.user_id),
                        description=f"Refund of rejected withdrawal {transaction_id}",
                    )

                # Send notification to user
                background_tasks.add_task(
                    send_notification,
                    user_id=str(transaction.user_id),
                    type="withdrawal_rejected",
                    title="Withdrawal Rejected",
                    message=f"Your withdrawal for {transaction.amount} IRT has been rejected: {approval.reason}",
                    data={"transaction_id": transaction_id},
                )

                return {
                    "success": True,
                    "transaction_id": transaction_id,
                    "status": "rejected",
                    "message": "Withdrawal rejected and funds returned to user's wallet",
                    "reason": approval.reason,
                }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing withdrawal: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process withdrawal",
        )
