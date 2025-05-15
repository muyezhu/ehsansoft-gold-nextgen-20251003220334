"""
Tests for the security module.

This module contains tests for JWT validation and authentication with NextAuth tokens.
"""
import pytest
import jwt
import time
from datetime import datetime, timezone, timedelta
from unittest.mock import patch, MagicMock
from fastapi import HTTPException

from app.core.security import decode_jwt_token, get_current_user, get_optional_user


# Mock data
MOCK_SECRET = "test-nextauth-secret"
MOCK_USER_ID = "user-123"


def create_test_token(user_id=MOCK_USER_ID, expires_in_seconds=3600, secret=MOCK_SECRET):
    """Create a test JWT token with the specified expiration"""
    payload = {
        "sub": user_id,
        "exp": int((datetime.now(timezone.utc) + timedelta(seconds=expires_in_seconds)).timestamp()),
        "iat": int(datetime.now(timezone.utc).timestamp()),
        "jti": "test-token-id-123"
    }
    return jwt.encode(payload, secret, algorithm="HS256")


@pytest.mark.asyncio
@patch("app.core.security.os.getenv")
async def test_decode_valid_token(mock_getenv):
    """Test that a valid token is decoded correctly"""
    # Set up mocks
    mock_getenv.return_value = MOCK_SECRET
    
    # Create a valid token
    token = create_test_token()
    
    # Decode the token
    payload = decode_jwt_token(token)
    
    # Verify the payload
    assert payload["sub"] == MOCK_USER_ID
    assert "exp" in payload
    assert "iat" in payload


@pytest.mark.asyncio
@patch("app.core.security.os.getenv")
async def test_decode_expired_token(mock_getenv):
    """Test that an expired token is rejected"""
    # Set up mocks
    mock_getenv.return_value = MOCK_SECRET
    
    # Create an expired token
    token = create_test_token(expires_in_seconds=-60)  # Expired 1 minute ago
    
    # Attempt to decode the token
    with pytest.raises(HTTPException) as exc_info:
        decode_jwt_token(token)
    
    # Verify the error
    assert exc_info.value.status_code == 401
    assert "expired" in str(exc_info.value.detail).lower()


@pytest.mark.asyncio
@patch("app.core.security.os.getenv")
async def test_decode_invalid_token(mock_getenv):
    """Test that an invalid token is rejected"""
    # Set up mocks
    mock_getenv.return_value = MOCK_SECRET
    
    # Create an invalid token
    token = "invalid.jwt.token"
    
    # Attempt to decode the token
    with pytest.raises(HTTPException) as exc_info:
        decode_jwt_token(token)
    
    # Verify the error
    assert exc_info.value.status_code == 401
    assert "invalid" in str(exc_info.value.detail).lower()


@pytest.mark.asyncio
@patch("app.core.security.os.getenv")
@patch("app.core.security.get_db")
async def test_get_current_user_success(mock_get_db, mock_getenv):
    """Test that get_current_user returns the user when given a valid token"""
    # Set up mocks
    mock_getenv.return_value = MOCK_SECRET
    
    # Create a mock database session
    mock_db = MagicMock()
    mock_get_db.return_value = mock_db
    
    # Create a mock user
    mock_user = MagicMock()
    mock_user.id = MOCK_USER_ID
    mock_user.is_active = True
    
    # Mock the database query
    mock_query_result = MagicMock()
    mock_query_result.first.return_value = mock_user
    mock_db.execute.return_value = mock_query_result
    
    # Create a valid token
    token = create_test_token()
    
    # Create mock credentials
    mock_credentials = MagicMock()
    mock_credentials.credentials = token
    
    # Call get_current_user
    user = await get_current_user(MagicMock(), mock_credentials, mock_db)
    
    # Verify the result
    assert user == mock_user
    assert mock_db.commit.called  # Should update last_login


@pytest.mark.asyncio
@patch("app.core.security.os.getenv")
@patch("app.core.security.get_db")
async def test_get_current_user_inactive(mock_get_db, mock_getenv):
    """Test that get_current_user rejects inactive users"""
    # Set up mocks
    mock_getenv.return_value = MOCK_SECRET
    
    # Create a mock database session
    mock_db = MagicMock()
    mock_get_db.return_value = mock_db
    
    # Create a mock inactive user
    mock_user = MagicMock()
    mock_user.id = MOCK_USER_ID
    mock_user.is_active = False
    
    # Mock the database query
    mock_query_result = MagicMock()
    mock_query_result.first.return_value = mock_user
    mock_db.execute.return_value = mock_query_result
    
    # Create a valid token
    token = create_test_token()
    
    # Create mock credentials
    mock_credentials = MagicMock()
    mock_credentials.credentials = token
    
    # Call get_current_user and expect exception
    with pytest.raises(HTTPException) as exc_info:
        await get_current_user(MagicMock(), mock_credentials, mock_db)
    
    # Verify the error
    assert exc_info.value.status_code == 403
    assert "inactive" in str(exc_info.value.detail).lower()


@pytest.mark.asyncio
@patch("app.core.security.os.getenv")
@patch("app.core.security.get_db")
async def test_get_optional_user(mock_get_db, mock_getenv):
    """Test that get_optional_user returns the user when given a valid token"""
    # Set up mocks
    mock_getenv.return_value = MOCK_SECRET
    
    # Create a mock database session
    mock_db = MagicMock()
    mock_get_db.return_value = mock_db
    
    # Create a mock user
    mock_user = MagicMock()
    mock_user.id = MOCK_USER_ID
    
    # Mock the database query
    mock_query_result = MagicMock()
    mock_query_result.first.return_value = mock_user
    mock_db.execute.return_value = mock_query_result
    
    # Create a valid token
    token = create_test_token()
    
    # Create mock request with token
    mock_request = MagicMock()
    mock_request.headers = {"Authorization": f"Bearer {token}"}
    
    # Call get_optional_user
    user = await get_optional_user(mock_request, mock_db)
    
    # Verify the result
    assert user == mock_user


@pytest.mark.asyncio
@patch("app.core.security.get_db")
async def test_get_optional_user_no_token(mock_get_db):
    """Test that get_optional_user returns None when no token is provided"""
    # Create a mock database session
    mock_db = MagicMock()
    mock_get_db.return_value = mock_db
    
    # Create mock request without token
    mock_request = MagicMock()
    mock_request.headers = {}
    
    # Call get_optional_user
    user = await get_optional_user(mock_request, mock_db)
    
    # Verify the result
    assert user is None 