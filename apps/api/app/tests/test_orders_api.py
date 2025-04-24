"""
Tests for the Orders API endpoints.
"""

import pytest
import uuid
from httpx import AsyncClient
from unittest.mock import patch, MagicMock
from typing import Dict, Any

from app.auth.auth0 import get_current_user
from app.models import User


@pytest.mark.asyncio
async def test_create_order(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test creating a new order.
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
    
    # Mock current price retrieval
    mock_price = 2000.0
    
    # Mock wallet balance check
    mock_balance = 5000.0
    
    # Order data
    order_data = {
        "order_type": "buy",
        "asset": "gold",
        "quantity": 2.5,  # 2.5 grams
        "price": mock_price,
        "payment_method_id": "card-123456"
    }
    
    # Mock dependencies
    with patch("app.services.orders.get_user_id_from_token", return_value=user_id):
        with patch("app.services.orders.get_current_price", return_value=mock_price):
            with patch("app.services.orders.check_wallet_balance", return_value=mock_balance):
                with patch("app.services.orders.create_notification"):  # Mock notification creation
                    response = await client.post(
                        "/api/v1/orders",
                        headers=auth_headers,
                        json=order_data
                    )
    
    # Assert response
    assert response.status_code == 201
    
    # Validate response data
    data = response.json()
    assert data["user_id"] == user_id
    assert data["order_type"] == order_data["order_type"]
    assert data["asset"] == order_data["asset"]
    assert data["quantity"] == order_data["quantity"]
    assert data["price"] == order_data["price"]
    assert data["total_amount"] == order_data["quantity"] * order_data["price"]
    assert data["status"] == "completed"
    assert data["payment_method_id"] == order_data["payment_method_id"]
    assert "id" in data
    assert "created_at" in data


@pytest.mark.asyncio
async def test_create_order_insufficient_balance(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test creating a new order with insufficient balance.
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
    
    # Mock current price retrieval
    mock_price = 2000.0
    
    # Mock wallet balance check (insufficient)
    mock_balance = 1000.0
    
    # Order data (total amount would be 5000.0)
    order_data = {
        "order_type": "buy",
        "asset": "gold",
        "quantity": 2.5,  # 2.5 grams
        "price": mock_price,
        "payment_method_id": "card-123456"
    }
    
    # Mock dependencies
    with patch("app.services.orders.get_user_id_from_token", return_value=user_id):
        with patch("app.services.orders.get_current_price", return_value=mock_price):
            with patch("app.services.orders.check_wallet_balance", return_value=mock_balance):
                response = await client.post(
                    "/api/v1/orders",
                    headers=auth_headers,
                    json=order_data
                )
    
    # Assert response
    assert response.status_code == 400
    assert response.json()["detail"] == "Insufficient balance"


@pytest.mark.asyncio
async def test_create_auto_order(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test creating a new automated order.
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
    
    # Auto order data
    auto_order_data = {
        "asset": "gold",
        "frequency": "weekly",
        "amount": 100.0,
        "start_date": "2025-01-01T00:00:00Z",
        "end_date": "2025-12-31T00:00:00Z"
    }
    
    # Mock dependencies
    with patch("app.services.orders.get_user_id_from_token", return_value=user_id):
        with patch("app.services.orders.create_notification"):  # Mock notification creation
            response = await client.post(
                "/api/v1/orders/auto",
                headers=auth_headers,
                json=auto_order_data
            )
    
    # Assert response
    assert response.status_code == 201
    
    # Validate response data
    data = response.json()
    assert data["user_id"] == user_id
    assert data["asset"] == auto_order_data["asset"]
    assert data["frequency"] == auto_order_data["frequency"]
    assert data["amount"] == auto_order_data["amount"]
    assert data["start_date"] == auto_order_data["start_date"]
    assert data["end_date"] == auto_order_data["end_date"]
    assert data["active"] is True
    assert "id" in data
    assert "created_at" in data
    assert "next_execution" in data


@pytest.mark.asyncio
async def test_get_orders(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test retrieving user orders.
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
    
    # Mock dependencies
    with patch("app.services.orders.get_user_id_from_token", return_value=user_id):
        response = await client.get(
            "/api/v1/orders",
            headers=auth_headers
        )
    
    # Assert response
    assert response.status_code == 200
    
    # Validate response data
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "size" in data
    assert isinstance(data["items"], list)


@pytest.mark.asyncio
async def test_get_orders_with_filters(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test retrieving user orders with filters.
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
    
    # Mock dependencies
    with patch("app.services.orders.get_user_id_from_token", return_value=user_id):
        response = await client.get(
            "/api/v1/orders?order_type=buy&status=completed&page=1&size=10",
            headers=auth_headers
        )
    
    # Assert response
    assert response.status_code == 200
    
    # Validate response data
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "size" in data
    assert data["page"] == 1
    assert data["size"] == 10
    assert isinstance(data["items"], list)


@pytest.mark.asyncio
async def test_get_auto_orders(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test retrieving user automated orders.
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
    
    # Mock dependencies
    with patch("app.services.orders.get_user_id_from_token", return_value=user_id):
        response = await client.get(
            "/api/v1/orders/auto",
            headers=auth_headers
        )
    
    # Assert response
    assert response.status_code == 200
    
    # Validate response data
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "size" in data
    assert isinstance(data["items"], list)


@pytest.mark.asyncio
async def test_get_specific_order(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test retrieving a specific order by ID.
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
    
    # Order ID to retrieve
    order_id = "order-123456"
    
    # Mock dependencies
    with patch("app.services.orders.get_user_id_from_token", return_value=user_id):
        with patch("app.services.orders.get_order_by_id") as mock_get_order:
            # Set up the mock to return an order when called
            mock_order = {
                "id": order_id,
                "user_id": user_id,
                "order_type": "buy",
                "asset": "gold",
                "quantity": 1.0,
                "price": 2000.0,
                "total_amount": 2000.0,
                "status": "completed",
                "completed_at": "2025-01-01T12:00:00Z",
                "payment_method_id": "card-123456",
                "created_at": "2025-01-01T11:55:00Z"
            }
            mock_get_order.return_value = mock_order
            
            response = await client.get(
                f"/api/v1/orders/{order_id}",
                headers=auth_headers
            )
    
    # Assert response
    assert response.status_code == 200
    
    # Validate response data
    data = response.json()
    assert data["id"] == order_id
    assert data["user_id"] == user_id
    assert data["order_type"] == "buy"
    assert data["asset"] == "gold"
    assert data["quantity"] == 1.0
    assert data["price"] == 2000.0
    assert data["total_amount"] == 2000.0
    assert data["status"] == "completed"
    assert data["completed_at"] == "2025-01-01T12:00:00Z"


@pytest.mark.asyncio
async def test_cancel_order(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test canceling an order.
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
    
    # Order ID to cancel
    order_id = "order-123456"
    
    # Mock dependencies
    with patch("app.services.orders.get_user_id_from_token", return_value=user_id):
        with patch("app.services.orders.get_order_by_id") as mock_get_order:
            # Set up the mock to return a pending order when called
            mock_order = {
                "id": order_id,
                "user_id": user_id,
                "order_type": "buy",
                "asset": "gold",
                "quantity": 1.0,
                "price": 2000.0,
                "total_amount": 2000.0,
                "status": "pending",
                "payment_method_id": "card-123456",
                "created_at": "2025-01-01T11:55:00Z"
            }
            mock_get_order.return_value = mock_order
            
            with patch("app.services.orders.cancel_order_by_id") as mock_cancel:
                mock_cancel.return_value = True
                
                with patch("app.services.orders.create_notification"):  # Mock notification creation
                    response = await client.post(
                        f"/api/v1/orders/{order_id}/cancel",
                        headers=auth_headers
                    )
    
    # Assert response
    assert response.status_code == 200
    assert "message" in response.json()
    assert response.json()["message"] == "Order canceled successfully"


@pytest.mark.asyncio
async def test_cancel_completed_order(
    client: AsyncClient,
    auth_headers: Dict[str, str],
    mock_auth_dependency: Dict[str, Any]
):
    """
    Test attempting to cancel a completed order.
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
    
    # Order ID to cancel
    order_id = "order-123456"
    
    # Mock dependencies
    with patch("app.services.orders.get_user_id_from_token", return_value=user_id):
        with patch("app.services.orders.get_order_by_id") as mock_get_order:
            # Set up the mock to return a completed order when called
            mock_order = {
                "id": order_id,
                "user_id": user_id,
                "order_type": "buy",
                "asset": "gold",
                "quantity": 1.0,
                "price": 2000.0,
                "total_amount": 2000.0,
                "status": "completed",
                "completed_at": "2025-01-01T12:00:00Z",
                "payment_method_id": "card-123456",
                "created_at": "2025-01-01T11:55:00Z"
            }
            mock_get_order.return_value = mock_order
            
            response = await client.post(
                f"/api/v1/orders/{order_id}/cancel",
                headers=auth_headers
            )
    
    # Assert response
    assert response.status_code == 400
    assert "detail" in response.json()
    assert response.json()["detail"] == "Cannot cancel a completed order" 