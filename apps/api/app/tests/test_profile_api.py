"""
Tests for the Profile API endpoints.
"""

import pytest
import uuid
from httpx import AsyncClient
from unittest.mock import patch, MagicMock
from typing import Dict, Any

from app.auth.auth0 import get_current_user
from app.models import User


@pytest.mark.asyncio
async def test_get_profile(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test the get profile endpoint.
    """
    # Create a test user in the database
    user_id = mock_auth_dependency["id"]
    user = await User.create(
        id=user_id,
        email=mock_auth_dependency["email"],
        short_name="Test",
        full_name="Test User",
        hashed_password="hashed_password_for_test",
        is_active=True,
        is_superuser=False,
        is_verified=True
    )
    
    # Mock the auth dependency to return our test user
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        response = await client.get("/api/v1/profile", headers=auth_headers)
    
    assert response.status_code == 200
    
    data = response.json()
    assert data["id"] == user_id
    assert data["basic_info"]["email"] == user.email
    assert data["basic_info"]["short_name"] == user.short_name
    assert data["basic_info"]["full_name"] == user.full_name
    
    # Check that additional info and preferences are included
    assert "additional_info" in data
    assert "preferences" in data


@pytest.mark.asyncio
async def test_update_basic_info(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test updating basic user information.
    """
    # Create a test user in the database
    user_id = mock_auth_dependency["id"]
    user = await User.create(
        id=user_id,
        email=mock_auth_dependency["email"],
        short_name="Test",
        full_name="Test User",
        hashed_password="hashed_password_for_test",
        is_active=True,
        is_superuser=False,
        is_verified=True
    )
    
    # Updated user data
    updated_data = {
        "short_name": "Updated",
        "full_name": "Updated User"
    }
    
    # Mock the auth dependency to return our test user
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        with patch("app.services.profile.create_notification"):  # Mock notification creation
            response = await client.patch(
                "/api/v1/profile/basic",
                headers=auth_headers,
                json=updated_data
            )
    
    assert response.status_code == 200
    
    data = response.json()
    assert data["short_name"] == updated_data["short_name"]
    assert data["full_name"] == updated_data["full_name"]
    
    # Check that the database was updated
    updated_user = await User.get(id=user_id)
    assert updated_user.short_name == updated_data["short_name"]
    assert updated_user.full_name == updated_data["full_name"]


@pytest.mark.asyncio
async def test_update_additional_info(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test updating additional user information.
    """
    # Create a test user in the database
    user_id = mock_auth_dependency["id"]
    await User.create(
        id=user_id,
        email=mock_auth_dependency["email"],
        short_name="Test",
        full_name="Test User",
        hashed_password="hashed_password_for_test",
        is_active=True,
        is_superuser=False,
        is_verified=True
    )
    
    # Additional info data
    additional_info = {
        "education": "Bachelor's Degree",
        "job_title": "Software Engineer",
        "company": "Tech Corp",
        "birthdate": "1990-01-01",
        "emergency_contact": "123456789",
        "gender": "male"
    }
    
    # Mock the auth dependency to return our test user
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        response = await client.patch(
            "/api/v1/profile/additional",
            headers=auth_headers,
            json=additional_info
        )
    
    assert response.status_code == 200
    
    data = response.json()
    assert data["education"] == additional_info["education"]
    assert data["job_title"] == additional_info["job_title"]
    assert data["company"] == additional_info["company"]
    assert data["birthdate"] == additional_info["birthdate"]
    assert data["emergency_contact"] == additional_info["emergency_contact"]
    assert data["gender"] == additional_info["gender"]


@pytest.mark.asyncio
async def test_update_preferences(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test updating user preferences.
    """
    # Create a test user in the database
    user_id = mock_auth_dependency["id"]
    await User.create(
        id=user_id,
        email=mock_auth_dependency["email"],
        short_name="Test",
        full_name="Test User",
        hashed_password="hashed_password_for_test",
        is_active=True,
        is_superuser=False,
        is_verified=True
    )
    
    # Preferences data
    preferences = {
        "language": "en",
        "theme": "dark",
        "currency": "usd",
        "gold_unit": "gram",
        "notifications": {
            "email": True,
            "push": False,
            "sms": True,
            "price_alerts": True,
            "marketing": False,
            "security": True
        },
        "display": {
            "chart_default_range": "1w",
            "show_portfolio_value": False,
            "decimal_places": 2
        }
    }
    
    # Mock the auth dependency to return our test user
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        response = await client.patch(
            "/api/v1/profile/preferences",
            headers=auth_headers,
            json=preferences
        )
    
    assert response.status_code == 200
    
    data = response.json()
    assert data["language"] == preferences["language"]
    assert data["theme"] == preferences["theme"]
    assert data["currency"] == preferences["currency"]
    assert data["gold_unit"] == preferences["gold_unit"]
    assert data["notifications"] == preferences["notifications"]
    assert data["display"] == preferences["display"]


@pytest.mark.asyncio
async def test_update_password(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test updating user password.
    """
    # Create a test user in the database
    user_id = mock_auth_dependency["id"]
    await User.create(
        id=user_id,
        email=mock_auth_dependency["email"],
        short_name="Test",
        full_name="Test User",
        hashed_password="hashed_password_for_test",
        is_active=True,
        is_superuser=False,
        is_verified=True
    )
    
    # Password update data
    password_data = {
        "current_password": "OldPassword123",
        "new_password": "NewPassword123"
    }
    
    # Mock the auth dependency to return our test user
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        with patch("app.services.profile.create_notification"):  # Mock notification creation
            response = await client.patch(
                "/api/v1/profile/password",
                headers=auth_headers,
                json=password_data
            )
    
    assert response.status_code == 200
    assert "message" in response.json()
    assert response.json()["message"] == "Password updated successfully"


@pytest.mark.asyncio
async def test_get_sessions(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test getting user sessions.
    """
    # Create a test user in the database
    user_id = mock_auth_dependency["id"]
    await User.create(
        id=user_id,
        email=mock_auth_dependency["email"],
        short_name="Test",
        full_name="Test User",
        hashed_password="hashed_password_for_test",
        is_active=True,
        is_superuser=False,
        is_verified=True
    )
    
    # Mock the auth dependency to return our test user
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        response = await client.get("/api/v1/profile/sessions", headers=auth_headers)
    
    assert response.status_code == 200
    
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1  # Should have at least one session (current)
    
    # Check session has required fields
    session = data[0]
    assert "id" in session
    assert "device_name" in session
    assert "browser" in session
    assert "os" in session
    assert "ip_address" in session
    assert "last_active" in session
    assert "is_current" in session
    
    # At least one session should be marked as current
    assert any(session["is_current"] for session in data)


@pytest.mark.asyncio
async def test_revoke_session(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test revoking a specific session.
    """
    # Create a test user in the database
    user_id = mock_auth_dependency["id"]
    await User.create(
        id=user_id,
        email=mock_auth_dependency["email"],
        short_name="Test",
        full_name="Test User",
        hashed_password="hashed_password_for_test",
        is_active=True,
        is_superuser=False,
        is_verified=True
    )
    
    # Session ID to revoke
    session_id = "session-1"
    
    # Mock the auth dependency to return our test user
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        response = await client.delete(f"/api/v1/profile/sessions/{session_id}", headers=auth_headers)
    
    assert response.status_code == 200
    assert "message" in response.json()
    assert response.json()["message"] == "Session revoked successfully"


@pytest.mark.asyncio
async def test_two_factor_flow(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test the two-factor authentication flow.
    """
    # Create a test user in the database
    user_id = mock_auth_dependency["id"]
    await User.create(
        id=user_id,
        email=mock_auth_dependency["email"],
        short_name="Test",
        full_name="Test User",
        hashed_password="hashed_password_for_test",
        is_active=True,
        is_superuser=False,
        is_verified=True
    )
    
    # Step 1: Enable 2FA
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        response = await client.patch("/api/v1/profile/2fa/enable", headers=auth_headers)
    
    assert response.status_code == 200
    data = response.json()
    assert "secret" in data
    assert "qr_code_url" in data
    
    # Step 2: Verify 2FA setup with a code
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        with patch("app.services.profile.create_notification"):  # Mock notification creation
            response = await client.post(
                "/api/v1/profile/2fa/verify?code=123456",
                headers=auth_headers
            )
    
    assert response.status_code == 200
    assert "message" in response.json()
    assert response.json()["message"] == "Two-factor authentication enabled successfully"
    
    # Step 3: Disable 2FA
    with patch("app.services.profile.get_user_id_from_token", return_value=user_id):
        with patch("app.services.profile.create_notification"):  # Mock notification creation
            response = await client.delete("/api/v1/profile/2fa", headers=auth_headers)
    
    assert response.status_code == 200
    assert "message" in response.json()
    assert response.json()["message"] == "Two-factor authentication disabled successfully" 