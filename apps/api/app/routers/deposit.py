"""
Payment deposit API that integrates with payment providers (e.g., Zarinpal).

This module handles:
1. Creating pending deposits
2. Initiating payment via a payment gateway
3. Processing payment callbacks
4. Crediting user wallets after successful payments
"""

from fastapi import APIRouter, Depends, HTTPException, Request, BackgroundTasks, status
from fastapi.responses import RedirectResponse
from typing import Dict, Optional, List
from pydantic import BaseModel, Field, condecimal, validator
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import uuid4
from decimal import Decimal
import json
import logging
import httpx
import time
from datetime import datetime

from app.db.session import get_db
from app.models.wallet import Wallet, WalletTransaction, TransactionType, TransactionStatus
from app.models.user import User
from app.services.auth import get_current_user
from app.services.wallet import update_wallet_balance, get_wallet_balance
from app.services.ledger import post_entry, AccountType
from app.core.config import settings
from app.core.failure_handling import (
    with_circuit_breaker,
    with_retry,
    RetryStrategy,
    external_request,
    ExternalAPIError,
    FailureType
)

# Configure logger
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/deposits", tags=["deposits"])

# Zarinpal API endpoints (use sandbox for testing)
ZARINPAL_API_URL = settings.ZARINPAL_API_URL or "https://sandbox.zarinpal.com/pg/rest/WebGate"
ZARINPAL_MERCHANT_ID = settings.ZARINPAL_MERCHANT_ID or "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
ZARINPAL_CALLBACK_URL = settings.ZARINPAL_CALLBACK_URL or "http://localhost:3000/api/callback/zarinpal"

class DepositRequest(BaseModel):
    """Request to create a new deposit."""
    amount: condecimal(ge=10000, decimal_places=0) = Field(..., description="Amount in IRT (min 10,000 IRT)")
    description: Optional[str] = Field(None, description="Optional description for the transaction")
    return_url: Optional[str] = Field(None, description="URL to redirect after payment (optional)")
    
    @validator('amount')
    def amount_must_be_positive(cls, v):
        """Validate that amount is positive."""
        if v <= 0:
            raise ValueError('Amount must be positive')
        return v
    
class DepositResponse(BaseModel):
    """Response containing deposit details and payment URL."""
    transaction_id: str
    amount: Decimal
    status: str
    payment_url: str
    created_at: str

class DepositHistoryResponse(BaseModel):
    """Response containing deposit history."""
    transactions: List[Dict]
    total_count: int

class PaymentCallbackResponse(BaseModel):
    """Response for payment callbacks."""
    success: bool
    transaction_id: Optional[str] = None
    message: str
    redirect_url: Optional[str] = None

@with_retry(
    retry_strategy=RetryStrategy.EXPONENTIAL_JITTER,
    max_attempts=3,
    initial_delay=1.0
)
@with_circuit_breaker(
    name="zarinpal_payment",
    failure_threshold=3,
    recovery_timeout=60.0
)
async def create_zarinpal_payment(amount: int, description: str, callback_url: str) -> Dict:
    """
    Create a payment request with Zarinpal with circuit breaker and retry protection.
    
    Args:
        amount: Amount in IRT
        description: Payment description
        callback_url: URL to redirect after payment
        
    Returns:
        Dict containing authority code and status
        
    Raises:
        ExternalAPIError: If payment creation fails
    """
    try:
        response = await external_request(
            method="POST",
            url=f"{ZARINPAL_API_URL}/PaymentRequest.json",
            service_name="zarinpal",
            json_data={
                "MerchantID": ZARINPAL_MERCHANT_ID,
                "Amount": amount,
                "Description": description,
                "CallbackURL": callback_url,
                "Metadata": {"mobile": "", "email": ""}
            },
            timeout=10.0
        )
        
        data = response.json()
        logger.info(f"Zarinpal payment request response: {data}")
        
        if data.get("Status") == 100:
            # Success
            return {
                "success": True,
                "authority": data.get("Authority"),
                "payment_url": f"https://sandbox.zarinpal.com/pg/StartPay/{data.get('Authority')}"
            }
        else:
            error_code = data.get("Status")
            error_message = f"Payment gateway error: {error_code}"
            logger.error(f"Zarinpal payment request failed: {data}")
            
            raise ExternalAPIError(
                message=error_message,
                service="zarinpal",
                failure_type=FailureType.UNEXPECTED_RESPONSE,
                status_code=error_code,
                response=data
            )
    except ExternalAPIError:
        # Re-raise ExternalAPIError instances
        raise
    except Exception as e:
        logger.error(f"Error creating Zarinpal payment: {str(e)}")
        raise ExternalAPIError(
            message="Failed to connect to payment gateway",
            service="zarinpal",
            failure_type=FailureType.UNKNOWN,
            original_error=e
        )

@with_retry(
    retry_strategy=RetryStrategy.EXPONENTIAL_JITTER,
    max_attempts=3,
    initial_delay=1.0
)
@with_circuit_breaker(
    name="zarinpal_verification",
    failure_threshold=3,
    recovery_timeout=60.0
)
async def verify_zarinpal_payment(authority: str, amount: int) -> Dict:
    """
    Verify a Zarinpal payment with circuit breaker and retry protection.
    
    Args:
        authority: Zarinpal authority code
        amount: Payment amount
        
    Returns:
        Dict containing verification result
        
    Raises:
        ExternalAPIError: If verification fails
    """
    try:
        response = await external_request(
            method="POST",
            url=f"{ZARINPAL_API_URL}/PaymentVerification.json",
            service_name="zarinpal_verification",
            json_data={
                "MerchantID": ZARINPAL_MERCHANT_ID,
                "Authority": authority,
                "Amount": amount
            },
            timeout=10.0
        )
        
        data = response.json()
        logger.info(f"Zarinpal payment verification response: {data}")
        
        if data.get("Status") == 100:
            # Payment successful
            return {
                "success": True,
                "ref_id": data.get("RefID")
            }
        else:
            error_code = data.get("Status")
            error_message = f"Payment verification failed: {error_code}"
            logger.error(f"Zarinpal payment verification failed: {data}")
            
            raise ExternalAPIError(
                message=error_message,
                service="zarinpal_verification",
                failure_type=FailureType.UNEXPECTED_RESPONSE,
                status_code=error_code,
                response=data
            )
    except ExternalAPIError:
        # Re-raise ExternalAPIError instances
        raise
    except Exception as e:
        logger.error(f"Error verifying Zarinpal payment: {str(e)}")
        raise ExternalAPIError(
            message="Failed to verify payment",
            service="zarinpal_verification",
            failure_type=FailureType.UNKNOWN,
            original_error=e
        )

@router.post("", response_model=DepositResponse)
async def create_deposit(
    request: DepositRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new deposit and initiate a payment.
    
    This endpoint:
    1. Creates a pending transaction record
    2. Initiates a payment with Zarinpal
    3. Returns the payment URL
    
    The user should be redirected to the payment URL to complete the payment.
    After payment, they will be redirected back to our callback URL.
    """
    # Generate a unique transaction ID
    transaction_id = str(uuid4())
    
    # Default description if not provided
    description = request.description or f"Deposit {request.amount} IRT to wallet"
    
    try:
        # Start database transaction with proper isolation level
        # Use READ COMMITTED to avoid locking issues while still ensuring consistency
        async with db.begin():
            # Set transaction options
            await db.execute("""
            SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
            """)
            
            # Enable deferred constraints for this transaction
            # This allows us to insert related records in any order
            await db.execute("""
            SET CONSTRAINTS ALL DEFERRED;
            """)
            
            # Check if user has a wallet for IRT
            result = await db.execute("""
            SELECT * FROM wallets
            WHERE user_id = :user_id AND currency = 'IRT'
            """, {"user_id": current_user.id})
            
            wallet = result.fetchone()
            
            # Create wallet if it doesn't exist
            if not wallet:
                logger.info(f"Creating new IRT wallet for user {current_user.id}")
                await db.execute("""
                INSERT INTO wallets (id, user_id, currency, balance, is_active, created_at, updated_at)
                VALUES (:id, :user_id, :currency, :balance, :is_active, :created_at, :updated_at)
                """, {
                    "id": str(uuid4()),
                    "user_id": current_user.id,
                    "currency": "IRT",
                    "balance": 0,
                    "is_active": True,
                    "created_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow()
                })
            
            # Create pending transaction record
            await db.execute("""
            INSERT INTO wallet_transactions (
                id, user_id, type, amount, currency, status, 
                description, metadata, created_at, updated_at
            ) VALUES (
                :id, :user_id, :type, :amount, :currency, :status,
                :description, :metadata, :created_at, :updated_at
            )
            """, {
                "id": transaction_id,
                "user_id": current_user.id,
                "type": TransactionType.DEPOSIT,
                "amount": request.amount,
                "currency": "IRT",
                "status": TransactionStatus.PENDING,
                "description": description,
                "metadata": json.dumps({
                    "created_at": datetime.utcnow().isoformat(),
                    "payment_method": "zarinpal",
                }),
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            })
            
            # Generate custom callback URL with transaction ID
            callback_url = request.return_url or f"{ZARINPAL_CALLBACK_URL}?transaction_id={transaction_id}"
            
            # Create payment with Zarinpal
            payment_result = await create_zarinpal_payment(
                amount=int(request.amount),
                description=description,
                callback_url=callback_url
            )
            
            if not payment_result["success"]:
                # If payment creation failed, mark transaction as failed
                transaction = await db.get(WalletTransaction, transaction_id)
                transaction.status = TransactionStatus.FAILED
                transaction.error_message = payment_result.get("error_message", "Payment gateway error")
                await transaction.save(db=db)
                
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=transaction.error_message
                )
            
            # Update transaction with payment details
            transaction.payment_reference = payment_result["authority"]
            transaction.payment_url = payment_result["payment_url"]
            await transaction.save(db=db)
            
            # Create audit log entry for deposit initiation
            await db.execute("""
            INSERT INTO audit_logs (
                id, timestamp, user_id, action, resource_type, resource_id, 
                description, ip_address, metadata
            ) VALUES (
                :id, NOW(), :user_id, 'DEPOSIT_INITIATED', 'wallet_transaction', :tx_id,
                :description, :ip_address, :metadata
            )
            """, {
                "id": str(uuid4()),
                "user_id": current_user.id,
                "tx_id": transaction_id,
                "description": f"User initiated deposit of {request.amount} IRT",
                "ip_address": None,  # Would normally come from request
                "metadata": json.dumps({
                    "amount": str(request.amount),
                    "payment_method": "zarinpal"
                })
            })
            
            # Transaction will be committed at the end of this block
            
        # Return successful response
        return DepositResponse(
            transaction_id=transaction_id,
            amount=request.amount,
            status=transaction.status,
            payment_url=transaction.payment_url,
            created_at=transaction.created_at.isoformat()
        )
    
    except ExternalAPIError as e:
        # Handle errors from payment gateway
        transaction = await db.get(WalletTransaction, transaction_id)
        transaction.status = TransactionStatus.FAILED
        transaction.error_message = str(e)
        await transaction.save(db=db)
        
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Payment gateway error: {str(e)}"
        )
    except Exception as e:
        # Handle unexpected errors
        logger.error(f"Error creating deposit: {str(e)}", exc_info=True)
        
        # Mark transaction as failed if it exists
        if transaction:
            transaction.status = TransactionStatus.FAILED
            transaction.error_message = "Internal server error"
            await transaction.save(db=db)
        
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create deposit"
        )

@router.get("/callback/zarinpal", response_model=PaymentCallbackResponse)
async def zarinpal_callback(
    request: Request,
    background_tasks: BackgroundTasks,
    authority: str = None,
    status: str = None,
    transaction_id: str = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Handle Zarinpal payment callbacks.
    
    This endpoint:
    1. Verifies the payment with Zarinpal
    2. Updates the transaction status
    3. Credits the user's wallet if payment was successful
    4. Redirects the user to an appropriate page
    """
    # Check required parameters
    if not authority or not transaction_id:
        return PaymentCallbackResponse(
            success=False,
            message="Missing required parameters",
            redirect_url="/funds/deposit?status=failed&reason=invalid-params"
        )
    
    try:
        # Find the transaction
        async with db.begin():
            transaction = await db.get(WalletTransaction, transaction_id)
            
            if not transaction:
                logger.error(f"Transaction {transaction_id} not found")
                return PaymentCallbackResponse(
                    success=False,
                    message="Transaction not found",
                    redirect_url="/funds/deposit?status=failed&reason=transaction-not-found"
                )
            
            # Check if already processed
            if transaction.status != TransactionStatus.PENDING:
                logger.warning(f"Transaction {transaction_id} already processed: {transaction.status}")
                # Determine redirect URL based on status
                redirect_url = (
                    "/funds/deposit?status=success" 
                    if transaction.status == TransactionStatus.COMPLETED 
                    else f"/funds/deposit?status=failed&reason={transaction.status.lower()}"
                )
                return PaymentCallbackResponse(
                    success=transaction.status == TransactionStatus.COMPLETED,
                    transaction_id=transaction_id,
                    message=f"Transaction already processed: {transaction.status}",
                    redirect_url=redirect_url
                )
            
            # Verify payment with Zarinpal
            verification_result = await verify_zarinpal_payment(
                authority=authority,
                amount=int(transaction.amount)
            )
            
            # Update transaction with verification result
            transaction.metadata.update({
                "verification_result": verification_result,
                "verified_at": datetime.utcnow().isoformat()
            })
            
            if verification_result["success"]:
                # Payment successful - update transaction
                transaction.status = TransactionStatus.COMPLETED
                transaction.reference_id = verification_result["ref_id"]
                transaction.completed_at = datetime.utcnow()
                
                # Get user ID from transaction
                user_id = transaction.user_id
                
                # Credit the user's wallet
                wallet = await update_wallet_balance(
                    user_id=user_id,
                    currency="IRT",
                    amount=transaction.amount,
                    operation="add",
                    db=db
                )
                
                # Create ledger entries for double-entry bookkeeping
                await post_entry(
                    db=db,
                    debit_account=f"{AccountType.USER_WALLET}:{user_id}:IRT",
                    credit_account=AccountType.PLATFORM_WALLET,
                    amount=Decimal(str(transaction.amount)),
                    transaction_id=transaction_id,
                    user_id=user_id,
                    description=f"Deposit of {transaction.amount} IRT"
                )
                
                # Return success response
                return PaymentCallbackResponse(
                    success=True,
                    transaction_id=transaction_id,
                    message="Payment successful",
                    redirect_url=f"/funds/deposit?status=success&transaction_id={transaction_id}"
                )
            else:
                # Payment failed
                transaction.status = TransactionStatus.FAILED
                transaction.metadata.update({
                    "error_code": verification_result.get("error_code"),
                    "error_message": verification_result.get("error_message")
                })
                
                # Return failure response
                return PaymentCallbackResponse(
                    success=False,
                    transaction_id=transaction_id,
                    message=verification_result.get("error_message", "Payment failed"),
                    redirect_url=f"/funds/deposit?status=failed&reason=payment-failed&transaction_id={transaction_id}"
                )
    
    except Exception as e:
        logger.error(f"Error processing payment callback: {str(e)}")
        return PaymentCallbackResponse(
            success=False,
            message="An error occurred while processing the payment",
            redirect_url="/funds/deposit?status=failed&reason=server-error"
        )

@router.get("/{transaction_id}", response_model=Dict)
async def get_deposit_status(
    transaction_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get the status of a deposit transaction.
    
    This endpoint allows users to check the status of their deposit.
    """
    try:
        # Get transaction
        result = await db.execute("""
        SELECT * FROM wallet_transactions
        WHERE id = :transaction_id AND user_id = :user_id AND type = 'deposit'
        """, {
            "transaction_id": transaction_id,
            "user_id": current_user.id
        })
        
        transaction = result.fetchone()
        
        if not transaction:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transaction not found"
            )
        
        # Parse metadata
        metadata = json.loads(transaction.metadata) if transaction.metadata else {}
        
        # Return transaction details
        return {
            "transaction_id": transaction.id,
            "amount": str(transaction.amount),
            "currency": transaction.currency,
            "status": transaction.status,
            "created_at": transaction.created_at.isoformat(),
            "completed_at": transaction.completed_at.isoformat() if transaction.completed_at else None,
            "description": transaction.description,
            "reference_id": transaction.reference_id,
            "payment_url": metadata.get("payment_url")
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting deposit status: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get deposit status"
        )

@router.get("", response_model=DepositHistoryResponse)
async def get_deposit_history(
    limit: int = 10,
    offset: int = 0,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get the deposit transaction history for the current user.
    
    This endpoint allows users to view their deposit history with pagination and filtering.
    """
    try:
        # Build SQL query
        query = """
        SELECT * FROM wallet_transactions
        WHERE user_id = :user_id AND type = 'deposit'
        """
        
        count_query = """
        SELECT COUNT(*) FROM wallet_transactions
        WHERE user_id = :user_id AND type = 'deposit'
        """
        
        params = {"user_id": current_user.id}
        
        # Add status filter if provided
        if status:
            query += " AND status = :status"
            count_query += " AND status = :status"
            params["status"] = status
        
        # Add ordering and pagination
        query += " ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
        params["limit"] = limit
        params["offset"] = offset
        
        # Execute queries
        result = await db.execute(query, params)
        count_result = await db.execute(count_query, {"user_id": current_user.id, "status": status} if status else {"user_id": current_user.id})
        
        transactions = result.fetchall()
        total_count = count_result.scalar()
        
        # Format transaction results
        transaction_list = []
        for tx in transactions:
            metadata = json.loads(tx.metadata) if tx.metadata else {}
            transaction_list.append({
                "transaction_id": tx.id,
                "amount": str(tx.amount),
                "currency": tx.currency,
                "status": tx.status,
                "created_at": tx.created_at.isoformat(),
                "completed_at": tx.completed_at.isoformat() if tx.completed_at else None,
                "description": tx.description,
                "reference_id": tx.reference_id,
                "payment_url": metadata.get("payment_url")
            })
        
        return {
            "transactions": transaction_list,
            "total_count": total_count
        }
    
    except Exception as e:
        logger.error(f"Error getting deposit history: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get deposit history"
        )

# Add this new endpoint
class TransactionStatusResponse(BaseModel):
    """Response model for transaction status."""
    transaction_id: str
    status: str
    amount: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    payment_method: Optional[str] = None
    reference_id: Optional[str] = None
    error_message: Optional[str] = None

@router.get("/status/{transaction_id}", response_model=TransactionStatusResponse)
async def get_transaction_status(
    transaction_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get the status of a specific transaction by ID.
    
    Args:
        transaction_id: The ID of the transaction to check
        
    Returns:
        Transaction status details
        
    Raises:
        HTTPException: If transaction not found or not allowed for the current user
    """
    # Find the transaction
    transaction = await db.get(WalletTransaction, transaction_id)
    
    if not transaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found"
        )
    
    # Check if the transaction belongs to the current user
    if str(transaction.user_id) != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Transaction belongs to another user"
        )
    
    # Handle different transaction types
    payment_method = None
    reference_id = None
    error_message = None
    
    if transaction.metadata:
        # Extract payment method if available
        payment_method = transaction.metadata.get("payment_method", "Unknown")
        
        # Extract reference ID if available
        reference_id = transaction.metadata.get("reference_id") or transaction.reference_id
        
        # Extract error message if available (for failed transactions)
        if transaction.status == TransactionStatus.FAILED:
            error_message = transaction.metadata.get("error_message", "Transaction failed")
    
    # Return transaction status and details
    return TransactionStatusResponse(
        transaction_id=transaction.id,
        status=transaction.status.value,
        amount=str(transaction.amount),
        created_at=transaction.created_at.isoformat() if transaction.created_at else None,
        updated_at=transaction.updated_at.isoformat() if transaction.updated_at else None,
        payment_method=payment_method,
        reference_id=reference_id,
        error_message=error_message
    ) 