"""Email service health check utility."""

import asyncio
import logging
from typing import Dict, List, Optional, Tuple, Union

from app.core.config import settings
from app.services.email import EmailService, ProviderType
from app.services.email.errors import EmailError, SendEmailError

# Configure logger
logger = logging.getLogger("app.email.health")

class EmailHealthCheck:
    """Health check utility for email service."""
    
    def __init__(self, email_service: EmailService):
        """Initialize with email service instance."""
        self.email_service = email_service
        
    async def check_provider(self, provider_type: ProviderType) -> Dict[str, Union[bool, str]]:
        """
        Check if a specific email provider is working correctly.
        
        Args:
            provider_type: The provider type to check
            
        Returns:
            Dictionary with health check results
        """
        if provider_type not in self.email_service.providers:
            return {
                "status": False,
                "provider": provider_type,
                "message": f"Provider {provider_type} not configured",
                "details": None
            }
            
        provider = self.email_service.providers[provider_type]
        test_recipient = ("test@example.com", "Test User")
        test_subject = f"Email Provider Test - {provider_type}"
        test_content = f"This is a test email from {provider_type} provider health check"
        
        try:
            # Only use NULL provider for actual test to avoid sending real emails
            if provider_type == ProviderType.NULL:
                message_id = await provider.send_email(
                    recipient=test_recipient,
                    sender=(settings.DEFAULT_FROM_EMAIL, settings.DEFAULT_FROM_NAME),
                    subject=test_subject,
                    text=test_content
                )
                return {
                    "status": True,
                    "provider": provider_type,
                    "message": f"Provider {provider_type} is healthy",
                    "details": {"message_id": message_id}
                }
            else:
                # For non-NULL providers, just check if they're initialized
                return {
                    "status": True,
                    "provider": provider_type,
                    "message": f"Provider {provider_type} is configured",
                    "details": None
                }
        except Exception as e:
            logger.error(f"Email provider health check failed for {provider_type}: {str(e)}")
            return {
                "status": False,
                "provider": provider_type,
                "message": f"Provider {provider_type} check failed",
                "details": {"error": str(e)}
            }
            
    async def check_all_providers(self) -> List[Dict[str, Union[bool, str]]]:
        """
        Check all configured email providers.
        
        Returns:
            List of dictionaries with health check results for each provider
        """
        results = []
        for provider_type in self.email_service.provider_order:
            result = await self.check_provider(provider_type)
            results.append(result)
            
        return results
        
    async def check_service(self) -> Dict[str, Union[bool, str, List]]:
        """
        Check overall email service health.
        
        Returns:
            Dictionary with service health check results
        """
        provider_results = await self.check_all_providers()
        
        # Service is healthy if at least one provider is healthy
        service_healthy = any(result["status"] for result in provider_results)
        
        return {
            "status": service_healthy,
            "message": "Email service is healthy" if service_healthy else "Email service is unhealthy",
            "enabled": settings.EMAILS_ENABLED,
            "providers": provider_results
        }
        
    async def send_test_email(
        self, 
        recipient: Tuple[str, Optional[str]],
        forced_provider: Optional[ProviderType] = None
    ) -> Dict[str, Union[bool, str]]:
        """
        Send a test email to verify service functionality.
        
        Args:
            recipient: Tuple of (email, name)
            forced_provider: Optional provider to use
            
        Returns:
            Dictionary with test results
        """
        test_subject = "Email Service Test"
        test_html = """
        <html>
        <body>
            <h1>Email Service Test</h1>
            <p>This is a test email sent to verify the email service functionality.</p>
            <p>If you received this email, the email service is working correctly.</p>
            <p>Timestamp: {timestamp}</p>
        </body>
        </html>
        """.format(timestamp=asyncio.current_task().get_name())
        
        try:
            # If forced provider, use that specific provider
            if forced_provider:
                if forced_provider not in self.email_service.providers:
                    return {
                        "status": False,
                        "message": f"Provider {forced_provider} not configured",
                        "details": None
                    }
                    
                provider = self.email_service.providers[forced_provider]
                message_id = await provider.send_email(
                    recipient=recipient,
                    sender=(settings.DEFAULT_FROM_EMAIL, settings.DEFAULT_FROM_NAME),
                    subject=test_subject,
                    html=test_html
                )
            else:
                # Use the email service to try all providers with fallback
                message_id = await self.email_service.send_email(
                    recipient=recipient,
                    subject=test_subject,
                    html=test_html,
                    priority=True,
                    queue=False
                )
                
            return {
                "status": True,
                "message": "Test email sent successfully",
                "details": {
                    "message_id": message_id,
                    "recipient": recipient[0],
                    "provider": forced_provider or "auto-selected"
                }
            }
                
        except EmailError as e:
            logger.error(f"Test email sending failed: {str(e)}")
            return {
                "status": False,
                "message": "Test email sending failed",
                "details": {"error": str(e)}
            } 