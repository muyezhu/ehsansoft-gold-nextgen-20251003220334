import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from typing import List, Optional, Tuple, Any
from datetime import datetime
import math

from fastapi.testclient import TestClient
from fastapi import FastAPI, Depends, HTTPException, status

# Models and Schemas (real ones for request/response validation)
from apps.api.app.models.user import User as UserModel # Alias to avoid conflict with schema
from apps.api.app.schemas.admin_user import (
    UserListResponse,
    UserListResponseItem,
    UserDetailResponse,
    UserStatusUpdate,
    UserProfileSummarySchema,
    WalletSummarySchema,
    KYCSummarySchema,
    UserBase
)

# Service functions that will be mocked
# from apps.api.app.services import admin_user_service # Not importing directly, will be patched

# Router to test
from apps.api.app.routers.admin.users import router as admin_users_router
from apps.api.app.routers.admin.users import map_user_model_to_detail_schema # For constructing expected responses

# --- Test Data Factories (Simplified for Router Tests) ---
# We'll mostly rely on mocked service return values

def create_mock_user_model_for_router(
    id: int, email: str, full_name: Optional[str] = "Test User", is_active: bool = True,
    created_at: Optional[datetime] = None, last_login: Optional[datetime] = None
) -> MagicMock: # Using MagicMock to simulate User ORM model
    user_mock = MagicMock(spec=UserModel)
    user_mock.id = id
    user_mock.email = email
    user_mock.full_name = full_name
    user_mock.is_active = is_active
    user_mock.created_at = created_at or datetime.utcnow()
    user_mock.last_login = last_login

    # Mock relationships needed by map_user_model_to_detail_schema
    user_mock.profile = MagicMock()
    user_mock.profile.country = "US"
    user_mock.profile.phone_number = "1234567890"

    wallet_mock1 = MagicMock()
    wallet_mock1.currency = "BTC"
    wallet_mock1.balance = 1.0
    wallet_mock2 = MagicMock()
    wallet_mock2.currency = "ETH"
    wallet_mock2.balance = 10.0
    user_mock.wallets = [wallet_mock1, wallet_mock2]

    kyc_mock = MagicMock()
    kyc_mock.status = "verified"
    kyc_mock.level_name = "Gold"
    kyc_mock.level = 3 # Assuming an int level field exists for kyc_level
    user_mock.kyc_verification = kyc_mock

    return user_mock


# --- FastAPI Test App Setup ---

# Mock dependencies
async def override_get_async_db():
    return AsyncMock(spec=MagicMock) # Using MagicMock for AsyncSession to avoid sqlalchemy parts

def override_get_current_admin_user():
    admin_user = MagicMock(spec=UserModel)
    admin_user.id = 100
    admin_user.email = "admin@example.com"
    admin_user.is_admin = True # Assuming some attribute identifies an admin
    return admin_user

# Create a FastAPI instance and include the router
# This app is only for testing this specific router
test_app = FastAPI()
test_app.include_router(admin_users_router, prefix="/admin/users") # Matching main app's prefixing for this router part

# Apply dependency overrides to the test_app instance
test_app.dependency_overrides[admin_users_router.dependencies[0].dependency] = override_get_current_admin_user
# Assuming get_async_db is also a direct dependency or find it in the route's dependencies
# For simplicity, if get_async_db is used in each route:
from apps.api.app.db.session import get_async_db # Actual import path
test_app.dependency_overrides[get_async_db] = override_get_async_db


client = TestClient(test_app)

# --- Test Cases for Admin Users Router ---

@patch("apps.api.app.routers.admin.users.admin_user_service.get_users")
class TestListUsersEndpoint:
    def test_list_users_success(self, mock_get_users: AsyncMock):
        mock_user_model1 = create_mock_user_model_for_router(1, "user1@example.com")
        mock_user_model2 = create_mock_user_model_for_router(2, "user2@example.com")

        # Mock service return value
        mock_get_users.return_value = ([mock_user_model1, mock_user_model2], 2)

        response = client.get("/admin/users/", params={"page": 1, "size": 20})

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 2
        assert len(data["items"]) == 2
        assert data["items"][0]["email"] == "user1@example.com"
        assert data["page"] == 1
        assert data["size"] == 20

        mock_get_users.assert_called_once()
        call_args = mock_get_users.call_args[0] # First positional argument tuple
        assert call_args[1] == 20 # limit
        assert call_args[2] == 0 # offset
        filter_params = call_args[3]
        assert filter_params.email is None
        assert filter_params.is_active is None

    def test_list_users_with_query_params(self, mock_get_users: AsyncMock):
        mock_user_model = create_mock_user_model_for_router(1, "filter@example.com", is_active=True)
        mock_get_users.return_value = ([mock_user_model], 1)

        response = client.get("/admin/users/", params={"email": "filter", "is_active": "true", "page": 2, "size": 5})

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert len(data["items"]) == 1
        assert data["items"][0]["email"] == "filter@example.com"
        assert data["page"] == 2
        assert data["size"] == 5
        assert data["pages"] == math.ceil(1/5)

        mock_get_users.assert_called_once()
        call_args = mock_get_users.call_args[0]
        assert call_args[1] == 5 # limit
        assert call_args[2] == 5 # offset (page 2, size 5 -> (2-1)*5 = 5)
        filter_params = call_args[3]
        assert filter_params.email == "filter"
        assert filter_params.is_active is True

@patch("apps.api.app.routers.admin.users.admin_user_service.get_user_details")
class TestGetUserDetailEndpoint:
    def test_get_user_detail_success(self, mock_get_user_details: AsyncMock):
        user_id = 1
        mock_user = create_mock_user_model_for_router(user_id, "detail@example.com")
        mock_get_user_details.return_value = mock_user

        # Construct expected response using the router's own mapping function
        expected_response_data = map_user_model_to_detail_schema(mock_user).model_dump(mode='json')


        response = client.get(f"/admin/users/{user_id}")

        assert response.status_code == 200
        assert response.json() == expected_response_data
        mock_get_user_details.assert_called_once_with(AsyncMock(), user_id=user_id) # db session is AsyncMock

    def test_get_user_detail_not_found(self, mock_get_user_details: AsyncMock):
        user_id = 99
        mock_get_user_details.return_value = None # Service returns None for not found

        response = client.get(f"/admin/users/{user_id}")

        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.json() == {"detail": "User not found"}
        mock_get_user_details.assert_called_once_with(AsyncMock(), user_id=user_id)


@patch("apps.api.app.routers.admin.users.admin_user_service.update_user_status")
@patch("apps.api.app.routers.admin.users.admin_user_service.get_user_details") # Also mock this for the final response
class TestUpdateUserStatusEndpoint:
    def test_update_user_status_success_activate(self, mock_get_user_details: AsyncMock, mock_update_user_status: AsyncMock):
        user_id = 1
        request_payload = {"is_active": True}

        # Mock for update_user_status (returns a basic user, could be just a mock object)
        mock_updated_brief_user = MagicMock(spec=UserModel)
        mock_updated_brief_user.id = user_id
        mock_updated_brief_user.is_active = True
        mock_update_user_status.return_value = mock_updated_brief_user

        # Mock for the subsequent get_user_details call
        mock_full_detail_user = create_mock_user_model_for_router(user_id, "updated@example.com", is_active=True)
        mock_get_user_details.return_value = mock_full_detail_user

        expected_response_data = map_user_model_to_detail_schema(mock_full_detail_user).model_dump(mode='json')

        response = client.patch(f"/admin/users/{user_id}/status", json=request_payload)

        assert response.status_code == 200
        assert response.json() == expected_response_data

        mock_update_user_status.assert_called_once()
        update_call_args = mock_update_user_status.call_args[0]
        assert update_call_args[1] == user_id # user_id
        assert update_call_args[2] is True   # is_active

        mock_get_user_details.assert_called_once_with(AsyncMock(), user_id=user_id)

    def test_update_user_status_success_deactivate(self, mock_get_user_details: AsyncMock, mock_update_user_status: AsyncMock):
        user_id = 2
        request_payload = {"is_active": False}

        mock_updated_brief_user = MagicMock(spec=UserModel)
        mock_updated_brief_user.id = user_id
        mock_updated_brief_user.is_active = False
        mock_update_user_status.return_value = mock_updated_brief_user

        mock_full_detail_user = create_mock_user_model_for_router(user_id, "deactivated@example.com", is_active=False)
        mock_get_user_details.return_value = mock_full_detail_user

        expected_response_data = map_user_model_to_detail_schema(mock_full_detail_user).model_dump(mode='json')

        response = client.patch(f"/admin/users/{user_id}/status", json=request_payload)

        assert response.status_code == 200
        assert response.json() == expected_response_data

        mock_update_user_status.assert_called_once()
        update_call_args = mock_update_user_status.call_args[0]
        assert update_call_args[1] == user_id # user_id
        assert update_call_args[2] is False  # is_active

        mock_get_user_details.assert_called_once_with(AsyncMock(), user_id=user_id)

    def test_update_user_status_user_not_found_on_update(self, mock_get_user_details: AsyncMock, mock_update_user_status: AsyncMock):
        user_id = 99
        request_payload = {"is_active": True}

        mock_update_user_status.return_value = None # Service update fails / user not found

        response = client.patch(f"/admin/users/{user_id}/status", json=request_payload)

        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.json() == {"detail": "User not found"}

        mock_update_user_status.assert_called_once_with(AsyncMock(), user_id=user_id, is_active=True)
        mock_get_user_details.assert_not_called() # Should not be called if update fails

# Ensure file ends with a newline
