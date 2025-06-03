import pytest
from unittest.mock import AsyncMock, call # call for checking commit order if needed
from app.services.notifications import _save_notification_to_db
from app.models.notification import Notification, NotificationType, NotificationPriority
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Dict, Any # For metadata type hint

# Configure pytest to recognize asyncio tests if not already configured elsewhere
pytestmark = pytest.mark.asyncio


async def test_save_notification_to_db_basic():
    """
    Test basic notification creation with default priority and no optional fields.
    """
    mock_db_session = AsyncMock(spec=AsyncSession)

    # To simulate refresh populating the ID
    async def mock_refresh(instance):
        instance.id = 1 # Simulate DB assigning an ID
        instance.created_at = "dummy_timestamp" # Simulate DB setting timestamp
        instance.updated_at = "dummy_timestamp" # Simulate DB setting timestamp
        # is_read, is_archived have defaults in model, no need to set here unless testing override
        return None

    mock_db_session.refresh = mock_refresh

    user_id_val = 123
    title_val = "Test Title Basic"
    message_val = "Test message content basic"
    notif_type_val = NotificationType.SYSTEM

    # Call the function
    saved_notification = await _save_notification_to_db(
        db=mock_db_session,
        user_id=user_id_val,
        title=title_val,
        message=message_val,
        notification_type=notif_type_val
    )

    # Assert db calls
    mock_db_session.add.assert_called_once()
    added_instance = mock_db_session.add.call_args[0][0]

    assert isinstance(added_instance, Notification)
    assert added_instance.user_id == user_id_val
    assert added_instance.title == title_val
    assert added_instance.content == message_val
    assert added_instance.type == notif_type_val
    assert added_instance.priority == NotificationPriority.MEDIUM  # Default priority
    assert added_instance.reference_id is None
    assert added_instance.reference_type is None
    assert added_instance.metadata is None
    assert added_instance.is_read is False # Default from model

    # Check that commit was called after add
    # Note: Exact call order checking can be brittle. Focus on calls being made.
    # If using mock_calls: mock_db_session.mock_calls == [call.add(added_instance), call.commit(), call.refresh(added_instance)]
    mock_db_session.commit.assert_called_once()
    # Check refresh was called with the instance that was added
    # Refresh is called after commit in the function
    # Ensure refresh is called after commit by checking call_args if necessary, or trust mock_calls order if that's more robust
    # For now, just assert it was called with the right instance.
    # Get the actual call object for refresh to check its argument
    refresh_call_args = mock_db_session.refresh.call_args
    assert refresh_call_args is not None, "refresh was not called"
    assert refresh_call_args[0][0] is added_instance, "refresh not called with the correct instance"

    assert saved_notification is added_instance
    assert saved_notification.id == 1 # Check if ID was set by mock_refresh


async def test_save_notification_to_db_all_params():
    """
    Test notification creation with all optional parameters provided.
    """
    mock_db_session = AsyncMock(spec=AsyncSession)

    async def mock_refresh(instance):
        instance.id = 2
        instance.created_at = "dummy_timestamp_all"
        instance.updated_at = "dummy_timestamp_all"
        return None
    mock_db_session.refresh = mock_refresh

    user_id_val = 456
    title_val = "Test Title All Params"
    message_val = "Test message content all params"
    notif_type_val = NotificationType.TRANSACTION
    priority_val = NotificationPriority.HIGH
    reference_id_val = "ref123"
    reference_type_val = "order"
    metadata_val: Dict[str, Any] = {"key1": "value1"}
    action_url_val = "https://example.com/action"

    expected_final_metadata = {"key1": "value1", "action_url": action_url_val}

    # Call the function
    saved_notification = await _save_notification_to_db(
        db=mock_db_session,
        user_id=user_id_val,
        title=title_val,
        message=message_val,
        notification_type=notif_type_val,
        priority=priority_val,
        reference_id=reference_id_val,
        reference_type=reference_type_val,
        metadata=metadata_val,
        action_url=action_url_val
    )

    mock_db_session.add.assert_called_once()
    added_instance = mock_db_session.add.call_args[0][0]

    assert isinstance(added_instance, Notification)
    assert added_instance.user_id == user_id_val
    assert added_instance.title == title_val
    assert added_instance.content == message_val
    assert added_instance.type == notif_type_val
    assert added_instance.priority == priority_val
    assert added_instance.reference_id == reference_id_val
    assert added_instance.reference_type == reference_type_val
    assert added_instance.metadata == expected_final_metadata
    assert added_instance.is_read is False

    mock_db_session.commit.assert_called_once()
    refresh_call_args = mock_db_session.refresh.call_args
    assert refresh_call_args is not None
    assert refresh_call_args[0][0] is added_instance

    assert saved_notification is added_instance
    assert saved_notification.id == 2


async def test_save_notification_action_url_no_metadata():
    """
    Test that action_url is correctly added to metadata when initial metadata is None.
    """
    mock_db_session = AsyncMock(spec=AsyncSession)
    mock_db_session.refresh = AsyncMock() # Simple mock for refresh

    action_url_val = "https://example.com/action-only"

    await _save_notification_to_db(
        db=mock_db_session,
        user_id=789,
        title="Action URL No Meta",
        message="Message for action_url no meta",
        notification_type=NotificationType.ADMIN,
        action_url=action_url_val,
        metadata=None # Explicitly None
    )

    mock_db_session.add.assert_called_once()
    added_instance = mock_db_session.add.call_args[0][0]

    assert isinstance(added_instance, Notification)
    assert added_instance.metadata == {"action_url": action_url_val}


async def test_save_notification_action_url_with_existing_metadata():
    """
    Test that action_url is merged into existing metadata.
    """
    mock_db_session = AsyncMock(spec=AsyncSession)
    mock_db_session.refresh = AsyncMock()

    action_url_val = "https://example.com/action-merged"
    initial_metadata: Dict[str, Any] = {"existing_key": "value", "another_key": 123}
    expected_final_metadata = {"existing_key": "value", "another_key": 123, "action_url": action_url_val}

    await _save_notification_to_db(
        db=mock_db_session,
        user_id=101,
        title="Action URL With Meta",
        message="Message for action_url with meta",
        notification_type=NotificationType.MARKETING,
        action_url=action_url_val,
        metadata=initial_metadata
    )

    mock_db_session.add.assert_called_once()
    added_instance = mock_db_session.add.call_args[0][0]

    assert isinstance(added_instance, Notification)
    assert added_instance.metadata == expected_final_metadata


async def test_save_notification_metadata_not_modified_by_action_url_if_action_url_is_none():
    """
    Test that metadata is not modified if action_url is None.
    """
    mock_db_session = AsyncMock(spec=AsyncSession)
    mock_db_session.refresh = AsyncMock()

    initial_metadata: Dict[str, Any] = {"existing_key": "value"}

    await _save_notification_to_db(
        db=mock_db_session,
        user_id=112,
        title="No Action URL",
        message="Message for no action_url",
        notification_type=NotificationType.NEWS,
        action_url=None, # Explicitly None
        metadata=initial_metadata
    )

    mock_db_session.add.assert_called_once()
    added_instance = mock_db_session.add.call_args[0][0]

    assert isinstance(added_instance, Notification)
    assert added_instance.metadata == initial_metadata # Should be unchanged


async def test_save_notification_empty_metadata_and_no_action_url():
    """
    Test that metadata remains None if initial metadata is None and action_url is None.
    """
    mock_db_session = AsyncMock(spec=AsyncSession)
    mock_db_session.refresh = AsyncMock()

    await _save_notification_to_db(
        db=mock_db_session,
        user_id=113,
        title="No Meta No Action",
        message="Message for no meta no action",
        notification_type=NotificationType.PRICE_ALERT,
        action_url=None,
        metadata=None
    )

    mock_db_session.add.assert_called_once()
    added_instance = mock_db_session.add.call_args[0][0]

    assert isinstance(added_instance, Notification)
    assert added_instance.metadata is None

```
