"""
External service clients with circuit breaker pattern.

This package provides clients for external services with built-in
circuit breaker pattern, retry logic, and error handling.
"""

from app.ext_services.base_client import BaseServiceClient, ServiceResponse
from app.ext_services.price_feed import PriceFeedClient, PriceData
from app.ext_services.payment_gateway import PaymentGatewayClient, PaymentRequest, PaymentResponse
from app.ext_services.kyc_provider import KYCProviderClient, KYCApplicant, KYCResponse

# For convenience, provide factory functions to get configured clients

def get_price_feed_client() -> PriceFeedClient:
    """Get a configured price feed client."""
    return PriceFeedClient()

def get_payment_gateway_client(provider: str = None) -> PaymentGatewayClient:
    """
    Get a configured payment gateway client.
    
    Args:
        provider: Optional provider name override
        
    Returns:
        Configured PaymentGatewayClient
    """
    return PaymentGatewayClient(gateway_provider=provider)

def get_kyc_provider_client(provider: str = None) -> KYCProviderClient:
    """
    Get a configured KYC provider client.
    
    Args:
        provider: Optional provider name override
        
    Returns:
        Configured KYCProviderClient
    """
    return KYCProviderClient(provider=provider)

__all__ = [
    "BaseServiceClient",
    "ServiceResponse",
    "PriceFeedClient",
    "PriceData",
    "PaymentGatewayClient",
    "PaymentRequest",
    "PaymentResponse",
    "KYCProviderClient",
    "KYCApplicant",
    "KYCResponse",
    "get_price_feed_client",
    "get_payment_gateway_client",
    "get_kyc_provider_client",
] 