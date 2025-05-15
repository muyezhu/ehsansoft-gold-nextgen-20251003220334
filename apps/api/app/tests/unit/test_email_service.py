"""
Unit tests for the enhanced email service with multiple providers.

Tests cover:
1. Fallback mechanism
2. Error handling
3. Template rendering
4. Provider selection
"""

import asyncio
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from typing import Dict, Any, Tuple, Optional

from app.services.email import (
    EmailService, ProviderType, send_email, email_service,
    SendEmailError, TemplateError, RateLimitError, InvalidRecipientError
)
from app.core.config import settings

# Test data
TEST_RECIPIENT = ("user@example.com", "Test User")
TEST_SENDER = ("noreply@example.com", "Test Sender")
TEST_SUBJECT = "Test Email"
TEST_TEXT = "This is a test email."
TEST_HTML = "<p>This is a test HTML email.</p>"
TEST_TEMPLATE = "test_template.html"
TEST_CONTEXT = {"name": "Test User", "url": "https://example.com"}
TEST_MESSAGE_ID = "test-message-id-123"

@pytest.fixture
def mock_ses_provider():
    """Mock SES provider."""
    with patch("app.services.email.SES") as mock:
        mock_instance = AsyncMock()
        mock_instance.send_email = AsyncMock(return_value=TEST_MESSAGE_ID)
        mock.return_value = mock_instance
        yield mock

@pytest.fixture
def mock_sendgrid_provider():
    """Mock SendGrid provider."""
    with patch("app.services.email.SendGrid") as mock:
        mock_instance = AsyncMock()
        mock_instance.send_email = AsyncMock(return_value=TEST_MESSAGE_ID)
        mock.return_value = mock_instance
        yield mock

@pytest.fixture
def mock_null_provider():
    """Mock Null provider."""
    with patch("app.services.email.Null") as mock:
        mock_instance = AsyncMock()
        mock_instance.send_email = AsyncMock(return_value="null-message-id")
        mock.return_value = mock_instance
        yield mock

@pytest.fixture
def mock_settings():
    """Mock settings for email service."""
    original_settings = {}
    
    # Save original settings
    original_settings["EMAILS_ENABLED"] = settings.EMAILS_ENABLED
    original_settings["SES_ACCESS_KEY"] = settings.SES_ACCESS_KEY
    original_settings["SES_SECRET_KEY"] = settings.SES_SECRET_KEY
    original_settings["SES_REGION"] = settings.SES_REGION
    original_settings["SENDGRID_API_KEY"] = settings.SENDGRID_API_KEY
    original_settings["EMAIL_PROVIDER_ORDER"] = getattr(settings, "EMAIL_PROVIDER_ORDER", None)
    original_settings["DEFAULT_FROM_EMAIL"] = settings.DEFAULT_FROM_EMAIL
    original_settings["DEFAULT_FROM_NAME"] = settings.DEFAULT_FROM_NAME
    
    # Set test settings
    settings.EMAILS_ENABLED = True
    settings.SES_ACCESS_KEY = "test-access-key"
    settings.SES_SECRET_KEY = "test-secret-key"
    settings.SES_REGION = "us-east-1"
    settings.SENDGRID_API_KEY = "test-sendgrid-api-key"
    settings.EMAIL_PROVIDER_ORDER = [ProviderType.SES, ProviderType.SENDGRID, ProviderType.NULL]
    settings.DEFAULT_FROM_EMAIL = "noreply@example.com"
    settings.DEFAULT_FROM_NAME = "Test Sender"
    
    yield settings
    
    # Restore original settings
    for key, value in original_settings.items():
        setattr(settings, key, value)

@pytest.fixture
def email_service_instance(mock_ses_provider, mock_sendgrid_provider, mock_null_provider, mock_settings):
    """Create a test instance of EmailService."""
    service = EmailService()
    return service

@pytest.mark.asyncio
async def test_send_email_success(email_service_instance):
    """Test successful email sending."""
    # Get the mock SES provider instance
    mock_ses = email_service_instance.providers[ProviderType.SES]
    
    # Send an email
    message_id = await email_service_instance.send_email(
        recipient=TEST_RECIPIENT,
        sender=TEST_SENDER,
        subject=TEST_SUBJECT,
        text=TEST_TEXT,
        html=TEST_HTML,
    )
    
    # Verify SES provider was called
    mock_ses.send_email.assert_called_once()
    assert message_id == TEST_MESSAGE_ID

@pytest.mark.asyncio
async def test_fallback_mechanism(email_service_instance):
    """Test fallback to next provider when primary fails."""
    # Configure primary provider to fail
    mock_ses = email_service_instance.providers[ProviderType.SES]
    mock_ses.send_email.side_effect = SendEmailError("SES test error")
    
    # Get the mock SendGrid provider instance
    mock_sendgrid = email_service_instance.providers[ProviderType.SENDGRID]
    
    # Send an email
    message_id = await email_service_instance.send_email(
        recipient=TEST_RECIPIENT,
        sender=TEST_SENDER,
        subject=TEST_SUBJECT,
        text=TEST_TEXT,
    )
    
    # Verify SES provider was called and failed
    mock_ses.send_email.assert_called_once()
    
    # Verify SendGrid provider was called as fallback
    mock_sendgrid.send_email.assert_called_once()
    assert message_id == TEST_MESSAGE_ID

@pytest.mark.asyncio
async def test_all_providers_fail(email_service_instance):
    """Test error when all providers fail."""
    # Configure all providers to fail
    for provider_type in email_service_instance.provider_order:
        provider = email_service_instance.providers[provider_type]
        provider.send_email.side_effect = SendEmailError(f"{provider_type} test error")
    
    # Attempt to send an email
    with pytest.raises(SendEmailError) as excinfo:
        await email_service_instance.send_email(
            recipient=TEST_RECIPIENT,
            sender=TEST_SENDER,
            subject=TEST_SUBJECT,
            text=TEST_TEXT,
        )
    
    # Verify error message contains the last provider's error
    assert "All email providers failed" in str(excinfo.value)
    assert "test error" in str(excinfo.value)

@pytest.mark.asyncio
async def test_no_retry_for_specific_errors(email_service_instance):
    """Test that specific errors are not retried with fallback providers."""
    # Configure primary provider to fail with InvalidRecipientError
    mock_ses = email_service_instance.providers[ProviderType.SES]
    mock_ses.send_email.side_effect = InvalidRecipientError("Invalid recipient")
    
    # Get the mock SendGrid provider instance
    mock_sendgrid = email_service_instance.providers[ProviderType.SENDGRID]
    
    # Attempt to send an email
    with pytest.raises(InvalidRecipientError):
        await email_service_instance.send_email(
            recipient=TEST_RECIPIENT,
            sender=TEST_SENDER,
            subject=TEST_SUBJECT,
            text=TEST_TEXT,
        )
    
    # Verify SES provider was called
    mock_ses.send_email.assert_called_once()
    
    # Verify SendGrid provider was NOT called
    mock_sendgrid.send_email.assert_not_called()

@pytest.mark.asyncio
async def test_template_rendering(email_service_instance):
    """Test email template rendering."""
    # Mock template rendering
    with patch.object(email_service_instance, "render_template") as mock_render:
        mock_render.return_value = TEST_HTML
        
        # Send an email with template
        await email_service_instance.send_email(
            recipient=TEST_RECIPIENT,
            sender=TEST_SENDER,
            subject=TEST_SUBJECT,
            template=TEST_TEMPLATE,
            context=TEST_CONTEXT,
        )
        
        # Verify template was rendered
        mock_render.assert_called_once_with(TEST_TEMPLATE, TEST_CONTEXT)
        
        # Verify email was sent with rendered HTML
        mock_ses = email_service_instance.providers[ProviderType.SES]
        call_kwargs = mock_ses.send_email.call_args[1]
        assert call_kwargs["html"] == TEST_HTML

@pytest.mark.asyncio
async def test_template_error(email_service_instance):
    """Test error handling when template rendering fails."""
    # Mock template rendering to fail
    with patch.object(email_service_instance, "render_template") as mock_render:
        mock_render.side_effect = TemplateError("Template rendering failed")
        
        # Attempt to send an email with template
        with pytest.raises(TemplateError):
            await email_service_instance.send_email(
                recipient=TEST_RECIPIENT,
                sender=TEST_SENDER,
                subject=TEST_SUBJECT,
                template=TEST_TEMPLATE,
                context=TEST_CONTEXT,
            )
        
        # Verify template rendering was attempted
        mock_render.assert_called_once_with(TEST_TEMPLATE, TEST_CONTEXT)

@pytest.mark.asyncio
async def test_emails_disabled(email_service_instance, mock_settings):
    """Test sending when emails are disabled."""
    # Disable emails
    settings.EMAILS_ENABLED = False
    
    # Send an email
    message_id = await email_service_instance.send_email(
        recipient=TEST_RECIPIENT,
        sender=TEST_SENDER,
        subject=TEST_SUBJECT,
        text=TEST_TEXT,
    )
    
    # Verify SES and SendGrid providers were NOT called
    mock_ses = email_service_instance.providers[ProviderType.SES]
    mock_sendgrid = email_service_instance.providers[ProviderType.SENDGRID]
    mock_ses.send_email.assert_not_called()
    mock_sendgrid.send_email.assert_not_called()
    
    # Verify Null provider was called
    mock_null = email_service_instance.providers[ProviderType.NULL]
    mock_null.send_email.assert_called_once()

@pytest.mark.asyncio
async def test_provider_order(mock_settings):
    """Test that providers are used in the configured order."""
    # Set custom provider order
    settings.EMAIL_PROVIDER_ORDER = [ProviderType.SENDGRID, ProviderType.SES, ProviderType.NULL]
    
    # Create new email service instance with custom provider order
    with patch("app.services.email.SES") as mock_ses, \
         patch("app.services.email.SendGrid") as mock_sendgrid, \
         patch("app.services.email.Null") as mock_null:
        
        # Setup mock providers
        mock_ses_instance = AsyncMock()
        mock_ses_instance.send_email = AsyncMock(return_value="ses-message-id")
        mock_ses.return_value = mock_ses_instance
        
        mock_sendgrid_instance = AsyncMock()
        mock_sendgrid_instance.send_email = AsyncMock(return_value="sendgrid-message-id")
        mock_sendgrid.return_value = mock_sendgrid_instance
        
        mock_null_instance = AsyncMock()
        mock_null_instance.send_email = AsyncMock(return_value="null-message-id")
        mock_null.return_value = mock_null_instance
        
        # Create service with custom order
        service = EmailService()
        
        # Send an email
        message_id = await service.send_email(
            recipient=TEST_RECIPIENT,
            sender=TEST_SENDER,
            subject=TEST_SUBJECT,
            text=TEST_TEXT,
        )
        
        # Verify SendGrid provider was called first (per custom order)
        mock_sendgrid_instance.send_email.assert_called_once()
        mock_ses_instance.send_email.assert_not_called()
        assert message_id == "sendgrid-message-id"

@pytest.mark.asyncio
async def test_main_send_email_function():
    """Test the main send_email function."""
    # Mock the email_service instance
    original_service = email_service
    
    try:
        # Replace with mock
        email_service_mock = AsyncMock()
        email_service_mock.send_email = AsyncMock(return_value=TEST_MESSAGE_ID)
        import app.services.email
        app.services.email.email_service = email_service_mock
        
        # Call the main function
        message_id = await send_email(
            recipient=TEST_RECIPIENT,
            sender=TEST_SENDER,
            subject=TEST_SUBJECT,
            text=TEST_TEXT,
        )
        
        # Verify email_service.send_email was called
        email_service_mock.send_email.assert_called_once_with(
            recipient=TEST_RECIPIENT,
            sender=TEST_SENDER,
            subject=TEST_SUBJECT,
            text=TEST_TEXT,
            html=None,
            template=None,
            context=None,
            priority=False,
            queue=True,
        )
        
        assert message_id == TEST_MESSAGE_ID
        
    finally:
        # Restore original
        app.services.email.email_service = original_service 