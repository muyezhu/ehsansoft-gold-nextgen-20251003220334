"""
Test script to verify wallet user_id migration.

This script checks that Wallet.user_id has been properly converted to Integer
and verifies that wallet retrieval and updates work correctly.
"""

import os
import sys
import asyncio
import logging
from datetime import datetime
from decimal import Decimal
from sqlalchemy import text, inspect
from sqlalchemy.ext.asyncio import AsyncSession

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Add app directory to path to import app modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import get_db, get_db_connection
from app.models.wallet import Wallet, WalletTransaction
from app.models.user import User


async def verify_schema():
    """Verify that Wallet.user_id is now an Integer"""
    async with get_db() as db:
        # Get inspector to check column types
        inspector = inspect(db.bind)
        
        # Check users.id type
        users_columns = inspector.get_columns('users')
        user_id_column = next((col for col in users_columns if col['name'] == 'id'), None)
        
        if not user_id_column:
            logger.error("Could not find id column in users table")
            return False
        
        # Check wallets.user_id type
        wallets_columns = inspector.get_columns('wallets')
        wallet_user_id_column = next((col for col in wallets_columns if col['name'] == 'user_id'), None)
        
        if not wallet_user_id_column:
            logger.error("Could not find user_id column in wallets table")
            return False
        
        # Verify types
        logger.info(f"users.id type: {user_id_column['type']}")
        logger.info(f"wallets.user_id type: {wallet_user_id_column['type']}")
        
        # Both should be INTEGER type
        users_id_type_ok = 'INTEGER' in str(user_id_column['type']).upper()
        wallets_user_id_type_ok = 'INTEGER' in str(wallet_user_id_column['type']).upper()
        
        if not users_id_type_ok:
            logger.error("users.id is not of type INTEGER")
        
        if not wallets_user_id_type_ok:
            logger.error("wallets.user_id is not of type INTEGER")
        
        return users_id_type_ok and wallets_user_id_type_ok


async def verify_data_access():
    """Verify that we can access wallet data with the new ID types"""
    async with get_db() as db:
        # Get a user
        user = await db.query(User).limit(1).first()
        
        if not user:
            logger.info("No users found, creating a test user...")
            # Create a test user if none exists
            user = User(
                email="test@example.com",
                auth0_id="auth0|test123",
                full_name="Test User",
                is_active=True
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)
        
        logger.info(f"Testing with user: {user.id} ({type(user.id)})")
        
        # Check if user has a wallet
        wallet = await db.query(Wallet).filter(Wallet.user_id == user.id).first()
        
        if not wallet:
            logger.info("Creating a wallet for the user...")
            # Create a test wallet
            wallet = Wallet(
                id=f"wallet_{user.id}",
                user_id=user.id,
                currency="IRT",
                balance=Decimal("1000.0"),
                is_active=True
            )
            db.add(wallet)
            await db.commit()
            await db.refresh(wallet)
        
        logger.info(f"Retrieved wallet: {wallet.id}, user_id={wallet.user_id} ({type(wallet.user_id)})")
        
        # Verify wallet can be updated
        wallet.balance = wallet.balance + Decimal("100.0")
        await db.commit()
        await db.refresh(wallet)
        
        logger.info(f"Updated wallet balance: {wallet.balance}")
        
        return True


async def verify_wallet_transaction():
    """Verify that wallet transactions can be created and retrieved"""
    async with get_db() as db:
        # Get a wallet
        wallet = await db.query(Wallet).limit(1).first()
        
        if not wallet:
            logger.error("No wallets found to test transactions")
            return False
        
        # Create a transaction
        transaction = WalletTransaction(
            id=f"tx_{datetime.now().timestamp()}",
            wallet_id=wallet.id,
            user_id=wallet.user_id,
            amount=Decimal("50.0"),
            currency=wallet.currency,
            direction="in",
            description="Test transaction",
            balance_after=wallet.balance
        )
        
        db.add(transaction)
        await db.commit()
        
        # Retrieve transaction
        tx = await db.query(WalletTransaction).filter(WalletTransaction.id == transaction.id).first()
        
        if not tx:
            logger.error("Failed to retrieve created transaction")
            return False
        
        logger.info(f"Created and retrieved transaction: {tx.id}, user_id={tx.user_id} ({type(tx.user_id)})")
        
        return True


async def run_tests():
    """Run all verification tests"""
    
    # Test 1: Verify schema has correct types
    logger.info("Test 1: Verifying schema types...")
    schema_ok = await verify_schema()
    
    if not schema_ok:
        logger.error("Schema verification failed")
        return False
    
    logger.info("Schema verification successful ✓")
    
    # Test 2: Verify data access
    logger.info("Test 2: Verifying data access...")
    data_access_ok = await verify_data_access()
    
    if not data_access_ok:
        logger.error("Data access verification failed")
        return False
    
    logger.info("Data access verification successful ✓")
    
    # Test 3: Verify wallet transactions
    logger.info("Test 3: Verifying wallet transactions...")
    transactions_ok = await verify_wallet_transaction()
    
    if not transactions_ok:
        logger.error("Wallet transaction verification failed")
        return False
    
    logger.info("Wallet transaction verification successful ✓")
    
    logger.info("All tests passed! ✓")
    return True


if __name__ == "__main__":
    try:
        result = asyncio.run(run_tests())
        if not result:
            sys.exit(1)
    except Exception as e:
        logger.error(f"Test failed with error: {e}")
        sys.exit(1) 