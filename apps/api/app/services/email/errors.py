"""Email service error definitions."""

class EmailError(Exception):
    """Base exception for all email-related errors."""

class SendEmailError(EmailError):
    """Failed to send email due to provider error."""

class TemplateError(EmailError):
    """Error when rendering email template."""

class ConfigurationError(EmailError):
    """Error in email service configuration."""

class RateLimitError(EmailError):
    """Email sending rate limit exceeded."""

class InvalidRecipientError(EmailError):
    """Invalid recipient email address."""

class MailerNotAvailableError(EmailError):
    """Email provider service not available."""

class AttachmentError(EmailError):
    """Error with email attachment."""
