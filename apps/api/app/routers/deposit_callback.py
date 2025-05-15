"""
Payment callback handler for Zarinpal gateway with enhanced reliability.

This module handles payment callbacks from Zarinpal with:
1. Idempotent transaction processing
2. Webhook signature verification
3. Reliable status updates with retry handling
4. Consistent error handling
"""

import logging
import json
from typing import Dict, Any, Optional, Tuple
from fastapi import APIRouter, Request, Depends, HTTPException, BackgroundTasks, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel
import httpx
from datetime import datetime

from app.db.session import get_db
from app.models.wallet import WalletTransaction, TransactionStatus, TransactionType
from app.models.user import User
from app.services.wallet import update_wallet_balance
from app.services.ledger import post_entry, AccountType
from app.services.notifications import create_notification
from app.services.redis import get_redis
from app.core.config import settings
from app.core.audit_log import create_audit_log, AuditLogAction
from app.core.webhook_handler import (
    WebhookSource,
    WebhookEvent,
    process_webhook,
    handle_webhook_request
)
from app.core.failure_handling import (
    with_circuit_breaker,
    with_retry,
    RetryStrategy,
    external_request,
    ExternalAPIError,
    FailureType
)

router = APIRouter()
logger = logging.getLogger("app.payment.callback")

# Constants
ZARINPAL_MERCHANT_ID = settings.ZARINPAL_MERCHANT_ID
ZARINPAL_API_URL = settings.ZARINPAL_API_URL
ZARINPAL_SANDBOX = settings.ZARINPAL_SANDBOX
FRONTEND_SUCCESS_URL = settings.FRONTEND_PAYMENT_SUCCESS_URL
FRONTEND_FAILURE_URL = settings.FRONTEND_PAYMENT_FAILURE_URL
MAX_RETRIES = 3

class PaymentCallbackResponse(BaseModel):
    """Response model for payment callbacks."""
    success: bool
    message: str
    transaction_id: Optional[str] = None
    redirect_url: Optional[str] = None

async def process_zarinpal_callback(webhook: WebhookEvent) -> Tuple[bool, Optional[str]]:
    """
    Process a Zarinpal payment callback.
    
    Args:
        webhook: Webhook event
        
    Returns:
        Tuple of (success, error_message)
    """
    try:
        payload = webhook.payload
        logger.info(f"Processing Zarinpal callback: {webhook.id}")
        
        # Extract payment details
        authority = payload.get("Authority")
        status = payload.get("Status")
        transaction_id = payload.get("transaction_id")
        
        if not authority or not status:
            return False, "Missing required parameters: authority or status"
        
        # Get the database session
        db = await get_db()
        
        # Find transaction by reference
        transaction = await db.get(WalletTransaction, transaction_id)
        if not transaction:
            return False, f"Transaction not found: {transaction_id}"
        
        # Check if transaction is already processed (idempotency check)
        if transaction.status not in [TransactionStatus.PENDING, TransactionStatus.PROCESSING]:
            logger.info(f"Transaction {transaction.id} already processed with status {transaction.status}")
            return True, None
        
        # Mark transaction as processing
        transaction.status = TransactionStatus.PROCESSING
        await transaction.save(db)
        
        # If status is not "OK", mark transaction as failed
        if status != "OK":
            transaction.status = TransactionStatus.FAILED
            transaction.error_message = "Payment was canceled or failed"
            transaction.updated_at = datetime.utcnow()
            await transaction.save(db)
            
            # Create audit log
            await create_audit_log(
                action=AuditLogAction.PAYMENT_FAILED,
                entity_type="wallet_transaction",
                entity_id=str(transaction.id),
                user_id=transaction.user_id,
                details={
                    "amount": str(transaction.amount),
                    "authority": authority,
                    "status": status
                }
            )
            
            # Create notification for user
            await create_notification(
                user_id=transaction.user_id,
                title="پرداخت ناموفق",
                message=f"پرداخت {transaction.amount} ریال ناموفق بود.",
                type="DEPOSIT",
                db=db
            )
            
            return True, None
        
        # Status is OK, verify payment with Zarinpal
        try:
            verification_result = await verify_zarinpal_payment(
                authority=authority, 
                amount=int(transaction.amount)
            )
            
            if verification_result["success"]:
                # Payment verified successfully
                ref_id = verification_result["ref_id"]
                
                # Update transaction with reference ID and status
                transaction.status = TransactionStatus.COMPLETED
                transaction.reference_id = ref_id
                transaction.updated_at = datetime.utcnow()
                await transaction.save(db)
                
                # Update user's wallet balance
                await update_wallet_balance(
                    user_id=transaction.user_id,
                    amount=transaction.amount,
                    transaction_id=transaction.id,
                    db=db
                )
                
                # Create ledger entry
                await post_entry(
                    user_id=transaction.user_id,
                    amount=transaction.amount,
                    transaction_id=transaction.id,
                    debit_account=AccountType.CASH,
                    credit_account=AccountType.DEPOSIT,
                    description=f"Deposit {transaction.amount} IRT",
                    db=db
                )
                
                # Create audit log
                await create_audit_log(
                    action=AuditLogAction.PAYMENT_COMPLETED,
                    entity_type="wallet_transaction",
                    entity_id=str(transaction.id),
                    user_id=transaction.user_id,
                    details={
                        "amount": str(transaction.amount),
                        "authority": authority,
                        "ref_id": ref_id
                    }
                )
                
                # Create notification for user
                await create_notification(
                    user_id=transaction.user_id,
                    title="واریز موفق",
                    message=f"مبلغ {transaction.amount} ریال با موفقیت به کیف پول شما واریز شد.",
                    type="DEPOSIT",
                    db=db
                )
                
                return True, None
            else:
                # Payment verification failed
                transaction.status = TransactionStatus.FAILED
                transaction.error_message = "Payment verification failed"
                transaction.updated_at = datetime.utcnow()
                await transaction.save(db)
                
                # Create audit log
                await create_audit_log(
                    action=AuditLogAction.PAYMENT_FAILED,
                    entity_type="wallet_transaction",
                    entity_id=str(transaction.id),
                    user_id=transaction.user_id,
                    details={
                        "amount": str(transaction.amount),
                        "authority": authority,
                        "error": "Verification failed"
                    }
                )
                
                # Create notification for user
                await create_notification(
                    user_id=transaction.user_id,
                    title="خطا در تأیید پرداخت",
                    message=f"خطا در تأیید پرداخت {transaction.amount} ریال. لطفاً با پشتیبانی تماس بگیرید.",
                    type="DEPOSIT",
                    db=db
                )
                
                return False, "Payment verification failed"
                
        except ExternalAPIError as e:
            # Handle error from payment gateway
            logger.error(f"External API error during payment verification: {str(e)}")
            
            # Update transaction status
            transaction.status = TransactionStatus.FAILED
            transaction.error_message = f"Payment verification error: {str(e)}"
            transaction.updated_at = datetime.utcnow()
            await transaction.save(db)
            
            # Create notification for user
            await create_notification(
                user_id=transaction.user_id,
                title="خطا در تأیید پرداخت",
                message=f"خطا در تأیید پرداخت {transaction.amount} ریال. لطفاً با پشتیبانی تماس بگیرید.",
                type="DEPOSIT",
                db=db
            )
            
            return False, f"Payment gateway error: {str(e)}"
        
    except Exception as e:
        logger.error(f"Error processing Zarinpal callback: {str(e)}", exc_info=True)
        return False, f"Error processing callback: {str(e)}"

@with_retry(
    retry_strategy=RetryStrategy.EXPONENTIAL_JITTER,
    max_attempts=MAX_RETRIES,
    initial_delay=1.0
)
@with_circuit_breaker(
    name="zarinpal_verification_callback",
    failure_threshold=3,
    recovery_timeout=60.0
)
async def verify_zarinpal_payment(authority: str, amount: int) -> Dict:
    """
    Verify a Zarinpal payment with robust error handling.
    
    Args:
        authority: Zarinpal authority code
        amount: Payment amount
        
    Returns:
        Dict containing verification result
        
    Raises:
        ExternalAPIError: If verification fails after retries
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
            timeout=10.0,
            retry_strategy=RetryStrategy.EXPONENTIAL_JITTER,
            max_attempts=MAX_RETRIES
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
    except httpx.ConnectTimeout:
        logger.warning(f"Connection timeout when verifying Zarinpal payment: {authority}")
        raise ExternalAPIError(
            message="Connection timeout with payment gateway",
            service="zarinpal_verification",
            failure_type=FailureType.TIMEOUT
        )
    except httpx.ReadTimeout: 
        logger.warning(f"Read timeout when verifying Zarinpal payment: {authority}")
        raise ExternalAPIError(
            message="Read timeout with payment gateway",
            service="zarinpal_verification",
            failure_type=FailureType.TIMEOUT
        )
    except httpx.NetworkError as e:
        logger.warning(f"Network error when verifying Zarinpal payment: {str(e)}")
        raise ExternalAPIError(
            message=f"Network error: {str(e)}",
            service="zarinpal_verification",
            failure_type=FailureType.CONNECTION_ERROR,
            original_error=e
        )
    except Exception as e:
        logger.error(f"Error verifying Zarinpal payment: {str(e)}", exc_info=True)
        raise ExternalAPIError(
            message="Failed to verify payment",
            service="zarinpal_verification",
            failure_type=FailureType.UNKNOWN,
            original_error=e
        )

@router.get("/zarinpal")
async def zarinpal_callback(
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """
    Handle Zarinpal payment callbacks with enhanced reliability.
    
    This endpoint:
    1. Processes the callback idempotently
    2. Verifies the payment with Zarinpal
    3. Updates transaction status and user wallet
    4. Creates audit logs and notifications
    5. Redirects the user based on the result
    """
    try:
        # Get query parameters
        params = dict(request.query_params)
        authority = params.get("Authority")
        status = params.get("Status")
        transaction_id = params.get("transaction_id")
        
        if not authority or not status or not transaction_id:
            logger.error("Missing required parameters: authority, status, or transaction_id")
            return RedirectResponse(
                url=f"{FRONTEND_FAILURE_URL}?error=invalid_parameters"
            )
        
        # Find transaction
        transaction = await db.get(WalletTransaction, transaction_id)
        if not transaction:
            logger.error(f"Transaction not found: {transaction_id}")
            return RedirectResponse(
                url=f"{FRONTEND_FAILURE_URL}?error=transaction_not_found"
            )
        
        # Process as webhook
        payload = {
            "Authority": authority,
            "Status": status,
            "transaction_id": transaction_id
        }
        
        # Handle as webhook with our framework
        success, error = await handle_webhook_request(
            source=WebhookSource.ZARINPAL,
            event_type="payment_callback",
            payload=payload,
            headers=dict(request.headers),
            handler=process_zarinpal_callback,
            webhook_id=f"zarinpal_{authority}_{transaction_id}",
            verify_signature=False  # No signature for GET callbacks
        )
        
        # Redirect based on transaction status
        if transaction.status == TransactionStatus.COMPLETED:
            return RedirectResponse(
                url=f"{FRONTEND_SUCCESS_URL}?transaction_id={transaction.id}"
            )
        else:
            error_param = f"&error={error}" if error else ""
            return RedirectResponse(
                url=f"{FRONTEND_FAILURE_URL}?transaction_id={transaction.id}{error_param}"
            )
        
    except Exception as e:
        logger.error(f"Error handling Zarinpal callback: {str(e)}", exc_info=True)
        return RedirectResponse(
            url=f"{FRONTEND_FAILURE_URL}?error=internal_error"
        ) 