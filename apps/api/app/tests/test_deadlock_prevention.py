"""
Tests to verify transaction handling, CHECK constraints, and FK behavior.

This test suite verifies:
1. CHECK constraints prevent negative amounts
2. DEFERRABLE INITIALLY DEFERRED foreign keys prevent deadlocks
3. Concurrent withdrawals/deposits are handled correctly
"""

import pytest
import asyncio
import uuid
from decimal import Decimal
from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from httpx import AsyncClient

from app.models.wallet import WalletTransaction, Wallet
from app.models.user import User
from app.core.config import settings
from app.core.database import get_db

# Test data
test_user_id = "test-deadlock-prevention-user"
test_user_email = "test.deadlock@example.com"
test_user_password = "TestPassword123!"


@pytest.fixture
async def test_user(db: AsyncSession):
    """Create a test user with a wallet for transaction testing."""
    # Check if user already exists
    user = await db.execute(
        "SELECT * FROM users WHERE id = :user_id",
        {"user_id": test_user_id}
    )
    user_row = user.fetchone()
    
    if not user_row:
        # Create user if doesn't exist
        await db.execute(
            """
            INSERT INTO users (id, email, hashed_password, is_active, is_verified)
            VALUES (:id, :email, :password, true, true)
            """,
            {
                "id": test_user_id,
                "email": test_user_email,
                "password": test_user_password
            }
        )
    
    # Create wallet if it doesn't exist
    wallet = await db.execute(
        "SELECT * FROM wallets WHERE user_id = :user_id AND currency = 'IRT'",
        {"user_id": test_user_id}
    )
    wallet_row = wallet.fetchone()
    
    if not wallet_row:
        # Create wallet
        wallet_id = str(uuid.uuid4())
        await db.execute(
            """
            INSERT INTO wallets (id, user_id, currency, balance, is_active, created_at, updated_at)
            VALUES (:id, :user_id, 'IRT', 1000000, true, NOW(), NOW())
            """,
            {
                "id": wallet_id,
                "user_id": test_user_id
            }
        )
    
    await db.commit()
    
    return test_user_id


@pytest.mark.asyncio
async def test_check_constraint_prevents_negative_amounts(db: AsyncSession, test_user):
    """Verify the CHECK constraint prevents negative amounts."""
    # Try to insert a transaction with negative amount
    with pytest.raises(IntegrityError) as exc_info:
        await db.execute(
            """
            INSERT INTO wallet_transactions (
                id, wallet_id, user_id, amount, currency, direction, 
                reference_id, reference_type, description, balance_after, created_at
            ) VALUES (
                :id, :wallet_id, :user_id, :amount, 'IRT', 'out',
                :ref_id, 'test', 'Test negative amount', 1000000, NOW()
            )
            """,
            {
                "id": str(uuid.uuid4()),
                "wallet_id": "test-wallet-id",
                "user_id": test_user,
                "amount": -100,  # Negative amount should be rejected
                "ref_id": str(uuid.uuid4())
            }
        )
    
    # Verify this is due to the CHECK constraint
    assert "check constraint" in str(exc_info.value).lower() or "ck_wallet_transactions_amount_positive" in str(exc_info.value).lower()


@pytest.mark.asyncio
async def test_deferred_foreign_key_allows_circular_references(db: AsyncSession, test_user):
    """
    Verify DEFERRABLE INITIALLY DEFERRED foreign keys allow circular references.
    
    This test creates a scenario where two records reference each other,
    which would cause a deadlock with traditional foreign keys.
    """
    # Get the wallet ID
    wallet_result = await db.execute(
        "SELECT id FROM wallets WHERE user_id = :user_id AND currency = 'IRT'",
        {"user_id": test_user}
    )
    wallet_id = wallet_result.scalar_one()
    
    # Start a transaction and defer constraints
    async with db.begin():
        await db.execute("SET CONSTRAINTS ALL DEFERRED")
        
        # Generate unique IDs
        tx1_id = str(uuid.uuid4())
        tx2_id = str(uuid.uuid4())
        
        # Insert first transaction that references the second (which doesn't exist yet)
        await db.execute(
            """
            INSERT INTO wallet_transactions (
                id, wallet_id, user_id, amount, currency, direction, 
                reference_id, reference_type, description, balance_after, created_at
            ) VALUES (
                :id, :wallet_id, :user_id, 100, 'IRT', 'out',
                :ref_id, 'test', 'First transaction', 1000000, NOW()
            )
            """,
            {
                "id": tx1_id,
                "wallet_id": wallet_id,
                "user_id": test_user,
                "ref_id": tx2_id  # Reference to second transaction
            }
        )
        
        # Insert second transaction that references the first
        await db.execute(
            """
            INSERT INTO wallet_transactions (
                id, wallet_id, user_id, amount, currency, direction, 
                reference_id, reference_type, description, balance_after, created_at
            ) VALUES (
                :id, :wallet_id, :user_id, 100, 'IRT', 'in',
                :ref_id, 'test', 'Second transaction', 1000100, NOW()
            )
            """,
            {
                "id": tx2_id,
                "wallet_id": wallet_id,
                "user_id": test_user,
                "ref_id": tx1_id  # Reference to first transaction
            }
        )
        
        # The transaction should commit successfully despite the circular references
    
    # Verify both transactions exist
    count_result = await db.execute(
        """
        SELECT COUNT(*) FROM wallet_transactions 
        WHERE id IN (:tx1_id, :tx2_id)
        """,
        {"tx1_id": tx1_id, "tx2_id": tx2_id}
    )
    count = count_result.scalar_one()
    assert count == 2, "Both transactions should exist after commit"


@pytest.mark.asyncio
async def test_concurrent_transactions_no_deadlock(db: AsyncSession, test_user):
    """
    Test concurrent transactions don't cause deadlocks.
    
    This simulates multiple simultaneous transactions that update
    the same wallet, which would cause deadlocks without proper handling.
    """
    # Get the wallet ID
    wallet_result = await db.execute(
        "SELECT id FROM wallets WHERE user_id = :user_id AND currency = 'IRT'",
        {"user_id": test_user}
    )
    wallet_id = wallet_result.scalar_one()
    
    async def update_wallet(amount: int) -> str:
        """Simulate a wallet update transaction."""
        # Create new database session for this task
        async with AsyncSession(db.bind) as session:
            async with session.begin():
                # Set deferred constraints
                await session.execute("SET CONSTRAINTS ALL DEFERRED")
                
                # Get advisory lock
                await session.execute(
                    "SELECT pg_advisory_xact_lock(hashtext(:user_id)::bigint)",
                    {"user_id": test_user}
                )
                
                # Update wallet
                await session.execute(
                    """
                    UPDATE wallets
                    SET balance = balance + :amount,
                        updated_at = NOW()
                    WHERE id = :wallet_id
                    """,
                    {"amount": amount, "wallet_id": wallet_id}
                )
                
                # Create transaction record
                tx_id = str(uuid.uuid4())
                await session.execute(
                    """
                    INSERT INTO wallet_transactions (
                        id, wallet_id, user_id, amount, currency, direction, 
                        description, balance_after, created_at
                    )
                    SELECT 
                        :tx_id, :wallet_id, :user_id, :amount, 'IRT',
                        CASE WHEN :amount > 0 THEN 'in' ELSE 'out' END,
                        :description, balance, NOW()
                    FROM wallets
                    WHERE id = :wallet_id
                    """,
                    {
                        "tx_id": tx_id,
                        "wallet_id": wallet_id,
                        "user_id": test_user,
                        "amount": abs(amount),
                        "description": f"Test transaction {amount}"
                    }
                )
                
                # Simulate some work
                await asyncio.sleep(0.1)
            
            return tx_id
    
    # Run concurrent transactions
    tasks = []
    for i in range(5):
        # Alternate deposits and withdrawals
        amount = 1000 if i % 2 == 0 else -1000
        tasks.append(update_wallet(amount))
    
    # Wait for all transactions to complete
    transaction_ids = await asyncio.gather(*tasks)
    
    # Verify all transactions were created
    count_result = await db.execute(
        """
        SELECT COUNT(*) FROM wallet_transactions 
        WHERE id IN :tx_ids
        """,
        {"tx_ids": tuple(transaction_ids)}
    )
    count = count_result.scalar_one()
    assert count == 5, "All 5 transactions should exist after concurrent execution"
    
    # Verify final balance is correct (should be original + 1000)
    balance_result = await db.execute(
        """
        SELECT balance FROM wallets
        WHERE id = :wallet_id
        """,
        {"wallet_id": wallet_id}
    )
    balance = balance_result.scalar_one()
    assert balance == 1001000, "Final balance should be 1,001,000 after all transactions" 