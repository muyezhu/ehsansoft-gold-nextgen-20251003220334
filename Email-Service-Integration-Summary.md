# Email Service Integration Summary

## Overview

The MelliGold NextGen platform integrates a robust email service system with multiple providers, fallback mechanisms, and health monitoring. This document outlines the implementation details, configuration options, and usage guidelines.

## Architecture

The email service follows a modular architecture with the following components:

1. **Core Email Service**: Central service that manages provider selection and fallback logic
2. **Provider Implementations**: Pluggable email providers (SES, SendGrid, Null, Dev)  
3. **Health Monitoring**: Utilities to check service status and test functionality
4. **Template Rendering**: Jinja2-based template system for consistent email formatting
5. **Error Handling**: Specialized error types for different failure scenarios

## Email Providers

### AWS SES (Simple Email Service)

Primary production email provider with high deliverability and reliability.

- **Configuration**: Requires AWS access key, secret key, and region
- **Features**: Supports attachments, HTML content, CC/BCC recipients
- **Retry Logic**: Automatic retry with exponential backoff for transient errors

### SendGrid

Alternative provider for cases where SES may be unavailable or rate-limited.

- **Configuration**: Requires SendGrid API key
- **Features**: Supports template-based emails, categories, and dynamic content
- **Tracking**: Inherent open and click tracking capabilities

### Null Provider

Testing provider that logs email attempts without sending actual emails.

- **Usage**: For testing in CI/CD pipelines and staging environments
- **Behavior**: Generates mock message IDs and logs email details

### Dev Provider

Development environment provider that saves emails to files for inspection.

- **Usage**: For local development to inspect email contents without sending
- **Output**: Saves metadata, text content, HTML content, and attachments to files

## Configuration

Email service configuration is managed through environment variables and settings:

```python
# AWS SES Configuration
SES_ACCESS_KEY=your-access-key
SES_SECRET_KEY=your-secret-key
SES_REGION=us-east-1

# SendGrid Configuration
SENDGRID_API_KEY=your-api-key

# General Email Settings
DEFAULT_FROM_EMAIL=noreply@melligold.com
DEFAULT_FROM_NAME=MelliGold Platform
EMAILS_ENABLED=true
EMAIL_PROVIDER_ORDER=ses,sendgrid,null
```

## Provider Fallback Mechanism

The email service implements automatic fallback between providers:

1. The service attempts to send via the first provider in `EMAIL_PROVIDER_ORDER`
2. If the send fails (except for invalid recipient or rate limiting), it tries the next provider
3. This continues until an email is sent successfully or all providers have been attempted
4. For specific errors like invalid recipients, the service fails immediately to prevent unnecessary retries

## Health Monitoring

A comprehensive health check system monitors the email service status:

- **Provider Status**: Checks if each provider is properly configured
- **Service Status**: Determines if at least one provider is available
- **Test Emails**: Capability to send test emails to verify actual functionality
- **Diagnostic Tools**: CLI utility for testing and troubleshooting

## Usage Examples

### Basic Email Sending

```python
from app.services.email import get_email_service

email_service = get_email_service()
await email_service.send_email(
    recipient=("user@example.com", "User Name"),
    subject="Your Account Summary",
    text="This is a plain text email",
    html="<h1>Hello</h1><p>This is an HTML email</p>"
)
```

### Template-Based Email

```python
await email_service.send_email(
    recipient=("user@example.com", "User Name"),
    subject="Welcome to MelliGold",
    template="welcome.html",
    context={
        "name": "User Name",
        "activation_link": "https://example.com/activate/token"
    }
)
```

### Health Check

```python
from app.services.email.health import EmailHealthCheck

email_service = get_email_service()
health_check = EmailHealthCheck(email_service)
health_status = await health_check.check_service()

print(f"Email service status: {'healthy' if health_status['status'] else 'unhealthy'}")
```

## Error Handling

The email service provides specialized error types for different scenarios:

- `SendEmailError`: General error when sending fails
- `TemplateError`: Error when rendering an email template
- `ConfigurationError`: Error in service configuration
- `RateLimitError`: Provider rate limit exceeded
- `InvalidRecipientError`: Invalid recipient email address
- `MailerNotAvailableError`: No email providers available
- `AttachmentError`: Error processing email attachments

## Testing Tools

A command-line utility is provided for testing and diagnostics:

```bash
# Check overall service health
python -m app.services.email.test_email --check

# Send test email with specific provider
python -m app.services.email.test_email --send user@example.com --provider ses

# Output results as JSON for programmatic use
python -m app.services.email.test_email --check --json
```

## Implementation Details

### Email Templates

Email templates are stored in the `app/emails` directory and use Jinja2 templating:

- `base.html`: Base template with common styling and structure
- `welcome.html`: New user welcome email template
- `reset_password.html`: Password reset template
- `verification.html`: Email verification template

### Queue System

The email service supports queueing emails for background processing:

- Non-priority emails can be queued for later sending
- Priority emails (like verification, password reset) are sent immediately
- Queue processing is handled by background workers

## Security Considerations

- No credentials are exposed in logs or error messages
- Email templates use autoescape to prevent XSS
- Provider-specific security features (SPF, DKIM, DMARC) are configured in the provider services
- Email content is sanitized to prevent injection attacks
- Attachments are validated before sending

## Development Guidelines

When working with the email service:

1. Use the Dev provider in local development to inspect emails
2. Add new email templates to the `app/emails` directory
3. Use unit tests to verify email sending works correctly
4. Always handle email errors gracefully in the UI

## Integration with User Workflows

The email service is integrated with several user workflows:

- **Account Verification**: Emails with verification links
- **Password Reset**: Secure password reset flows
- **Transaction Notifications**: Order confirmations and status updates
- **Security Alerts**: Login from new device, security settings changes
- **Marketing Communications**: Newsletters and promotional content (opt-in only)

## Monitoring and Alerts

The platform includes monitoring for the email service:

- Email sending failures are logged and alerted
- Provider availability is monitored
- Bounce and complaint rates are tracked
- Delivery metrics are available in the admin dashboard

## Conclusion

The email service provides a robust, fault-tolerant system for sending emails from the MelliGold NextGen platform. With multiple provider support, comprehensive error handling, and health monitoring, it ensures reliable email delivery for all platform communications. 