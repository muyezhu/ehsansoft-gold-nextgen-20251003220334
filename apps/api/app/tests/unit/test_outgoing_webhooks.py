"""
Unit tests for the outgoing webhooks module.
"""

import asyncio
import json
import pytest
import time
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import status
from httpx import AsyncClient, Response

from app.main import app
from app.services.outgoing_webhooks import (
    WebhookEvent, WebhookStatus, queue_webhook, handle_delivery_failure,
    WEBHOOK_QUEUE_KEY, WEBHOOK_PROCESSING_KEY, WEBHOOK_DEAD_LETTER_KEY
)


@pytest.fixture
def mock_redis_client():
    """Create a mock Redis client."""
    client = AsyncMock()
    client.lpush = AsyncMock(return_value=1)
    client.rpop = AsyncMock(return_value=None)
    client.hset = AsyncMock(return_value=True)
    client.hdel = AsyncMock(return_value=1)
    client.hget = AsyncMock(return_value=None)
    client.hexists = AsyncMock(return_value=True)
    client.hgetall = AsyncMock(return_value={})
    client.llen = AsyncMock(return_value=0)
    client.hlen = AsyncMock(return_value=0)
    return client


@pytest.mark.asyncio
async def test_queue_webhook(mock_redis_client):
    """Test queuing a webhook."""
    with patch("app.services.outgoing_webhooks.get_redis_client", return_value=mock_redis_client):
        webhook_id = await queue_webhook(
            event_type="test_event",
            url="https://example.com/webhook",
            payload={"key": "value"}
        )
        
        # Check that the webhook was added to the queue
        assert webhook_id is not None
        mock_redis_client.lpush.assert_called_once_with(WEBHOOK_QUEUE_KEY, pytest.any_string())
        
        # Verify the webhook JSON contains the correct data
        webhook_json = mock_redis_client.lpush.call_args[0][1]
        webhook_data = json.loads(webhook_json)
        assert webhook_data["event_type"] == "test_event"
        assert webhook_data["url"] == "https://example.com/webhook"
        assert webhook_data["payload"] == {"key": "value"}
        assert webhook_data["status"] == WebhookStatus.PENDING.value
        assert webhook_data["retry_count"] == 0


@pytest.mark.asyncio
async def test_handle_delivery_failure_retry(mock_redis_client):
    """Test handling a delivery failure with retry."""
    webhook = WebhookEvent(
        event_type="test_event",
        url="https://example.com/webhook",
        payload={"key": "value"},
        retry_count=0,
        max_retries=3
    )
    
    # Handle a failure that should be retried
    await handle_delivery_failure(mock_redis_client, webhook, "Connection error")
    
    # Check that the webhook was updated correctly
    assert webhook.retry_count == 1
    assert webhook.last_error == "Connection error"
    assert webhook.next_retry is not None
    assert webhook.next_retry > time.time()
    assert webhook.status == WebhookStatus.PROCESSING
    
    # Check that the webhook was updated in Redis
    mock_redis_client.hset.assert_called_once_with(
        WEBHOOK_PROCESSING_KEY,
        webhook.id,
        pytest.any_string()
    )
    
    # Webhook should not have been removed from processing
    mock_redis_client.hdel.assert_not_called()


@pytest.mark.asyncio
async def test_handle_delivery_failure_max_retries(mock_redis_client):
    """Test handling a delivery failure with max retries reached."""
    webhook = WebhookEvent(
        event_type="test_event",
        url="https://example.com/webhook",
        payload={"key": "value"},
        retry_count=5,
        max_retries=5
    )
    
    # Handle a failure that should go to dead-letter queue
    await handle_delivery_failure(mock_redis_client, webhook, "Connection error")
    
    # Check that the webhook was updated correctly
    assert webhook.retry_count == 6
    assert webhook.last_error == "Connection error"
    assert webhook.status == WebhookStatus.DEAD_LETTER
    
    # Check that the webhook was removed from processing
    mock_redis_client.hdel.assert_called_once_with(WEBHOOK_PROCESSING_KEY, webhook.id)
    
    # Check that the webhook was added to dead-letter queue
    mock_redis_client.hset.assert_called_once_with(
        WEBHOOK_DEAD_LETTER_KEY,
        webhook.id,
        pytest.any_string()
    )


@pytest.mark.asyncio
async def test_admin_webhooks_stats_endpoint():
    """Test the admin webhook stats endpoint."""
    with patch("app.dependencies.admin.require_admin_role", return_value=None), \
         patch("app.services.outgoing_webhooks.get_redis_client") as mock_get_redis:
        
        mock_redis = AsyncMock()
        mock_redis.llen.return_value = 5
        mock_redis.hlen.side_effect = [3, 2, 10]  # processing, dead-letter, history
        mock_get_redis.return_value = mock_redis
        
        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.get("/api/v1/webhooks/stats")
            
            assert response.status_code == status.HTTP_200_OK
            data = response.json()
            assert data["queue_size"] == 5
            assert data["processing_count"] == 3
            assert data["dead_letter_count"] == 2
            assert data["history_count"] == 10


@pytest.mark.asyncio
async def test_admin_replay_webhook():
    """Test replaying a webhook from the dead-letter queue."""
    webhook = WebhookEvent(
        event_type="test_event",
        url="https://example.com/webhook",
        payload={"key": "value"},
        retry_count=6,
        max_retries=5,
        status=WebhookStatus.DEAD_LETTER,
        last_error="Connection error"
    )
    
    with patch("app.dependencies.admin.require_admin_role", return_value=None), \
         patch("app.services.outgoing_webhooks.get_redis_client") as mock_get_redis:
        
        mock_redis = AsyncMock()
        mock_redis.hget.return_value = webhook.json()
        mock_get_redis.return_value = mock_redis
        
        webhook_id = webhook.id
        
        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post(f"/api/v1/webhooks/replay/{webhook_id}")
            
            assert response.status_code == status.HTTP_202_ACCEPTED
            data = response.json()
            assert data["status"] == "accepted"
            assert webhook_id in data["message"]
            
            # Check that the webhook was removed from dead-letter queue
            mock_redis.hdel.assert_called_once_with(WEBHOOK_DEAD_LETTER_KEY, webhook_id)
            
            # Check that the webhook was added back to the queue
            mock_redis.lpush.assert_called_once_with(WEBHOOK_QUEUE_KEY, pytest.any_string())
            
            # Check that the webhook was reset correctly
            webhook_json = mock_redis.lpush.call_args[0][1]
            webhook_data = json.loads(webhook_json)
            assert webhook_data["retry_count"] == 0
            assert webhook_data["status"] == WebhookStatus.PENDING.value
            assert webhook_data["next_retry"] is None
            assert webhook_data["last_attempt"] is None 