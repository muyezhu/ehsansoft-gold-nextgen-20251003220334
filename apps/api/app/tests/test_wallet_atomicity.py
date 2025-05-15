"""
Unit tests for wallet atomicity.

This module tests that wallet operations are atomic and that concurrent
operations don't lead to race conditions or inconsistent states.
"""

import pytest
import asyncio
import uuid
from decimal import Decimal
from datetime import datetime
from fastapi import HTTPException

from app.models.wallet import Wallet
from app.models.transaction import Transaction, TransactionStatus, TransactionType
from app.models.ledger_entry import LedgerEntry
from app.services.wallet import (
    update_wallet_balance,
    debit_wallet_with_advisory_lock,
    credit_wallet
)
from app.core.config import settings


@pytest.fixture
async def test_wallet(db):
    """Create a test wallet with initial balances."""
    wallet = Wallet(
        user_id=1,
        cash_balance=Decimal("1000.00"),
        gold_balance=Decimal("0.5"),
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(wallet)
    await db.commit()
    
    return wallet


@pytest.mark.asyncio
async def test_atomic_update_success(db, test_wallet):
    """Test that wallet updates are atomic and successful when properly executed."""
    initial_cash = test_wallet.cash_balance
    initial_gold = test_wallet.gold_balance
    
    # Create a transaction to debit cash and credit gold (buy gold)
    transaction_id = str(uuid.uuid4())
    gold_amount = Decimal("0.1")
    cash_amount = Decimal("200.00")  # Cost of 0.1g of gold
    
    # Perform the operation in a transaction
    async with db.begin():
        # Debit cash
        await debit_wallet_with_advisory_lock(
            db=db,
            user_id=test_wallet.user_id,
            amount=cash_amount,
            currency="IRT",
            transaction_id=transaction_id,
            description="Buy gold test"
        )
        
        # Credit gold
        await credit_wallet(
            db=db,
            user_id=test_wallet.user_id,
            amount=gold_amount,
            currency="GOLD",
            transaction_id=transaction_id,
            description="Buy gold test"
        )
        
        # Create transaction record
        tx = Transaction(
            id=transaction_id,
            user_id=test_wallet.user_id,
            type=TransactionType.BUY,
            amount=gold_amount,
            price=cash_amount / gold_amount,
            total=cash_amount,
            status=TransactionStatus.COMPLETED,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
            completed_at=datetime.utcnow()
        )
        db.add(tx)
    
    # Get the wallet after transaction
    await db.refresh(test_wallet)
    
    # Verify the balances changed atomically
    assert test_wallet.cash_balance == initial_cash - cash_amount
    assert test_wallet.gold_balance == initial_gold + gold_amount
    
    # Verify ledger entries
    ledger_entries = await db.execute(
        f"SELECT transaction_id, amount, currency FROM ledger_entries "
        f"WHERE transaction_id = '{transaction_id}'"
    )
    entries = ledger_entries.fetchall()
    
    # Should have two entries: one for cash debit (-200) and one for gold credit (+0.1)
    assert len(entries) == 2
    
    # Sum of ledger entries per currency should balance to zero
    cash_sum = sum(Decimal(e[1]) for e in entries if e[2] == "IRT")
    gold_sum = sum(Decimal(e[1]) for e in entries if e[2] == "GOLD")
    
    assert cash_sum == Decimal("0")  # Cash debit and corresponding system credit
    assert gold_sum == Decimal("0")  # Gold credit and corresponding system debit


@pytest.mark.asyncio
async def test_advisory_lock_prevents_race_condition(db, test_wallet):
    """Test that advisory locks prevent race conditions during concurrent operations."""
    # Create a function that simulates a slow debit operation
    async def slow_debit(amount):
        try:
            # First get advisory lock
            await debit_wallet_with_advisory_lock(
                db=db,
                user_id=test_wallet.user_id,
                amount=amount,
                currency="IRT",
                transaction_id=str(uuid.uuid4()),
                description=f"Test debit {amount}"
            )
            return True
        except HTTPException:
            return False
    
    # Simulate two concurrent debits that exceed the balance when combined
    debit1 = Decimal("700.00")
    debit2 = Decimal("600.00")
    
    # Initial balance is 1000, so both operations individually would succeed,
    # but together they would overdraw the wallet
    
    # Run the operations concurrently
    task1 = asyncio.create_task(slow_debit(debit1))
    task2 = asyncio.create_task(slow_debit(debit2))
    
    # Wait for both to complete
    result1 = await task1
    result2 = await task2
    
    # Verify results - one should succeed and one should fail
    assert (result1 and not result2) or (not result1 and result2)
    
    # Refresh wallet to get current state
    await db.refresh(test_wallet)
    
    # Verify only one transaction was applied
    if result1:
        expected_balance = Decimal("1000.00") - debit1
    else:
        expected_balance = Decimal("1000.00") - debit2
    
    assert test_wallet.cash_balance == expected_balance


@pytest.mark.asyncio
async def test_transaction_rollback_on_failure(db, test_wallet):
    """Test that if any part of a transaction fails, the entire operation is rolled back."""
    initial_cash = test_wallet.cash_balance
    initial_gold = test_wallet.gold_balance
    
    # Try to debit more cash than available
    excessive_amount = initial_cash + Decimal("500.00")
    transaction_id = str(uuid.uuid4())
    
    try:
        async with db.begin():
            # This should raise an exception due to insufficient funds
            await debit_wallet_with_advisory_lock(
                db=db,
                user_id=test_wallet.user_id,
                amount=excessive_amount,
                currency="IRT",
                transaction_id=transaction_id,
                description="Test excessive debit"
            )
            
            # This credit should never happen due to transaction rollback
            await credit_wallet(
                db=db,
                user_id=test_wallet.user_id,
                amount=Decimal("1.0"),
                currency="GOLD",
                transaction_id=transaction_id,
                description="Test credit that should roll back"
            )
    except HTTPException:
        # Expected exception
        pass
    
    # Refresh wallet
    await db.refresh(test_wallet)
    
    # Verify that balances are unchanged
    assert test_wallet.cash_balance == initial_cash
    assert test_wallet.gold_balance == initial_gold
    
    # Verify no ledger entries were created
    ledger_entries = await db.execute(
        f"SELECT COUNT(*) FROM ledger_entries WHERE transaction_id = '{transaction_id}'"
    )
    count = ledger_entries.scalar_one()
    assert count == 0 