"""
Integration tests for payment gateway (Zarinpal) flow.

These tests cover the complete payment flow from deposit creation
to callback processing, with mocked Zarinpal API responses.
"""

import json
import pytest
import httpx
from decimal import Decimal
from unittest.mock import patch, AsyncMock, MagicMock
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime

from app.core.config import settings
from app.models.wallet import WalletTransaction, TransactionStatus
from app.models.user import User
from app.services.redis import Redis
from app.services.wallet import get_wallet_balance
from app.main import app

# Test client
client = TestClient(app)

# Mock data
MOCK_USER = {
    "id": "user-123",
    "email": "user@example.com",
    "phone_number": "+989121234567"
}

MOCK_DEPOSIT = {
    "amount": 100000,  # 100,000 IRT
    "description": "Test deposit"
}

MOCK_ZARINPAL_RESPONSE = {
    "Status": 100,
    "Authority": "A00000000000000000000000000000123456"
}

MOCK_ZARINPAL_VERIFICATION_SUCCESS = {
    "Status": 100,
    "RefID": "12345678"
}

MOCK_ZARINPAL_VERIFICATION_FAILURE = {
    "Status": -11,
    "RefID": ""
}

MOCK_TRANSACTION = {
    "id": "tx-123456",
    "user_id": MOCK_USER["id"],
    "amount": Decimal(MOCK_DEPOSIT["amount"]),
    "status": TransactionStatus.PENDING,
    "authority": MOCK_ZARINPAL_RESPONSE["Authority"],
    "type": "DEPOSIT",
    "currency": "IRT",
    "created_at": datetime.utcnow(),
    "updated_at": datetime.utcnow()
}

@pytest.fixture
def mock_zarinpal_api():
    """Mock the Zarinpal API requests."""
    with patch("httpx.AsyncClient.post") as mock:
        mock_response = AsyncMock()
        mock_response.status_code = 200
        mock_response.json.return_value = MOCK_ZARINPAL_RESPONSE
        mock.return_value = mock_response
        yield mock

@pytest.fixture
def mock_zarinpal_verification_success():
    """Mock successful Zarinpal verification."""
    with patch("httpx.AsyncClient.post") as mock:
        mock_response = AsyncMock()
        mock_response.status_code = 200
        mock_response.json.return_value = MOCK_ZARINPAL_VERIFICATION_SUCCESS
        mock.return_value = mock_response
        yield mock

@pytest.fixture
def mock_zarinpal_verification_failure():
    """Mock failed Zarinpal verification."""
    with patch("httpx.AsyncClient.post") as mock:
        mock_response = AsyncMock()
        mock_response.status_code = 200
        mock_response.json.return_value = MOCK_ZARINPAL_VERIFICATION_FAILURE
        mock.return_value = mock_response
        yield mock

@pytest.fixture
def mock_user():
    """Mock the user fetching function."""
    with patch("app.services.auth.get_current_user") as mock:
        mock_user = MagicMock()
        mock_user.id = MOCK_USER["id"]
        mock_user.email = MOCK_USER["email"]
        mock_user.phone_number = MOCK_USER["phone_number"]
        
        mock.return_value = mock_user
        yield mock

@pytest.fixture
def mock_wallet_transaction():
    """Mock the WalletTransaction model."""
    with patch("app.models.wallet.WalletTransaction") as mock:
        mock_tx = AsyncMock()
        for key, value in MOCK_TRANSACTION.items():
            setattr(mock_tx, key, value)
        
        mock_tx.save = AsyncMock()
        mock.return_value = mock_tx
        mock.create = AsyncMock(return_value=mock_tx)
        mock.get = AsyncMock(return_value=mock_tx)
        mock.get_by_authority = AsyncMock(return_value=mock_tx)
        
        yield mock

@pytest.fixture
def mock_redis():
    """Mock the Redis client."""
    with patch("app.services.redis.Redis") as mock:
        redis_instance = AsyncMock()
        redis_instance.get.return_value = None  # Not processed
        redis_instance.set = AsyncMock()
        
        mock.return_value = redis_instance
        yield redis_instance

@pytest.fixture
def mock_wallet_update():
    """Mock the wallet update function."""
    with patch("app.services.wallet.update_wallet_balance") as mock:
        mock.return_value = True
        yield mock

@pytest.fixture
def mock_ledger_entry():
    """Mock the ledger entry creation."""
    with patch("app.services.ledger.post_entry") as mock:
        mock.return_value = True
        yield mock

@pytest.mark.asyncio
async def test_create_deposit(mock_user, mock_wallet_transaction, mock_zarinpal_api):
    """Test the deposit creation endpoint."""
    response = client.post(
        "/deposits",
        json=MOCK_DEPOSIT,
        headers={"Authorization": "Bearer fake-token"}
    )
    
    assert response.status_code == 200
    data = response.json()
    assert "transaction_id" in data
    assert "payment_url" in data
    assert data["amount"] == MOCK_DEPOSIT["amount"]
    assert data["status"] == "PENDING"
    assert "StartPay" in data["payment_url"]
    
    # Verify Zarinpal API was called
    mock_zarinpal_api.assert_called_once()
    
    # Verify transaction was created
    mock_wallet_transaction.create.assert_called_once()

@pytest.mark.asyncio
async def test_zarinpal_callback_success(
    mock_wallet_transaction, 
    mock_zarinpal_verification_success,
    mock_redis,
    mock_wallet_update,
    mock_ledger_entry
):
    """Test successful Zarinpal callback processing."""
    response = client.get(
        "/callback/zarinpal",
        params={
            "authority": MOCK_TRANSACTION["authority"],
            "status": "OK"
        }
    )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] == True
    assert data["transaction_id"] == MOCK_TRANSACTION["id"]
    assert "success" in data["redirect_url"]
    
    # Verify transaction retrieval
    mock_wallet_transaction.get_by_authority.assert_called_once_with(
        authority=MOCK_TRANSACTION["authority"], 
        db=None  # The mock won't pass a real DB
    )
    
    # Verify idempotency check
    mock_redis.get.assert_called_once()
    mock_redis.set.assert_called_once()
    
    # Verify verification API was called
    mock_zarinpal_verification_success.assert_called_once()
    
    # Verify wallet was updated
    mock_wallet_update.assert_called_once()
    
    # Verify ledger entries were created
    mock_ledger_entry.assert_called_once()

@pytest.mark.asyncio
async def test_zarinpal_callback_failure(
    mock_wallet_transaction, 
    mock_redis
):
    """Test failed Zarinpal callback processing."""
    response = client.get(
        "/callback/zarinpal",
        params={
            "authority": MOCK_TRANSACTION["authority"],
            "status": "NOK"
        }
    )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] == False
    assert data["transaction_id"] == MOCK_TRANSACTION["id"]
    assert "failed" in data["redirect_url"]
    
    # Verify transaction retrieval
    mock_wallet_transaction.get_by_authority.assert_called_once()
    
    # Verify transaction status was updated to FAILED
    assert mock_wallet_transaction.return_value.status == TransactionStatus.FAILED
    mock_wallet_transaction.return_value.save.assert_called_once()

@pytest.mark.asyncio
async def test_zarinpal_callback_verification_failure(
    mock_wallet_transaction, 
    mock_zarinpal_verification_failure,
    mock_redis
):
    """Test Zarinpal callback with failed verification."""
    response = client.get(
        "/callback/zarinpal",
        params={
            "authority": MOCK_TRANSACTION["authority"],
            "status": "OK"
        }
    )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] == False
    assert data["transaction_id"] == MOCK_TRANSACTION["id"]
    assert "failed" in data["redirect_url"]
    
    # Verify transaction was updated to FAILED
    assert mock_wallet_transaction.return_value.status == TransactionStatus.FAILED
    mock_wallet_transaction.return_value.save.assert_called_once()

@pytest.mark.asyncio
async def test_zarinpal_callback_duplicate(
    mock_wallet_transaction, 
    mock_redis
):
    """Test handling of duplicate Zarinpal callbacks."""
    # Set mock Redis to return a value (already processed)
    mock_redis.get.return_value = "1"
    
    # Set transaction to completed
    mock_wallet_transaction.return_value.status = TransactionStatus.COMPLETED
    
    response = client.get(
        "/callback/zarinpal",
        params={
            "authority": MOCK_TRANSACTION["authority"],
            "status": "OK"
        }
    )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] == True
    assert "already processed" in data["message"].lower()
    
    # Verify idempotency check prevented duplicate processing
    mock_redis.get.assert_called_once()
    mock_wallet_transaction.return_value.save.assert_not_called()

@pytest.mark.asyncio
async def test_get_deposit_history(mock_user, mock_wallet_transaction):
    """Test the deposit history endpoint."""
    # Setup mock to return a list of transactions
    mock_wallet_transaction.find_by_user_and_type = AsyncMock(
        return_value=([MOCK_TRANSACTION], 1)
    )
    
    response = client.get(
        "/deposits",
        headers={"Authorization": "Bearer fake-token"}
    )
    
    assert response.status_code == 200
    data = response.json()
    assert "transactions" in data
    assert "total_count" in data
    assert data["total_count"] == 1
    assert len(data["transactions"]) == 1
    assert data["transactions"][0]["id"] == MOCK_TRANSACTION["id"]

@pytest.mark.asyncio
async def test_get_deposit_status(mock_user, mock_wallet_transaction):
    """Test the deposit status endpoint."""
    response = client.get(
        f"/deposits/{MOCK_TRANSACTION['id']}",
        headers={"Authorization": "Bearer fake-token"}
    )
    
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == MOCK_TRANSACTION["id"]
    assert data["status"] == MOCK_TRANSACTION["status"]
    assert data["amount"] == str(MOCK_TRANSACTION["amount"])

@pytest.mark.asyncio
async def test_invalid_deposit_amount():
    """Test validation for invalid deposit amount."""
    response = client.post(
        "/deposits",
        json={"amount": -100},
        headers={"Authorization": "Bearer fake-token"}
    )
    
    assert response.status_code == 422  # Validation error
    data = response.json()
    assert "amount" in str(data["detail"]).lower()

@pytest.mark.asyncio
async def test_transaction_not_found():
    """Test handling of non-existent transaction."""
    with patch("app.models.wallet.WalletTransaction.get_by_authority") as mock:
        mock.return_value = None
        
        response = client.get(
            "/callback/zarinpal",
            params={
                "authority": "non-existent",
                "status": "OK"
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == False
        assert "not found" in data["message"].lower() 