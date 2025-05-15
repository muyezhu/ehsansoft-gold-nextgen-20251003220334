"""
Tests for two-factor authentication functionality.

This module tests the 2FA setup, verification, and login flows.
"""
import json
import pytest
import pyotp
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.two_factor import TwoFactorAuth
from app.middleware.two_factor import create_2fa_session_token


@pytest.fixture
def mock_user():
    """Create a mock user for testing."""
    user = MagicMock(spec=User)
    user.id = "test-user-id"
    user.email = "test@example.com"
    user.has_2fa = False
    return user


@pytest.fixture
def mock_two_factor(mock_user):
    """Create a mock 2FA record for testing."""
    # Create a real TOTP secret for testing
    secret = pyotp.random_base32()
    
    two_factor = TwoFactorAuth(
        user_id=mock_user.id,
        secret=secret,
        is_enabled=False,
        backup_codes=json.dumps(["12345678", "87654321"])
    )
    
    # Mock the relationship
    mock_user.two_factor_auth = two_factor
    mock_user.has_2fa = False  # Will be set to True when enabled
    
    # Make verify_otp use the actual implementation
    mock_user.verify_otp = lambda token: two_factor.verify_totp(token)
    
    return two_factor


@pytest.mark.asyncio
async def test_setup_two_factor(client: TestClient, mock_user, monkeypatch):
    """Test the 2FA setup endpoint."""
    # Mock get_current_user to return our mock user
    monkeypatch.setattr(
        "app.routers.auth.two_factor.get_current_user",
        lambda *args, **kwargs: mock_user
    )
    
    # Mock db operations
    mock_db = MagicMock()
    monkeypatch.setattr(
        "app.routers.auth.two_factor.get_db",
        lambda: mock_db
    )
    
    # Test the endpoint
    response = client.post("/api/v1/auth/otp/setup")
    
    assert response.status_code == 200
    data = response.json()
    
    # Check response structure
    assert "secret" in data
    assert "qr_code" in data
    assert "backup_codes" in data
    assert "provisioning_uri" in data
    assert len(data["backup_codes"]) == 8  # Default is 8 backup codes


@pytest.mark.asyncio
async def test_verify_two_factor(client: TestClient, mock_user, mock_two_factor, monkeypatch):
    """Test the 2FA verification endpoint."""
    # Mock get_current_user to return our mock user
    monkeypatch.setattr(
        "app.routers.auth.two_factor.get_current_user",
        lambda *args, **kwargs: mock_user
    )
    
    # Mock db operations
    mock_db = MagicMock()
    mock_db.execute.return_value.first.return_value = mock_two_factor
    monkeypatch.setattr(
        "app.routers.auth.two_factor.get_db",
        lambda: mock_db
    )
    
    # Generate a valid TOTP token
    totp = pyotp.TOTP(mock_two_factor.secret)
    valid_token = totp.now()
    
    # Test the endpoint with a valid token
    response = client.post(
        "/api/v1/auth/otp/verify",
        json={"token": valid_token}
    )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["success"] is True
    assert "verified" in data["message"].lower()
    
    # Verify that 2FA was enabled
    mock_db.execute.assert_called()
    mock_db.commit.assert_called()


@pytest.mark.asyncio
async def test_verify_two_factor_invalid_token(client: TestClient, mock_user, mock_two_factor, monkeypatch):
    """Test the 2FA verification endpoint with an invalid token."""
    # Mock get_current_user to return our mock user
    monkeypatch.setattr(
        "app.routers.auth.two_factor.get_current_user",
        lambda *args, **kwargs: mock_user
    )
    
    # Mock db operations
    mock_db = MagicMock()
    mock_db.execute.return_value.first.return_value = mock_two_factor
    monkeypatch.setattr(
        "app.routers.auth.two_factor.get_db",
        lambda: mock_db
    )
    
    # Test the endpoint with an invalid token
    response = client.post(
        "/api/v1/auth/otp/verify",
        json={"token": "999999"}  # Invalid token
    )
    
    assert response.status_code == 400
    data = response.json()
    
    assert "invalid token" in data["detail"].lower()


@pytest.mark.asyncio
async def test_disable_two_factor(client: TestClient, mock_user, mock_two_factor, monkeypatch):
    """Test disabling 2FA."""
    # Enable 2FA for the test
    mock_two_factor.is_enabled = True
    mock_user.has_2fa = True
    
    # Mock get_current_user to return our mock user
    monkeypatch.setattr(
        "app.routers.auth.two_factor.get_current_user",
        lambda *args, **kwargs: mock_user
    )
    
    # Mock db operations
    mock_db = MagicMock()
    monkeypatch.setattr(
        "app.routers.auth.two_factor.get_db",
        lambda: mock_db
    )
    
    # Generate a valid TOTP token
    totp = pyotp.TOTP(mock_two_factor.secret)
    valid_token = totp.now()
    
    # Test the endpoint
    response = client.post(
        "/api/v1/auth/otp/disable",
        json={"token": valid_token}
    )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["success"] is True
    assert "disabled" in data["message"].lower()
    
    # Verify that 2FA was disabled
    mock_db.execute.assert_called()
    mock_db.commit.assert_called()


@pytest.mark.asyncio
async def test_validate_login(client: TestClient, mock_user, mock_two_factor, monkeypatch):
    """Test validating a login with 2FA."""
    # Enable 2FA for the test
    mock_two_factor.is_enabled = True
    mock_user.has_2fa = True
    
    # Mock get_current_user to return our mock user
    monkeypatch.setattr(
        "app.routers.auth.two_factor.get_current_user",
        lambda *args, **kwargs: mock_user
    )
    
    # Generate a valid TOTP token
    totp = pyotp.TOTP(mock_two_factor.secret)
    valid_token = totp.now()
    
    # Test the endpoint
    response = client.post(
        "/api/v1/auth/otp/validate-login",
        json={"token": valid_token}
    )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["success"] is True
    assert "verified" in data["message"].lower()


@pytest.mark.asyncio
async def test_two_factor_middleware(client: TestClient, mock_user, mock_two_factor, monkeypatch):
    """Test the 2FA middleware."""
    # Enable 2FA for the test
    mock_two_factor.is_enabled = True
    mock_user.has_2fa = True
    
    # Mock token decoding
    def mock_decode(*args, **kwargs):
        return {"sub": mock_user.id, "two_factor_verified": False}
    
    monkeypatch.setattr(
        "app.middleware.two_factor.decode_jwt_token",
        mock_decode
    )
    
    # Mock database query
    mock_db = MagicMock()
    mock_db.query.return_value.filter.return_value.first.return_value = mock_user
    monkeypatch.setattr(
        "app.middleware.two_factor.get_db",
        lambda: [mock_db]
    )
    
    # Test accessing a protected endpoint
    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": "Bearer fake.token.here"}
    )
    
    # Should return 401 with 2FA required message
    assert response.status_code == 401
    data = response.json()
    
    assert "two-factor authentication required" in data["detail"].lower()
    assert data["code"] == "2FA_REQUIRED"


@pytest.mark.asyncio
async def test_create_2fa_session_token():
    """Test creating a 2FA session token."""
    # Mock the get_nextauth_secret function
    with patch("app.middleware.two_factor.get_nextauth_secret", return_value="test-secret"):
        # Create a mock token payload
        payload = {
            "sub": "test-user-id",
            "exp": 1735689600,  # Some time in the future
            "iat": 1704153600,  # Some time in the past
        }
        
        # Create a token
        token = "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0LXVzZXItaWQiLCJleHAiOjE3MzU2ODk2MDAsImlhdCI6MTcwNDE1MzYwMH0.fake_signature"
        
        # Mock jwt.decode to return our payload
        with patch("jwt.decode", return_value=payload):
            # Mock jwt.encode to return a test token
            with patch("jwt.encode", return_value="new.token.here"):
                # Call the function
                result = create_2fa_session_token(token, "test-user-id")
                
                # Verify the result
                assert result == "new.token.here"
                
                # Verify the payload was modified correctly
                assert payload["two_factor_verified"] is True 