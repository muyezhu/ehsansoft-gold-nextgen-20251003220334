import pytest
import pytest_asyncio
from unittest.mock import AsyncMock, MagicMock, patch, call
from typing import List, Optional, Tuple
from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select # For mocking query execution
from sqlalchemy.orm import Query # For type hinting mocked query

# Modules to test
from apps.api.app.services import admin_user_service

# Models (will be mocked, but imported for type reference)
from apps.api.app.models.user import User
from apps.api.app.models.user_profile import UserProfile
from apps.api.app.models.wallet import Wallet
from apps.api.app.models.kyc import KYCVerification

# Schemas
from apps.api.app.schemas.admin_user import UserListFilterParams


# --- Test Data Factories (Simplified) ---

def create_mock_user(id: int, email: str, full_name: Optional[str] = None, is_active: bool = True, created_at: Optional[datetime] = None, last_login: Optional[datetime] = None) -> User:
    user = MagicMock(spec=User)
    user.id = id
    user.email = email
    user.full_name = full_name
    user.is_active = is_active
    user.created_at = created_at or datetime.utcnow()
    user.last_login = last_login
    # Mock relationships as empty or specific if needed by a test
    user.profile = None
    user.wallets = []
    user.kyc_verification = None
    return user

def create_mock_user_profile(user_id: int, country: str = "US", phone_number: str = "1234567890") -> UserProfile:
    profile = MagicMock(spec=UserProfile)
    profile.user_id = user_id
    profile.country = country
    profile.phone_number = phone_number
    return profile

def create_mock_wallet(user_id: int, currency: str = "USD", balance: float = 100.0) -> Wallet:
    wallet = MagicMock(spec=Wallet)
    wallet.user_id = user_id
    wallet.currency = currency
    wallet.balance = balance
    return wallet

def create_mock_kyc(user_id: int, status: str = "verified", level_name: str = "Level 1") -> KYCVerification:
    kyc = MagicMock(spec=KYCVerification)
    kyc.user_id = user_id
    kyc.status = status
    kyc.level_name = level_name
    return kyc


# --- Pytest Fixtures ---

@pytest_asyncio.fixture
async def mock_db_session():
    session = AsyncMock(spec=AsyncSession)
    session.execute = AsyncMock()
    session.get = AsyncMock() # For db.get() in update_user_status
    session.commit = AsyncMock()
    session.refresh = AsyncMock()
    return session


# --- Test Cases for admin_user_service ---

@pytest.mark.asyncio
class TestGetUsers:
    async def test_get_users_no_filters(self, mock_db_session: AsyncSession):
        user1 = create_mock_user(1, "test1@example.com")
        user2 = create_mock_user(2, "test2@example.com")
        mock_users = [user1, user2]

        # Mock count query result
        mock_db_session.execute.side_effect = [
            MagicMock(scalar_one_or_none=MagicMock(return_value=len(mock_users))), # Count query
            MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=mock_users)))) # Main query
        ]

        filter_params = UserListFilterParams()
        users, total = await admin_user_service.get_users(mock_db_session, limit=10, offset=0, filter_params=filter_params)

        assert total == len(mock_users)
        assert users == mock_users
        assert mock_db_session.execute.call_count == 2
        # Add assertions for query construction if possible/needed, though tricky with complex queries

    async def test_get_users_with_email_filter(self, mock_db_session: AsyncSession):
        user1 = create_mock_user(1, "test1@example.com")
        mock_users = [user1]

        mock_db_session.execute.side_effect = [
            MagicMock(scalar_one_or_none=MagicMock(return_value=len(mock_users))),
            MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=mock_users))))
        ]

        filter_params = UserListFilterParams(email="test1")
        users, total = await admin_user_service.get_users(mock_db_session, limit=10, offset=0, filter_params=filter_params)

        assert total == 1
        assert users == mock_users
        # Further assertions could check that User.email.ilike() was part of the query

    async def test_get_users_with_is_active_true_filter(self, mock_db_session: AsyncSession):
        user1 = create_mock_user(1, "active@example.com", is_active=True)
        mock_users = [user1]

        mock_db_session.execute.side_effect = [
            MagicMock(scalar_one_or_none=MagicMock(return_value=len(mock_users))),
            MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=mock_users))))
        ]

        filter_params = UserListFilterParams(is_active=True)
        users, total = await admin_user_service.get_users(mock_db_session, limit=10, offset=0, filter_params=filter_params)

        assert total == 1
        assert users == mock_users

    async def test_get_users_with_is_active_false_filter(self, mock_db_session: AsyncSession):
        user1 = create_mock_user(1, "inactive@example.com", is_active=False)
        mock_users = [user1]

        mock_db_session.execute.side_effect = [
            MagicMock(scalar_one_or_none=MagicMock(return_value=len(mock_users))),
            MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=mock_users))))
        ]

        filter_params = UserListFilterParams(is_active=False)
        users, total = await admin_user_service.get_users(mock_db_session, limit=10, offset=0, filter_params=filter_params)

        assert total == 1
        assert users == mock_users

    async def test_get_users_combined_filters(self, mock_db_session: AsyncSession):
        user1 = create_mock_user(1, "active.test@example.com", is_active=True)
        mock_users = [user1]

        mock_db_session.execute.side_effect = [
            MagicMock(scalar_one_or_none=MagicMock(return_value=len(mock_users))),
            MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=mock_users))))
        ]

        filter_params = UserListFilterParams(email="active.test", is_active=True)
        users, total = await admin_user_service.get_users(mock_db_session, limit=10, offset=0, filter_params=filter_params)

        assert total == 1
        assert users == mock_users

    async def test_get_users_pagination(self, mock_db_session: AsyncSession):
        # Assume 5 users total, page size 2, get page 2
        user3 = create_mock_user(3, "user3@example.com")
        user4 = create_mock_user(4, "user4@example.com")
        paginated_users = [user3, user4]

        mock_db_session.execute.side_effect = [
            MagicMock(scalar_one_or_none=MagicMock(return_value=5)), # Total count
            MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=paginated_users))))
        ]

        filter_params = UserListFilterParams()
        # Requesting page 2 with size 2 means limit 2, offset 2
        users, total = await admin_user_service.get_users(mock_db_session, limit=2, offset=2, filter_params=filter_params)

        assert total == 5
        assert users == paginated_users
        # Check if query.limit(2).offset(2) was effectively called.
        # This is harder to assert directly on the mock_db_session.execute calls without deeper inspection
        # of the select() objects passed to it. For now, relying on the correct data being returned.

    async def test_get_users_empty_result(self, mock_db_session: AsyncSession):
        mock_db_session.execute.side_effect = [
            MagicMock(scalar_one_or_none=MagicMock(return_value=0)),
            MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[]))))
        ]

        filter_params = UserListFilterParams()
        users, total = await admin_user_service.get_users(mock_db_session, limit=10, offset=0, filter_params=filter_params)

        assert total == 0
        assert users == []

@pytest.mark.asyncio
class TestGetUserDetail:
    async def test_get_user_details_success(self, mock_db_session: AsyncSession):
        user_id = 1
        mock_user = create_mock_user(user_id, "detail@example.com")
        mock_user.profile = create_mock_user_profile(user_id)
        mock_user.wallets = [create_mock_wallet(user_id, "BTC"), create_mock_wallet(user_id, "ETH")]
        mock_user.kyc_verification = create_mock_kyc(user_id)

        # Mock the execution of the select query
        mock_result = MagicMock()
        mock_result.scalars.return_value.one_or_none.return_value = mock_user
        mock_db_session.execute.return_value = mock_result

        user = await admin_user_service.get_user_details(mock_db_session, user_id=user_id)

        assert user is not None
        assert user.id == user_id
        assert user.profile is not None
        assert len(user.wallets) == 2
        assert user.kyc_verification is not None
        mock_db_session.execute.assert_called_once()
        # Assert that options for selectinload were used (difficult to directly check on mock)

    async def test_get_user_details_not_found(self, mock_db_session: AsyncSession):
        user_id = 99
        mock_result = MagicMock()
        mock_result.scalars.return_value.one_or_none.return_value = None
        mock_db_session.execute.return_value = mock_result

        user = await admin_user_service.get_user_details(mock_db_session, user_id=user_id)

        assert user is None
        mock_db_session.execute.assert_called_once()

@pytest.mark.asyncio
class TestUpdateUserStatus:
    async def test_update_user_status_activate(self, mock_db_session: AsyncSession):
        user_id = 1
        mock_user = create_mock_user(user_id, "status@example.com", is_active=False)

        mock_db_session.get.return_value = mock_user # Mock for db.get(User, user_id)

        updated_user = await admin_user_service.update_user_status(mock_db_session, user_id=user_id, is_active=True)

        assert updated_user is not None
        assert updated_user.is_active is True
        mock_db_session.get.assert_called_once_with(User, user_id)
        mock_db_session.commit.assert_called_once()
        mock_db_session.refresh.assert_called_once_with(mock_user)
        assert mock_user.is_active is True # Check if attribute was set

    async def test_update_user_status_deactivate(self, mock_db_session: AsyncSession):
        user_id = 1
        mock_user = create_mock_user(user_id, "status@example.com", is_active=True)
        mock_db_session.get.return_value = mock_user

        updated_user = await admin_user_service.update_user_status(mock_db_session, user_id=user_id, is_active=False)

        assert updated_user is not None
        assert updated_user.is_active is False
        mock_db_session.get.assert_called_once_with(User, user_id)
        mock_db_session.commit.assert_called_once()
        mock_db_session.refresh.assert_called_once_with(mock_user)
        assert mock_user.is_active is False

    async def test_update_user_status_user_not_found(self, mock_db_session: AsyncSession):
        user_id = 99
        mock_db_session.get.return_value = None # User not found

        updated_user = await admin_user_service.update_user_status(mock_db_session, user_id=user_id, is_active=True)

        assert updated_user is None
        mock_db_session.get.assert_called_once_with(User, user_id)
        mock_db_session.commit.assert_not_called()
        mock_db_session.refresh.assert_not_called()

# Ensure file ends with a newline
