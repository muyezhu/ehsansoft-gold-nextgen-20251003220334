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
from typing import Dict, Optional
from pydantic import BaseModel, Field, condecimal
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
from app.services.wallet import update_wallet_balance
from app.services.ledger import post_entry, AccountType
from app.core.config import settings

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
    
class DepositResponse(BaseModel):
    """Response containing deposit details and payment URL."""
    transaction_id: str
    amount: Decimal
    status: str
    payment_url: str
    created_at: str

class PaymentCallbackResponse(BaseModel):
    """Response for payment callbacks."""
    success: bool
    transaction_id: Optional[str] = None
    message: str
    redirect_url: Optional[str] = None

async def create_zarinpal_payment(amount: int, description: str, callback_url: str) -> Dict:
    """
    Create a payment request with Zarinpal.
    
    Args:
        amount: Amount in IRT
        description: Payment description
        callback_url: URL to redirect after payment
        
    Returns:
        Dict containing authority code and status
        
    Raises:
        HTTPException: If payment creation fails
    """
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                f"{ZARINPAL_API_URL}/PaymentRequest.json",
                json={
                    "MerchantID": ZARINPAL_MERCHANT_ID,
                    "Amount": amount,
                    "Description": description,
                    "CallbackURL": callback_url,
                    "Metadata": {"mobile": "", "email": ""}
                }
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
                logger.error(f"Zarinpal payment request failed: {data}")
                return {
                    "success": False,
                    "error_code": data.get("Status"),
                    "error_message": f"Payment gateway error: {data.get('Status')}"
                }
    except Exception as e:
        logger.error(f"Error creating Zarinpal payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to connect to payment gateway"
        )

async def verify_zarinpal_payment(authority: str, amount: int) -> Dict:
    """
    Verify a Zarinpal payment.
    
    Args:
        authority: Zarinpal authority code
        amount: Payment amount
        
    Returns:
        Dict containing verification result
        
    Raises:
        HTTPException: If verification fails
    """
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                f"{ZARINPAL_API_URL}/PaymentVerification.json",
                json={
                    "MerchantID": ZARINPAL_MERCHANT_ID,
                    "Authority": authority,
                    "Amount": amount
                }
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
                logger.error(f"Zarinpal payment verification failed: {data}")
                return {
                    "success": False,
                    "error_code": data.get("Status"),
                    "error_message": f"Payment verification failed: {data.get('Status')}"
                }
    except Exception as e:
        logger.error(f"Error verifying Zarinpal payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to verify payment"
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
        # Start database transaction
        async with db.begin():
            # Create pending transaction record
            transaction = WalletTransaction(
                id=transaction_id,
                user_id=str(current_user.id),
                type=TransactionType.DEPOSIT,
                amount=float(request.amount),
                currency="IRT",
                status=TransactionStatus.PENDING,
                description=description,
                metadata={
                    "created_at": datetime.utcnow().isoformat(),
                    "payment_method": "zarinpal",
                }
            )
            db.add(transaction)
            
            # Generate custom callback URL with transaction ID
            callback_url = request.return_url or f"{ZARINPAL_CALLBACK_URL}?transaction_id={transaction_id}"
            
            # Create payment with Zarinpal
            payment_result = await create_zarinpal_payment(
                amount=int(request.amount),
                description=description,
                callback_url=callback_url
            )
            
            if not payment_result["success"]:
                # Payment creation failed
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=payment_result.get("error_message", "Failed to create payment")
                )
            
            # Update transaction with payment details
            transaction.reference_id = payment_result["authority"]
            transaction.metadata.update({
                "authority": payment_result["authority"],
                "payment_url": payment_result["payment_url"]
            })
        
        # Return successful response
        return DepositResponse(
            transaction_id=transaction_id,
            amount=request.amount,
            status="pending",
            payment_url=payment_result["payment_url"],
            created_at=datetime.utcnow().isoformat()
        )
    
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        logger.error(f"Error creating deposit: {str(e)}")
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
                    amount=float(transaction.amount),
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
        transaction = await db.get(WalletTransaction, transaction_id)
        
        if not transaction:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transaction not found"
            )
        
        # Check if transaction belongs to user
        if str(transaction.user_id) != str(current_user.id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to view this transaction"
            )
        
        # Return transaction details
        return {
            "transaction_id": transaction.id,
            "amount": transaction.amount,
            "currency": transaction.currency,
            "status": transaction.status,
            "created_at": transaction.created_at.isoformat(),
            "completed_at": transaction.completed_at.isoformat() if transaction.completed_at else None,
            "description": transaction.description,
            "reference_id": transaction.reference_id,
            "payment_url": transaction.metadata.get("payment_url") if transaction.metadata else None
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting deposit status: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get deposit status"
        ) 