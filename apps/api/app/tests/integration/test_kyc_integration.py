"""
Integration tests for KYC verification flow with SumSub.

These tests cover the complete KYC verification flow from token generation
to webhook processing, with mocked SumSub API responses.
"""

import json
import base64
import hmac
import hashlib
import pytest
import httpx
from unittest.mock import patch, AsyncMock, MagicMock
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.kyc import KYCVerificationStatus
from app.models.user import User
from app.services.kyc import sign_request, make_sumsub_request
from app.main import app

# Test client
client = TestClient(app)

# Mock data
MOCK_USER = {
    "id": "user-123",
    "email": "user@example.com",
    "phone_number": "+989121234567",
    "has_completed_kyc": False,
    "kyc_level": 0
}

MOCK_APPLICANT = {
    "id": "applicant-123",
    "externalUserId": "user-123",
    "inspectionId": "inspection-123",
    "status": "pending"
}

MOCK_KYC_TOKEN = {
    "token": "token-123",
    "userId": "user-123",
    "levelName": "basic-kyc"
}

# Mock webhook payload
MOCK_WEBHOOK_PAYLOAD = {
    "type": "applicantReviewed",
    "applicantId": "applicant-123",
    "externalUserId": "user-123",
    "reviewStatus": "completed",
    "reviewResult": {
        "reviewAnswer": "GREEN",
        "label": "APPROVED",
        "rejectLabels": [],
        "reviewRejectType": None
    },
    "createdAt": "2023-08-15T12:30:45.123Z",
    "sandbox": True
}

# Helper functions
def create_mock_signature(payload):
    """Create a mock SumSub webhook signature for testing."""
    payload_bytes = json.dumps(payload).encode('utf-8')
    secret = settings.SUMSUB_SECRET_KEY.encode('utf-8')
    signature = base64.b64encode(
        hmac.new(
            secret,
            payload_bytes,
            hashlib.sha256
        ).digest()
    ).decode('utf-8')
    
    return signature

@pytest.fixture
def mock_sumsub_api():
    """Mock the SumSub API requests."""
    with patch("app.services.kyc.make_sumsub_request") as mock:
        mock.return_value = MOCK_APPLICANT
        yield mock

@pytest.fixture
def mock_user():
    """Mock the user fetching function."""
    with patch("app.models.user.User.get") as mock:
        mock_user = MagicMock()
        mock_user.id = MOCK_USER["id"]
        mock_user.email = MOCK_USER["email"]
        mock_user.phone_number = MOCK_USER["phone_number"]
        mock_user.has_completed_kyc = MOCK_USER["has_completed_kyc"]
        mock_user.kyc_level = MOCK_USER["kyc_level"]
        mock_user.save = AsyncMock()
        
        mock.return_value = mock_user
        yield mock

@pytest.fixture
def mock_auth():
    """Mock the authentication process."""
    with patch("app.auth.dependencies.get_user_id_from_token") as mock:
        mock.return_value = MOCK_USER["id"]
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

@pytest.mark.asyncio
async def test_kyc_status_endpoint(mock_auth, mock_user):
    """Test the KYC status endpoint."""
    response = client.get(
        "/kyc/status",
        headers={"Authorization": "Bearer fake-token"}
    )
    
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "is_verified" in data
    assert data["is_verified"] == MOCK_USER["has_completed_kyc"]

@pytest.mark.asyncio
async def test_generate_token(mock_auth, mock_user, mock_sumsub_api):
    """Test the token generation endpoint."""
    response = client.post(
        "/kyc/token",
        json={"level_name": "basic-kyc"},
        headers={"Authorization": "Bearer fake-token"}
    )
    
    assert response.status_code == 200
    data = response.json()
    assert "token" in data
    assert "expires_at" in data
    assert data["user_id"] == MOCK_USER["id"]
    assert data["level_name"] == "basic-kyc"
    
    # Verify SumSub API was called
    mock_sumsub_api.assert_called_once()

@pytest.mark.asyncio
async def test_webhook_processing(mock_user, mock_redis):
    """Test the SumSub webhook processing."""
    payload = MOCK_WEBHOOK_PAYLOAD
    signature = create_mock_signature(payload)
    
    with patch("app.routers.kyc_webhook.update_verification_status") as mock_update:
        mock_update.return_value = None
        
        response = client.post(
            "/kyc/webhook",
            json=payload,
            headers={"X-Sumsub-Signature": signature}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "success"
        
        # Verify idempotency check
        assert mock_redis.get.called
        assert mock_redis.set.called
        
        # Verify verification status was updated
        mock_update.assert_called_once()

@pytest.mark.asyncio
async def test_webhook_duplicate_processing(mock_user, mock_redis):
    """Test handling of duplicate webhook events."""
    payload = MOCK_WEBHOOK_PAYLOAD
    signature = create_mock_signature(payload)
    
    # Set mock Redis to return a value (already processed)
    mock_redis.get.return_value = "1"
    
    with patch("app.routers.kyc_webhook.update_verification_status") as mock_update:
        response = client.post(
            "/kyc/webhook",
            json=payload,
            headers={"X-Sumsub-Signature": signature}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "webhook already processed" in data["message"].lower()
        
        # Verify update was not called (idempotency worked)
        mock_update.assert_not_called()

@pytest.mark.asyncio
async def test_invalid_webhook_signature():
    """Test rejection of invalid webhook signatures."""
    payload = MOCK_WEBHOOK_PAYLOAD
    response = client.post(
        "/kyc/webhook",
        json=payload,
        headers={"X-Sumsub-Signature": "invalid-signature"}
    )
    
    assert response.status_code == 401
    data = response.json()
    assert "invalid signature" in data["detail"].lower()

@pytest.mark.asyncio
async def test_sign_request():
    """Test the request signing function."""
    method = "POST"
    url = "https://api.sumsub.com/resources/applicants"
    ts = "1628779045"
    body = json.dumps({"key": "value"}).encode('utf-8')
    
    signature = await sign_request(method, url, ts, body)
    
    # Verify signature is non-empty string (actual value depends on secret key)
    assert isinstance(signature, str)
    assert len(signature) > 0

@pytest.mark.asyncio
async def test_make_sumsub_request_success():
    """Test the SumSub API request function with successful response."""
    method = "GET"
    url = "/resources/applicants/123"
    expected_response = {"id": "123", "status": "pending"}
    
    with patch("httpx.AsyncClient") as mock_client:
        mock_response = AsyncMock()
        mock_response.status_code = 200
        mock_response.json.return_value = expected_response
        
        mock_client_instance = AsyncMock()
        mock_client_instance.__aenter__.return_value.get.return_value = mock_response
        mock_client_instance.__aenter__.return_value.post.return_value = mock_response
        mock_client.return_value = mock_client_instance
        
        with patch("app.services.kyc.sign_request") as mock_sign:
            mock_sign.return_value = "mock-signature"
            
            result = await make_sumsub_request(method, url)
            
            assert result == expected_response
            mock_sign.assert_called_once()

@pytest.mark.asyncio
async def test_make_sumsub_request_error():
    """Test the SumSub API request function with error response."""
    method = "GET"
    url = "/resources/applicants/123"
    error_response = {"description": "Not found"}
    
    with patch("httpx.AsyncClient") as mock_client:
        mock_response = AsyncMock()
        mock_response.status_code = 404
        mock_response.text = json.dumps(error_response)
        mock_response.json.return_value = error_response
        
        mock_client_instance = AsyncMock()
        mock_client_instance.__aenter__.return_value.get.return_value = mock_response
        mock_client.return_value = mock_client_instance
        
        with patch("app.services.kyc.sign_request") as mock_sign:
            mock_sign.return_value = "mock-signature"
            
            with pytest.raises(Exception) as excinfo:
                await make_sumsub_request(method, url)
            
            # Verify error was raised
            assert "Not found" in str(excinfo.value)

@pytest.mark.asyncio
async def test_create_applicant(mock_user, mock_sumsub_api):
    """Test creating a new applicant in SumSub."""
    user_id = MOCK_USER["id"]
    level_name = "basic-kyc"
    
    from app.services.kyc import create_applicant
    
    result = await create_applicant(user_id, level_name)
    
    assert result == MOCK_APPLICANT
    mock_sumsub_api.assert_called_once()
    mock_user.assert_called_once_with(user_id)

@pytest.mark.asyncio
async def test_get_applicant(mock_sumsub_api):
    """Test retrieving an existing applicant from SumSub."""
    user_id = MOCK_USER["id"]
    
    from app.services.kyc import get_applicant
    
    result = await get_applicant(user_id)
    
    assert result == MOCK_APPLICANT
    mock_sumsub_api.assert_called_once() 