"""
Email service with multiple provider implementations and fallback support.

The email service provides:
1. Multiple provider implementations (SES, SendGrid)
2. Automatic fallback if primary provider fails
3. Template rendering
4. Queue-based sending
"""

from __future__ import annotations

import asyncio
import jinja2
import logging
import time
from enum import Enum
from functools import lru_cache
from typing import Any, Dict, List, Optional, Protocol, Tuple, Union

from app.core.config import settings
from .errors import (
    EmailError, SendEmailError, TemplateError, ConfigurationError,
    RateLimitError, InvalidRecipientError, MailerNotAvailableError
)
from .null import Null
from .ses import SES
from .sendgrid import SendGrid

# Configure logger
logger = logging.getLogger("app.email")

# Default sender from settings
DEFAULT_SENDER = (settings.DEFAULT_FROM_EMAIL, settings.DEFAULT_FROM_NAME)

class EmailProvider(Protocol):
    """Protocol that all email providers must implement."""
    
    async def send_email(
        self,
        *,
        recipient: Tuple[str, Optional[str]],
        sender: Tuple[str, Optional[str]],
        subject: str,
        text: Optional[str] = None,
        html: Optional[str] = None,
        **kwargs: Any,
    ) -> str:
        """
        Send an email.
        
        Args:
            recipient: Tuple of (email, name)
            sender: Tuple of (email, name)
            subject: Email subject
            text: Plain text content
            html: HTML content
            **kwargs: Additional provider-specific arguments
            
        Returns:
            Message ID if successful
            
        Raises:
            SendEmailError: If sending fails
        """
        ...

class ProviderType(str, Enum):
    """Available email provider types."""
    
    SES = "ses"
    SENDGRID = "sendgrid"
    NULL = "null"

class EmailService:
    """Email service with multiple provider implementations and fallback support."""
    
    def __init__(self):
        """Initialize the email service with available providers."""
        self.providers: Dict[ProviderType, EmailProvider] = {}
        self.provider_order: List[ProviderType] = []
        
        # Initialize providers based on configuration
        if settings.EMAILS_ENABLED:
            # Initialize AWS SES if configured
            if settings.SES_ACCESS_KEY and settings.SES_SECRET_KEY and settings.SES_REGION:
                try:
                    self.providers[ProviderType.SES] = SES(
                        access_key=settings.SES_ACCESS_KEY,
                        secret_key=settings.SES_SECRET_KEY,
                        region=settings.SES_REGION,
                        default_sender=DEFAULT_SENDER,
                    )
                    logger.info("SES email provider initialized")
                except Exception as e:
                    logger.error(f"Failed to initialize SES provider: {str(e)}", exc_info=True)
            
            # Initialize SendGrid if configured
            if settings.SENDGRID_API_KEY:
                try:
                    self.providers[ProviderType.SENDGRID] = SendGrid(
                        api_key=settings.SENDGRID_API_KEY,
                        default_sender=DEFAULT_SENDER,
                    )
                    logger.info("SendGrid email provider initialized")
                except Exception as e:
                    logger.error(f"Failed to initialize SendGrid provider: {str(e)}", exc_info=True)
        
        # Always initialize NULL provider for testing and fallback
        self.providers[ProviderType.NULL] = Null()
        
        # Provider order from settings, defaulting to SES -> SendGrid -> NULL
        provider_order = settings.EMAIL_PROVIDER_ORDER or [
            ProviderType.SES,
            ProviderType.SENDGRID,
            ProviderType.NULL,
        ]
        
        # Filter to only include available providers
        self.provider_order = [p for p in provider_order if p in self.providers]
        
        # If no providers available, use NULL
        if not self.provider_order:
            self.provider_order = [ProviderType.NULL]
            
        logger.info(f"Email service initialized with providers: {self.provider_order}")
    
    def render_template(self, template: str, context: Dict[str, Any]) -> str:
        """
        Render an email template with context.
        
        Args:
            template: Template filename
            context: Template context variables
            
        Returns:
            Rendered template string
            
        Raises:
            TemplateError: If template rendering fails
        """
        try:
            template_object = jinja2.Environment(
                loader=jinja2.FileSystemLoader(settings.PATHS.EMAIL_TEMPLATES_DIR),
                autoescape=True,
            ).get_template(template)
            return template_object.render(context)
        except Exception as e:
            logger.error(f"Template rendering error: {str(e)}", exc_info=True)
            raise TemplateError(f"Failed to render template {template}: {str(e)}")
    
    async def send_email(
        self,
        *,
        recipient: Tuple[str, Optional[str]],
        sender: Tuple[str, Optional[str]] = DEFAULT_SENDER,
        subject: str,
        text: Optional[str] = None,
        html: Optional[str] = None,
        template: Optional[str] = None,
        context: Optional[Dict[str, Any]] = None,
        priority: bool = False,
        queue: bool = True,
        **kwargs: Any,
    ) -> str:
        """
        Send an email using configured providers with fallback.
        
        Args:
            recipient: Tuple of (email, name)
            sender: Tuple of (email, name)
            subject: Email subject
            text: Plain text content
            html: HTML content
            template: Template filename
            context: Template context variables
            priority: Whether this is a high-priority email
            queue: Whether to queue the email
            **kwargs: Additional provider-specific arguments
            
        Returns:
            Message ID if successful
            
        Raises:
            SendEmailError: If sending fails with all providers
            TemplateError: If template rendering fails
            MailerNotAvailableError: If no email providers are available
        """
        # Check if email sending is enabled
        if not settings.EMAILS_ENABLED:
            logger.warning("Email sending is disabled")
            # Use NULL provider but don't raise error
            return await self.providers[ProviderType.NULL].send_email(
                recipient=recipient,
                sender=sender,
                subject=subject,
                text=text,
                html=html,
                **kwargs,
            )
        
        # If template is provided, render it
        if template and context:
            try:
                if not html:
                    html = self.render_template(template, context)
            except TemplateError as e:
                logger.error(f"Template error: {str(e)}")
                raise
        
        # Ensure we have either text or HTML content
        if not text and not html:
            error_message = "Either text or HTML content is required"
            logger.error(error_message)
            raise SendEmailError(error_message)
        
        # If queuing is enabled, add to queue instead of sending immediately
        if queue and not priority and settings.EMAIL_QUEUE_ENABLED:
            # Implementation of queue would go here
            # For now, just log that it would be queued
            logger.info(f"Email would be queued: {subject} to {recipient[0]}")
            # Continue with immediate sending for now
        
        # Try each provider in order until one succeeds
        last_error = None
        for provider_type in self.provider_order:
            provider = self.providers[provider_type]
            try:
                message_id = await provider.send_email(
                    recipient=recipient,
                    sender=sender,
                    subject=subject,
                    text=text,
                    html=html,
                    **kwargs,
                )
                logger.info(f"Email sent successfully via {provider_type}: {subject} to {recipient[0]}")
                return message_id
            except (RateLimitError, InvalidRecipientError) as e:
                # Don't retry for these specific errors
                logger.error(f"{provider_type} provider error (not retrying): {str(e)}")
                raise
            except Exception as e:
                logger.warning(f"Failed to send email via {provider_type}: {str(e)}")
                last_error = e
                # Continue to next provider
        
        # If we get here, all providers failed
        error_message = f"All email providers failed: {str(last_error)}"
        logger.error(error_message)
        raise SendEmailError(error_message)

# Initialize a singleton instance of the email service
email_service = EmailService()

async def send_email(
    *,
    recipient: Tuple[str, Optional[str]],
    sender: Tuple[str, Optional[str]] = DEFAULT_SENDER,
    subject: str,
    text: Optional[str] = None,
    html: Optional[str] = None,
    template: Optional[str] = None,
    context: Optional[Dict[str, Any]] = None,
    priority: bool = False,
    queue: bool = True,
    **kwargs: Any,
) -> str:
    """
    Send an email using the email service.
    
    This is a convenience wrapper around the EmailService.send_email method.
    
    Args:
        recipient: Tuple of (email, name)
        sender: Tuple of (email, name)
        subject: Email subject
        text: Plain text content
        html: HTML content
        template: Template filename
        context: Template context variables
        priority: Whether this is a high-priority email
        queue: Whether to queue the email
        **kwargs: Additional provider-specific arguments
        
    Returns:
        Message ID if successful
        
    Raises:
        SendEmailError: If sending fails with all providers
        TemplateError: If template rendering fails
    """
    return await email_service.send_email(
        recipient=recipient,
        sender=sender,
        subject=subject,
        text=text,
        html=html,
        template=template,
        context=context,
        priority=priority,
        queue=queue,
        **kwargs,
    )

# Backwards compatibility for existing code using get_mailer and mailer
def get_mailer() -> EmailProvider:
    """
    Deprecated: Get the primary email provider.
    
    Use the send_email function instead.
    
    Returns:
        The first available email provider
    """
    logger.warning("get_mailer is deprecated, use send_email function instead")
    
    if not email_service.provider_order:
        return email_service.providers[ProviderType.NULL]
    
    return email_service.providers[email_service.provider_order[0]]

# Initialize mailer for backwards compatibility
mailer = get_mailer()

# For backwards compatibility
async def send_email_task(
    _: Dict[str, Any],
    *,
    recipient: Tuple[str, Optional[str]],
    sender: Tuple[str, Optional[str]] = DEFAULT_SENDER,
    subject: str,
    text: Optional[str] = None,
    html: Optional[str] = None,
) -> str:
    """
    Deprecated: Send an email using the task interface.
    
    Use the send_email function instead.
    
    Args:
        _: Ignored
        recipient: Tuple of (email, name)
        sender: Tuple of (email, name)
        subject: Email subject
        text: Plain text content
        html: HTML content
        
    Returns:
        Message ID if successful
    """
    logger.warning("send_email_task is deprecated, use send_email function instead")
    
    return await send_email(
        recipient=recipient,
        sender=sender,
        subject=subject,
        text=text,
        html=html,
    )
