import pytest
from unittest.mock import patch, AsyncMock, MagicMock
from fastapi.testclient import TestClient

from app.main import app # Main FastAPI application
from app.models.user import User as UserModel # Actual User model for type hints
from app.models.kyc import KYCVerification as KYCVerificationModel, KYCVerificationStatus
from app.models.notification import NotificationType # For asserting the type

# Using pytest-asyncio for async tests
pytestmark = pytest.mark.asyncio

@pytest.fixture(scope="module")
def client():
    """Test client fixture."""
    return TestClient(app)

@pytest.fixture
def mock_admin_user():
    """Fixture for a mock admin user."""
    admin = MagicMock(spec=UserModel)
    admin.id = "admin_user_id_str" # Assuming User.id is string/UUID
    admin.auth0_id = "auth0|admin_test_user"
    admin.email = "admin@example.com"
    admin.full_name = "Admin User"
    admin.is_admin = True
    return admin

@pytest.fixture
def mock_kyc_verification():
    """Fixture for a mock KYCVerification object."""
    verification = MagicMock(spec=KYCVerificationModel)
    verification.id = 1 # This is an int
    verification.user_id = "user_for_kyc_id_str" # This is a string in KYCVerification model
    verification.status = KYCVerificationStatus.PENDING
    verification.applicant_id = "applicant_sumsub_id_123"
    verification.save = AsyncMock() # Mock the save method
    return verification

@pytest.fixture
def mock_target_user():
    """Fixture for the user undergoing KYC."""
    user = MagicMock(spec=UserModel)
    user.id = "user_for_kyc_id_str" # Match verification.user_id
    user.first_name = "Target"
    user.last_name = "User"
    user.email = "target@example.com"
    user.has_completed_kyc = False
    user.kyc_level = 0
    user.save = AsyncMock()
    return user


async def test_admin_approve_kyc_sends_notification(
    client: TestClient,
    mock_admin_user: MagicMock,
    mock_kyc_verification: MagicMock,
    mock_target_user: MagicMock
):
    """
    Test that approving a KYC verification sends a notification.
    """
    verification_id = mock_kyc_verification.id

    with    patch('app.routers.admin.kyc.get_current_admin_user', return_value=mock_admin_user) as mock_get_admin, \
            patch('app.routers.admin.kyc.KYCVerification.get', return_value=mock_kyc_verification) as mock_get_kyc, \
            patch('app.routers.admin.kyc.User.get', return_value=mock_target_user) as mock_get_user, \
            patch('app.routers.admin.kyc._save_notification_to_db', new_callable=AsyncMock) as mock_save_notification, \
            patch('app.routers.admin.kyc.log_admin_action', new_callable=AsyncMock) as mock_log_action:

        payload = {"status": "VERIFIED"}
        response = client.patch(f"/admin/kyc/{verification_id}", json=payload)

        assert response.status_code == 200

        mock_get_admin.assert_called_once()
        mock_get_kyc.assert_called_once_with(verification_id, db=AsyncMock()) # db is injected by Depends
        mock_get_user.assert_called_with(mock_kyc_verification.user_id, db=AsyncMock()) # Called for user update and response

        mock_kyc_verification.save.assert_called_once() # Check if kyc status update was saved
        assert mock_kyc_verification.status == KYCVerificationStatus.VERIFIED

        mock_target_user.save.assert_called_once() # Check if user.has_completed_kyc was saved
        assert mock_target_user.has_completed_kyc is True

        mock_log_action.assert_called_once()

        mock_save_notification.assert_called_once()
        call_args = mock_save_notification.call_args[1] # Get keyword arguments

        assert call_args['user_id'] == int(mock_kyc_verification.user_id) # Assert casted int
        assert call_args['title'] == "احراز هویت"
        assert "احراز هویت شما با موفقیت تایید شد." in call_args['message']
        assert call_args['notification_type'] == NotificationType.KYC
        assert call_args['reference_id'] == str(verification_id)
        assert call_args['reference_type'] == "kyc_verification"


async def test_admin_reject_kyc_sends_notification(
    client: TestClient,
    mock_admin_user: MagicMock,
    mock_kyc_verification: MagicMock,
    mock_target_user: MagicMock # User.get is still called for response construction
):
    """
    Test that rejecting a KYC verification sends a notification with the reason.
    """
    verification_id = mock_kyc_verification.id
    rejection_reason = "Document is not clear."

    with    patch('app.routers.admin.kyc.get_current_admin_user', return_value=mock_admin_user) as mock_get_admin, \
            patch('app.routers.admin.kyc.KYCVerification.get', return_value=mock_kyc_verification) as mock_get_kyc, \
            patch('app.routers.admin.kyc.User.get', return_value=mock_target_user) as mock_get_user, \
            patch('app.routers.admin.kyc._save_notification_to_db', new_callable=AsyncMock) as mock_save_notification, \
            patch('app.routers.admin.kyc.log_admin_action', new_callable=AsyncMock) as mock_log_action:

        payload = {"status": "REJECTED", "rejection_reason": rejection_reason}
        response = client.patch(f"/admin/kyc/{verification_id}", json=payload)

        assert response.status_code == 200

        mock_get_admin.assert_called_once()
        mock_get_kyc.assert_called_once_with(verification_id, db=AsyncMock())

        mock_kyc_verification.save.assert_called_once()
        assert mock_kyc_verification.status == KYCVerificationStatus.REJECTED
        assert mock_kyc_verification.rejection_reason == rejection_reason

        # User.save might not be called if has_completed_kyc is not changed for rejection
        # mock_target_user.save.assert_called_once() # This might not be true for rejection

        mock_log_action.assert_called_once()

        mock_save_notification.assert_called_once()
        call_args = mock_save_notification.call_args[1]

        assert call_args['user_id'] == int(mock_kyc_verification.user_id)
        assert call_args['title'] == "احراز هویت"
        assert rejection_reason in call_args['message']
        assert f"احراز هویت شما تایید نشد. {rejection_reason}" == call_args['message']
        assert call_args['notification_type'] == NotificationType.KYC
        assert call_args['reference_id'] == str(verification_id)
        assert call_args['reference_type'] == "kyc_verification"

```
