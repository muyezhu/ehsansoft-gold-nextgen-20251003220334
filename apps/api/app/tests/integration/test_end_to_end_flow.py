"""
Integration test for the complete user flow: signup → KYC → deposit → buy → withdraw.

This test uses the TestClient to simulate a complete end-to-end user flow, 
verifying that the final balances match expectations after all operations.
"""

import pytest
import asyncio
import uuid
from decimal import Decimal
from httpx import AsyncClient
from datetime import datetime, timedelta

from app.models.user import User
from app.models.wallet import Wallet
from app.models.kyc_verification import KYCVerification, KYCStatus
from app.models.order import Order, OrderStatus, OrderType
from app.models.transaction import Transaction, TransactionStatus, TransactionType
from app.models.ledger_entry import LedgerEntry
from app.core.config import settings


@pytest.mark.asyncio
async def test_complete_user_flow(client: AsyncClient, app, db):
    """
    Test a complete user flow:
    1. User signs up
    2. Completes KYC verification
    3. Deposits funds
    4. Buys gold
    5. Withdraws remaining funds
    
    Verifies that the final balances match expectations.
    """
    # --- 1. USER SIGNUP ---
    user_data = {
        "phone": "+989123456789",
        "full_name": "Test User",
        "email": "test_flow@example.com"
    }
    
    signup_response = await client.post("/auth/register", json=user_data)
    assert signup_response.status_code == 200
    signup_data = signup_response.json()
    
    user_id = signup_data["user"]["id"]
    token = signup_data["access_token"]
    auth_headers = {"Authorization": f"Bearer {token}"}
    
    # Verify OTP (mock for test)
    verify_data = {
        "phone": user_data["phone"],
        "code": "123456"  # Test verification code
    }
    verify_response = await client.post("/auth/verify-otp", json=verify_data)
    assert verify_response.status_code == 200
    
    # Update token with verified status
    token = verify_response.json()["access_token"]
    auth_headers = {"Authorization": f"Bearer {token}"}
    
    # --- 2. KYC VERIFICATION ---
    # Submit KYC (mock the SumSub webhook callback)
    kyc_verification = KYCVerification(
        user_id=user_id,
        status=KYCStatus.APPROVED,
        provider_id=str(uuid.uuid4()),
        details={
            "firstName": user_data["full_name"].split()[0],
            "lastName": user_data["full_name"].split()[-1],
            "dateOfBirth": "1990-01-01"
        },
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(kyc_verification)
    await db.commit()
    
    # Verify KYC status
    kyc_status_response = await client.get("/api/kyc/status", headers=auth_headers)
    assert kyc_status_response.status_code == 200
    assert kyc_status_response.json()["status"] == "APPROVED"
    
    # --- 3. DEPOSIT FUNDS ---
    deposit_amount = Decimal("1000.00")  # 1000 IRR
    
    # Start deposit (mock payment gateway)
    deposit_data = {
        "amount": float(deposit_amount),
        "currency": "IRT",
        "payment_method": "ZARINPAL"
    }
    
    deposit_response = await client.post("/api/deposit/initiate", json=deposit_data, headers=auth_headers)
    assert deposit_response.status_code == 200
    deposit_info = deposit_response.json()
    
    # Mock successful callback from payment gateway
    callback_data = {
        "authority": deposit_info["authority"],
        "status": "OK",
        "reference_id": "mock_payment_ref_123"
    }
    
    callback_response = await client.get(
        f"/api/deposit/callback?Authority={callback_data['authority']}&Status={callback_data['status']}",
        headers=auth_headers
    )
    assert callback_response.status_code == 200
    
    # Verify wallet balance after deposit
    wallet_response = await client.get("/api/wallet/balance", headers=auth_headers)
    assert wallet_response.status_code == 200
    wallet_data = wallet_response.json()
    assert Decimal(wallet_data["cash_balance"]) == deposit_amount
    assert Decimal(wallet_data["gold_balance"]) == Decimal("0")
    
    # --- 4. BUY GOLD ---
    # Get current gold price (mock price for test)
    price_response = await client.get("/api/price")
    assert price_response.status_code == 200
    gold_price = Decimal(price_response.json()["price"]["gold"]["buy"])
    
    gold_amount = Decimal("0.5")  # Buy 0.5g of gold
    buy_total = gold_amount * gold_price
    
    # Create buy order
    buy_data = {
        "amount": float(gold_amount),
        "type": "BUY",
        "price": float(gold_price)
    }
    
    buy_response = await client.post("/api/orders", json=buy_data, headers=auth_headers)
    assert buy_response.status_code == 200
    order_id = buy_response.json()["id"]
    
    # Verify order status
    order_response = await client.get(f"/api/orders/{order_id}", headers=auth_headers)
    assert order_response.status_code == 200
    assert order_response.json()["status"] == "COMPLETED"
    
    # Verify wallet balances after purchase
    wallet_response = await client.get("/api/wallet/balance", headers=auth_headers)
    assert wallet_response.status_code == 200
    wallet_data = wallet_response.json()
    
    expected_cash_balance = deposit_amount - buy_total
    expected_gold_balance = gold_amount
    
    # Allow for small decimal differences due to rounding
    assert abs(Decimal(wallet_data["cash_balance"]) - expected_cash_balance) < Decimal("0.0001")
    assert abs(Decimal(wallet_data["gold_balance"]) - expected_gold_balance) < Decimal("0.0001")
    
    # --- 5. WITHDRAW FUNDS ---
    withdraw_amount = Decimal("400.00")  # Withdraw 400 IRR
    
    withdraw_data = {
        "amount": float(withdraw_amount),
        "bank_account": {
            "iban": "IR000000000000000000000000",
            "account_holder": user_data["full_name"]
        }
    }
    
    withdraw_response = await client.post("/api/withdraw", json=withdraw_data, headers=auth_headers)
    assert withdraw_response.status_code == 200
    withdrawal_id = withdraw_response.json()["id"]
    
    # Mock successful withdrawal processing (worker would do this)
    withdrawal = await db.get(Transaction, withdrawal_id)
    withdrawal.status = TransactionStatus.COMPLETED
    withdrawal.completed_at = datetime.utcnow()
    await db.commit()
    
    # Verify final wallet balances
    wallet_response = await client.get("/api/wallet/balance", headers=auth_headers)
    assert wallet_response.status_code == 200
    final_wallet = wallet_response.json()
    
    # Calculate expected final balances:
    # - Initial deposit: 1000 IRR
    # - Gold purchase: -0.5g * gold_price IRR
    # - Withdrawal: -400 IRR
    # - Gold balance: 0.5g
    final_expected_cash = deposit_amount - buy_total - withdraw_amount
    
    # Allow for small decimal differences
    assert abs(Decimal(final_wallet["cash_balance"]) - final_expected_cash) < Decimal("0.0001")
    assert abs(Decimal(final_wallet["gold_balance"]) - expected_gold_balance) < Decimal("0.0001")
    
    # Verify ledger balance (double-entry accounting)
    ledger_query = await db.execute(
        f"SELECT SUM(amount) FROM ledger_entries WHERE user_id = {user_id} AND currency = 'IRT'"
    )
    ledger_balance = ledger_query.scalar_one()
    assert ledger_balance == Decimal("0")  # All entries should sum to zero
    
    # Verify transaction counts and statuses
    transactions_query = await db.execute(
        f"SELECT type, COUNT(*) FROM transactions WHERE user_id = {user_id} GROUP BY type"
    )
    transaction_counts = {type_: count for type_, count in transactions_query.all()}
    
    assert transaction_counts.get(TransactionType.DEPOSIT, 0) == 1
    assert transaction_counts.get(TransactionType.BUY, 0) == 1
    assert transaction_counts.get(TransactionType.WITHDRAW, 0) == 1
    
    # Final assertions to verify database state matches wallet balance
    wallet = await db.get(Wallet, user_id)
    assert abs(wallet.cash_balance - final_expected_cash) < Decimal("0.0001")
    assert abs(wallet.gold_balance - expected_gold_balance) < Decimal("0.0001") 