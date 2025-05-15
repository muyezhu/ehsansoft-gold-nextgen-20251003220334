"""
Withdrawal Consumer Worker

This module processes withdrawal requests from Redis queue.
It verifies the withdrawal, processes it through banking APIs,
and updates the withdrawal status and wallet balances.
"""

import asyncio
import json
import logging
import sys
import traceback
from datetime import datetime
from decimal import Decimal
from typing import Dict, Optional

import httpx
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.future import select
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.redis import get_redis_client
from app.models.wallet import WalletTransaction, TransactionStatus, Wallet, TransactionDirection
from app.models.user import User
from app.models.banking import BankAccount
from app.services.ledger import post_entry, AccountType
from app.services.notification import send_notification
from app.routers.withdraw import WITHDRAWAL_QUEUE, RedisChannel

# Configure logger
logger = logging.getLogger(__name__)
handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s'))
logger.addHandler(handler)
logger.setLevel(logging.INFO)

# Create database engine and session
engine = create_async_engine(settings.DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Timeout settings
PROCESSING_TIMEOUT = 60  # seconds
POLL_INTERVAL = 5  # seconds

async def get_db_session() -> AsyncSession:
    """Get a database session."""
    async with async_session() as session:
        yield session

async def process_withdrawal(withdrawal_data: Dict, db: AsyncSession) -> bool:
    """
    Process a withdrawal request.
    
    Args:
        withdrawal_data: The withdrawal data from Redis
        db: Database session
        
    Returns:
        True if successful, False if failed
    """
    logger.info(f"Processing withdrawal {withdrawal_data['id']}")
    
    try:
        # Get withdrawal transaction
        transaction_id = withdrawal_data["id"]
        result = await db.execute(
            select(WalletTransaction).where(WalletTransaction.id == transaction_id)
        )
        transaction = result.scalar_one_or_none()
        
        if not transaction:
            logger.error(f"Withdrawal transaction {transaction_id} not found")
            return False
        
        # Get user
        result = await db.execute(
            select(User).where(User.id == int(withdrawal_data["user_id"]))
        )
        user = result.scalar_one_or_none()
        
        if not user:
            logger.error(f"User {withdrawal_data['user_id']} not found")
            return False
        
        # Check that the transaction is still in pending status
        if transaction.status != TransactionStatus.PENDING:
            logger.warning(f"Transaction {transaction_id} is not pending (status: {transaction.status})")
            return False
        
        # Call banking API to initiate the transfer
        transfer_success, transfer_details = await initiate_bank_transfer(
            amount=Decimal(withdrawal_data["net_amount"]),
            destination=withdrawal_data["destination_address"],
            description=withdrawal_data.get("note", "Withdrawal"),
            currency=withdrawal_data["currency"],
            user_name=f"{user.first_name} {user.last_name}",
            reference_id=transaction_id
        )
        
        if transfer_success:
            # Update transaction status to COMPLETED
            transaction.status = TransactionStatus.COMPLETED
            transaction.completed_at = datetime.utcnow()
            transaction.reference_data = json.dumps(transfer_details)
            
            # Move funds from pending to external
            await post_entry(
                db=db,
                transaction_id=f"{transaction_id}-complete",
                from_account=AccountType.WITHDRAWAL_PENDING,
                to_account=AccountType.EXTERNAL,
                amount=float(withdrawal_data["net_amount"]),
                currency=withdrawal_data["currency"],
                description=f"Completed withdrawal {transaction_id}"
            )
            
            # Send notification to user
            await send_notification(
                user_id=withdrawal_data["user_id"],
                title="Withdrawal Completed",
                message=f"Your withdrawal of {withdrawal_data['net_amount']} {withdrawal_data['currency']} has been processed.",
                data={
                    "transaction_id": transaction_id,
                    "type": "withdrawal",
                    "status": "completed"
                }
            )
            
            # Publish event to system events channel
            redis_client = await get_redis_client()
            await redis_client.publish(
                RedisChannel.SYSTEM_EVENTS,
                json.dumps({
                    "event": "withdrawal_completed",
                    "transaction_id": transaction_id,
                    "timestamp": datetime.utcnow().isoformat()
                })
            )
            
            await db.commit()
            logger.info(f"Withdrawal {transaction_id} completed successfully")
            return True
        else:
            # Update transaction status to FAILED
            transaction.status = TransactionStatus.FAILED
            transaction.error_message = "Failed to process bank transfer"
            transaction.reference_data = json.dumps(transfer_details)
            
            # Return funds to user wallet
            
            # First, get the wallet
            result = await db.execute(
                select(Wallet).where(
                    Wallet.user_id == int(withdrawal_data["user_id"]),
                    Wallet.currency == withdrawal_data["currency"]
                )
            )
            wallet = result.scalar_one_or_none()
            
            if wallet:
                # Update wallet balance (only return the net amount, not the fee)
                wallet.balance += float(withdrawal_data["net_amount"])
                
                # Create reversal transaction
                reversal_transaction = WalletTransaction(
                    id=f"{transaction_id}-reversal",
                    wallet_id=wallet.id,
                    user_id=withdrawal_data["user_id"],
                    amount=float(withdrawal_data["net_amount"]),
                    currency=withdrawal_data["currency"],
                    direction=TransactionDirection.IN,
                    reference_id=transaction_id,
                    reference_type="withdrawal_reversal",
                    description=f"Reversal of failed withdrawal {transaction_id}",
                    balance_after=wallet.balance
                )
                db.add(reversal_transaction)
                
                # Move funds from pending back to user wallet
                await post_entry(
                    db=db,
                    transaction_id=f"{transaction_id}-reversal",
                    from_account=AccountType.WITHDRAWAL_PENDING,
                    to_account=AccountType.USER_WALLET,
                    amount=float(withdrawal_data["net_amount"]),
                    currency=withdrawal_data["currency"],
                    description=f"Reversal of failed withdrawal {transaction_id}"
                )
            
            # Send notification to user
            await send_notification(
                user_id=withdrawal_data["user_id"],
                title="Withdrawal Failed",
                message=f"Your withdrawal of {withdrawal_data['net_amount']} {withdrawal_data['currency']} has failed. The amount has been returned to your wallet.",
                data={
                    "transaction_id": transaction_id,
                    "type": "withdrawal",
                    "status": "failed"
                }
            )
            
            # Publish event to system events channel
            redis_client = await get_redis_client()
            await redis_client.publish(
                RedisChannel.SYSTEM_EVENTS,
                json.dumps({
                    "event": "withdrawal_failed",
                    "transaction_id": transaction_id,
                    "timestamp": datetime.utcnow().isoformat()
                })
            )
            
            await db.commit()
            logger.warning(f"Withdrawal {transaction_id} failed, funds returned to wallet")
            return False
            
    except Exception as e:
        logger.error(f"Error processing withdrawal {withdrawal_data['id']}: {str(e)}")
        logger.error(traceback.format_exc())
        await db.rollback()
        return False

async def initiate_bank_transfer(
    amount: Decimal,
    destination: str,
    description: str,
    currency: str,
    user_name: str,
    reference_id: str
) -> tuple[bool, Dict]:
    """
    Initiate a bank transfer through the banking API.
    
    In a production environment, this would call the actual banking API.
    For now, it's a mock implementation that succeeds most of the time.
    
    Args:
        amount: The amount to transfer
        destination: The destination bank account
        description: The transfer description
        currency: The currency code
        user_name: The user's name
        reference_id: The reference ID for the transfer
        
    Returns:
        Tuple of (success, transfer_details)
    """
    try:
        logger.info(f"Initiating bank transfer: {amount} {currency} to {destination}")
        
        # In a real implementation, call the banking API
        # This is a mock implementation that succeeds 95% of the time
        
        # Simulate a banking API call delay
        await asyncio.sleep(2)
        
        # Randomly fail 5% of transfers (for testing)
        import random
        if random.random() < 0.05:
            logger.warning(f"Simulated banking API failure for {reference_id}")
            return False, {
                "success": False,
                "error": "Bank rejected the transfer request",
                "error_code": "BANK_REJECTED",
                "reference_id": reference_id
            }
        
        # Return success response
        return True, {
            "success": True,
            "transfer_id": f"BANK-{datetime.utcnow().strftime('%Y%m%d')}-{reference_id[:8]}",
            "amount": str(amount),
            "currency": currency,
            "destination": destination,
            "description": description,
            "user_name": user_name,
            "reference_id": reference_id,
            "timestamp": datetime.utcnow().isoformat(),
            "estimated_completion": "1-2 business days" if currency == "IRT" else "10-30 minutes"
        }
        
    except Exception as e:
        logger.error(f"Error in bank transfer API: {str(e)}")
        logger.error(traceback.format_exc())
        return False, {
            "success": False,
            "error": str(e),
            "error_code": "API_ERROR",
            "reference_id": reference_id
        }

async def process_queue():
    """Process withdrawals from the Redis queue."""
    redis_client = await get_redis_client()
    
    logger.info(f"Starting withdrawal processor for queue {WITHDRAWAL_QUEUE}")
    
    while True:
        try:
            # Get the next withdrawal from the queue (blocking with 5s timeout)
            # Using BRPOP for reliable queue processing (last in, first out)
            result = await redis_client.brpop(WITHDRAWAL_QUEUE, timeout=POLL_INTERVAL)
            
            if result is None:
                # No withdrawal in queue, continue polling
                continue
            
            # result is a tuple of (queue_name, data)
            _, data = result
            withdrawal_data = json.loads(data)
            
            logger.info(f"Got withdrawal from queue: {withdrawal_data['id']}")
            
            # Process with database session
            async with async_session() as db:
                # Process with timeout to avoid hanging
                try:
                    # Process the withdrawal
                    await asyncio.wait_for(
                        process_withdrawal(withdrawal_data, db),
                        timeout=PROCESSING_TIMEOUT
                    )
                except asyncio.TimeoutError:
                    logger.error(f"Timeout processing withdrawal {withdrawal_data['id']}")
                    # Requeue the withdrawal for later processing
                    await redis_client.lpush(WITHDRAWAL_QUEUE, data)
        
        except Exception as e:
            logger.error(f"Error in withdrawal processor: {str(e)}")
            logger.error(traceback.format_exc())
            await asyncio.sleep(POLL_INTERVAL)  # Wait before retrying

async def main():
    """Main entry point for the worker."""
    try:
        # Initialize the database
        from app.db.init_db import init_db
        await init_db()
        
        # Start processing the queue
        await process_queue()
    except Exception as e:
        logger.error(f"Fatal error: {str(e)}")
        logger.error(traceback.format_exc())
        sys.exit(1)

if __name__ == "__main__":
    # Run the main function
    asyncio.run(main()) 