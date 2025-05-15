"""Test utility to verify email service and providers."""

import asyncio
import json
import sys
from datetime import datetime
from typing import Dict, List, Optional, Union

from app.core.config import settings
from app.services.email import EmailService, ProviderType
from app.services.email.health import EmailHealthCheck


async def test_email_service() -> Dict[str, Union[bool, str, List]]:
    """
    Test the email service functionality and output results.
    
    Returns:
        Dictionary with test results
    """
    # Create email service
    email_service = EmailService()
    
    # Create health check utility
    health_check = EmailHealthCheck(email_service)
    
    # Run service health check
    service_health = await health_check.check_service()
    
    # Add timestamp
    service_health["timestamp"] = datetime.now().isoformat()
    
    # Add configuration info
    service_health["configuration"] = {
        "environment": settings.ENVIRONMENT,
        "ses_configured": bool(settings.SES_ACCESS_KEY and settings.SES_SECRET_KEY and settings.SES_REGION),
        "sendgrid_configured": bool(settings.SENDGRID_API_KEY),
        "provider_order": email_service.provider_order,
        "default_sender": (settings.DEFAULT_FROM_EMAIL, settings.DEFAULT_FROM_NAME),
    }
    
    return service_health


async def send_test_email(recipient_email: str, provider: Optional[str] = None) -> Dict[str, Union[bool, str]]:
    """
    Send a test email to the specified recipient.
    
    Args:
        recipient_email: Email address to send test to
        provider: Optional provider to use (ses, sendgrid, null)
        
    Returns:
        Dictionary with test results
    """
    # Create email service
    email_service = EmailService()
    
    # Create health check utility
    health_check = EmailHealthCheck(email_service)
    
    # Convert provider string to enum if specified
    forced_provider = None
    if provider:
        try:
            forced_provider = ProviderType(provider.lower())
        except ValueError:
            return {
                "status": False,
                "message": f"Invalid provider: {provider}. Valid options are: {', '.join([p.value for p in ProviderType])}",
                "timestamp": datetime.now().isoformat()
            }
    
    # Send test email
    result = await health_check.send_test_email(
        recipient=(recipient_email, "Test Recipient"),
        forced_provider=forced_provider
    )
    
    # Add timestamp and configuration info
    result["timestamp"] = datetime.now().isoformat()
    result["configuration"] = {
        "provider_requested": provider,
        "provider_used": str(forced_provider) if forced_provider else "auto-selected",
        "emails_enabled": settings.EMAILS_ENABLED
    }
    
    return result


async def main():
    """Run email service tests based on command line arguments."""
    import argparse
    
    parser = argparse.ArgumentParser(description="Email Service Testing Utility")
    parser.add_argument("--check", action="store_true", help="Check email service health")
    parser.add_argument("--send", metavar="EMAIL", help="Send test email to specified address")
    parser.add_argument("--provider", help="Use specific provider (ses, sendgrid, null)")
    parser.add_argument("--json", action="store_true", help="Output results as JSON")
    
    args = parser.parse_args()
    
    # Default to health check if no arguments provided
    if not (args.check or args.send):
        args.check = True
    
    # Run health check
    if args.check:
        result = await test_email_service()
        
        if args.json:
            print(json.dumps(result, indent=2))
        else:
            print("\n=== Email Service Health Check ===")
            print(f"Status: {'✅ HEALTHY' if result['status'] else '❌ UNHEALTHY'}")
            print(f"Enabled: {'✅ YES' if result['enabled'] else '❌ NO'}")
            print(f"Message: {result['message']}")
            print("\nProviders:")
            
            for provider in result["providers"]:
                status_str = "✅ AVAILABLE" if provider["status"] else "❌ UNAVAILABLE"
                print(f"  - {provider['provider']}: {status_str}")
                print(f"    {provider['message']}")
            
            print("\nConfiguration:")
            for key, value in result["configuration"].items():
                print(f"  - {key}: {value}")
    
    # Send test email
    if args.send:
        result = await send_test_email(args.send, args.provider)
        
        if args.json:
            print(json.dumps(result, indent=2))
        else:
            print("\n=== Email Test Results ===")
            print(f"Status: {'✅ SENT' if result['status'] else '❌ FAILED'}")
            print(f"Message: {result['message']}")
            
            if "details" in result and result["details"]:
                print("\nDetails:")
                for key, value in result["details"].items():
                    print(f"  - {key}: {value}")
            
            print("\nConfiguration:")
            for key, value in result["configuration"].items():
                print(f"  - {key}: {value}")


if __name__ == "__main__":
    asyncio.run(main()) 