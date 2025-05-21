"""
Payment gateway client for external payment processing.

This module provides a client for interacting with payment gateways
with circuit breaker pattern for resilience.
"""
import asyncio
import json
import logging
import time
from decimal import Decimal
from typing import Dict, List, Optional, Union, Any

from pydantic import BaseModel

from app.core.config import settings
from app.ext_services.base_client import BaseServiceClient, ServiceResponse
from app.core.failure_handling import RetryStrategy

# Configure logger
logger = logging.getLogger(__name__)


class PaymentRequest(BaseModel):
    """Payment request model for gateway API."""
    amount: Decimal
    currency: str
    description: Optional[str] = None
    reference_id: str
    customer_id: Optional[str] = None
    return_url: Optional[str] = None
    callback_url: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }


class PaymentResponse(BaseModel):
    """Payment response model from gateway API."""
    payment_id: str
    status: str
    amount: Decimal
    currency: str
    redirect_url: Optional[str] = None
    error: Optional[str] = None
    provider_reference: Optional[str] = None
    
    class Config:
        json_encoders = {
            Decimal: lambda v: float(v)
        }


class PaymentGatewayClient(BaseServiceClient):
    """
    Client for payment gateway APIs.
    
    Implements circuit breaker pattern for resilience.
    """
    
    def __init__(
        self,
        service_name: str = "payment_gateway",
        gateway_provider: Optional[str] = None,
        base_url: Optional[str] = None,
        timeout: float = 15.0,  # Higher timeout for payment processing
        retry_attempts: int = 2,  # Fewer retries to avoid duplicate payments
        failure_threshold: int = 5,
        recovery_timeout: float = 120.0,  # Longer recovery for payment gateway
    ):
        """
        Initialize the payment gateway client.
        
        Args:
            service_name: Service identifier
            gateway_provider: Name of payment provider (e.g., "zarinpal", "shaparak")
            base_url: API base URL
            timeout: Request timeout in seconds
            retry_attempts: Maximum number of retry attempts
            failure_threshold: Number of failures before opening circuit
            recovery_timeout: Seconds to wait before attempting reset
        """
        # Set the gateway provider
        self.gateway_provider = gateway_provider or getattr(settings, "DEFAULT_PAYMENT_GATEWAY", "zarinpal")
        service_name = f"{service_name}_{self.gateway_provider}"
        
        # Get provider-specific URL if not explicitly provided
        if not base_url:
            setting_name = f"{self.gateway_provider.upper()}_API_URL"
            base_url = getattr(settings, setting_name, None)
            
        super().__init__(
            service_name=service_name,
            base_url=base_url,
            timeout=timeout,
            retry_attempts=retry_attempts,
            failure_threshold=failure_threshold,
            recovery_timeout=recovery_timeout
        )
        
        # Get provider-specific settings
        self.merchant_id = getattr(settings, f"{self.gateway_provider.upper()}_MERCHANT_ID", None)
        self.terminal_id = getattr(settings, f"{self.gateway_provider.upper()}_TERMINAL_ID", None)
        
        # Set webhook secret for callback verification
        self.webhook_secret = getattr(settings, f"{self.gateway_provider.upper()}_WEBHOOK_SECRET", None)
    
    async def create_payment(self, payment_request: PaymentRequest) -> PaymentResponse:
        """
        Create a new payment request.
        
        Args:
            payment_request: Payment request data
            
        Returns:
            PaymentResponse with payment details and redirect URL
            
        Raises:
            Exception if payment creation fails
        """
        # Different gateways have different API structures, adapt accordingly
        if self.gateway_provider == "zarinpal":
            return await self._create_zarinpal_payment(payment_request)
        elif self.gateway_provider == "shaparak":
            return await self._create_shaparak_payment(payment_request)
        else:
            raise ValueError(f"Unsupported payment gateway: {self.gateway_provider}")
    
    async def verify_payment(self, payment_id: str, additional_data: Optional[Dict[str, Any]] = None) -> PaymentResponse:
        """
        Verify a payment after user returns from payment gateway.
        
        Args:
            payment_id: ID of the payment to verify
            additional_data: Additional data from the gateway callback/return
            
        Returns:
            PaymentResponse with updated payment status
            
        Raises:
            Exception if payment verification fails
        """
        # Different gateways have different verification methods
        if self.gateway_provider == "zarinpal":
            return await self._verify_zarinpal_payment(payment_id, additional_data)
        elif self.gateway_provider == "shaparak":
            return await self._verify_shaparak_payment(payment_id, additional_data)
        else:
            raise ValueError(f"Unsupported payment gateway: {self.gateway_provider}")
    
    async def check_payment_status(self, payment_id: str) -> PaymentResponse:
        """
        Check the status of a payment.
        
        Args:
            payment_id: ID of the payment to check
            
        Returns:
            PaymentResponse with current payment status
            
        Raises:
            Exception if status check fails
        """
        # API endpoint varies by gateway
        if self.gateway_provider == "zarinpal":
            return await self._check_zarinpal_status(payment_id)
        elif self.gateway_provider == "shaparak":
            return await self._check_shaparak_status(payment_id)
        else:
            raise ValueError(f"Unsupported payment gateway: {self.gateway_provider}")
    
    async def refund_payment(self, payment_id: str, amount: Optional[Decimal] = None) -> ServiceResponse:
        """
        Refund a payment.
        
        Args:
            payment_id: ID of the payment to refund
            amount: Amount to refund (defaults to full amount)
            
        Returns:
            ServiceResponse with refund result
            
        Raises:
            Exception if refund fails
        """
        circuit_name = f"{self.circuit_name}_refund"
        
        # Different refund endpoints by gateway
        if self.gateway_provider == "zarinpal":
            # Zarinpal refund implementation
            body = {
                "merchant_id": self.merchant_id,
                "payment_id": payment_id
            }
            if amount:
                body["amount"] = float(amount)
                
            return await self.post(
                path="payment/refund",
                json_data=body,
                circuit_name=circuit_name,
                # Avoid retries for refund to prevent double refunds
                retry_strategy=RetryStrategy.NO_RETRY
            )
        elif self.gateway_provider == "shaparak":
            # Shaparak refund implementation
            body = {
                "terminal_id": self.terminal_id,
                "payment_id": payment_id
            }
            if amount:
                body["amount"] = float(amount)
                
            return await self.post(
                path="payments/refund",
                json_data=body,
                circuit_name=circuit_name,
                retry_strategy=RetryStrategy.NO_RETRY
            )
        else:
            raise ValueError(f"Unsupported payment gateway: {self.gateway_provider}")
    
    async def _create_zarinpal_payment(self, payment_request: PaymentRequest) -> PaymentResponse:
        """
        Create a payment with Zarinpal gateway.
        
        Args:
            payment_request: Payment request data
            
        Returns:
            PaymentResponse with Zarinpal details
        """
        # Prepare Zarinpal-specific request body
        body = {
            "merchant_id": self.merchant_id,
            "amount": float(payment_request.amount),
            "description": payment_request.description or "Payment for Melligold services",
            "callback_url": payment_request.return_url,
            "metadata": {
                "reference_id": payment_request.reference_id,
                "customer_id": payment_request.customer_id
            }
        }
        
        # Make the API request with circuit breaker
        circuit_name = f"{self.circuit_name}_create"
        response = await self.post(
            path="payment/request",
            json_data=body,
            circuit_name=circuit_name
        )
        
        # Parse the response
        if response.success and response.data:
            if "authority" in response.data and response.data.get("code") == 100:
                # Successful payment creation
                payment_id = response.data["authority"]
                
                # Construct redirect URL
                redirect_url = f"https://www.zarinpal.com/pg/StartPay/{payment_id}"
                
                return PaymentResponse(
                    payment_id=payment_id,
                    status="pending",
                    amount=payment_request.amount,
                    currency=payment_request.currency,
                    redirect_url=redirect_url,
                    provider_reference=payment_id
                )
            else:
                # Payment creation failed
                error = response.data.get("message", "Unknown error")
                logger.error(f"Zarinpal payment creation failed: {error}")
                
                return PaymentResponse(
                    payment_id=payment_request.reference_id,
                    status="failed",
                    amount=payment_request.amount,
                    currency=payment_request.currency,
                    error=error
                )
        else:
            # API call failed
            error = response.error or "API call failed"
            logger.error(f"Zarinpal API error: {error}")
            
            return PaymentResponse(
                payment_id=payment_request.reference_id,
                status="error",
                amount=payment_request.amount,
                currency=payment_request.currency,
                error=error
            )
    
    async def _verify_zarinpal_payment(
        self, 
        payment_id: str, 
        additional_data: Optional[Dict[str, Any]] = None
    ) -> PaymentResponse:
        """
        Verify a Zarinpal payment.
        
        Args:
            payment_id: Zarinpal authority code
            additional_data: Additional data from callback (including status)
            
        Returns:
            PaymentResponse with verification result
        """
        # Check if the payment was successful from callback data
        if additional_data and additional_data.get("Status") != "OK":
            # Payment was canceled or failed
            return PaymentResponse(
                payment_id=payment_id,
                status="canceled",
                amount=Decimal("0"),
                currency="IRR",
                error="Payment was canceled by user"
            )
        
        # Verify the payment with Zarinpal
        body = {
            "merchant_id": self.merchant_id,
            "authority": payment_id
        }
        
        # Get the original amount if available
        amount = None
        if additional_data and "Amount" in additional_data:
            try:
                amount = Decimal(str(additional_data["Amount"]))
                body["amount"] = float(amount)
            except (ValueError, TypeError):
                pass
        
        # Make verification request with circuit breaker
        circuit_name = f"{self.circuit_name}_verify"
        response = await self.post(
            path="payment/verify",
            json_data=body,
            circuit_name=circuit_name
        )
        
        # Parse verification response
        if response.success and response.data:
            if response.data.get("code") == 100:
                # Payment was successful
                ref_id = response.data.get("ref_id", "")
                amount = Decimal(str(response.data.get("amount", 0)))
                
                return PaymentResponse(
                    payment_id=payment_id,
                    status="completed",
                    amount=amount,
                    currency="IRR",
                    provider_reference=ref_id
                )
            else:
                # Verification failed
                error = response.data.get("message", "Verification failed")
                
                return PaymentResponse(
                    payment_id=payment_id,
                    status="failed",
                    amount=amount or Decimal("0"),
                    currency="IRR",
                    error=error,
                    provider_reference=response.data.get("ref_id")
                )
        else:
            # API call failed
            error = response.error or "Verification API call failed"
            
            return PaymentResponse(
                payment_id=payment_id,
                status="error",
                amount=amount or Decimal("0"),
                currency="IRR",
                error=error
            )
    
    async def _check_zarinpal_status(self, payment_id: str) -> PaymentResponse:
        """
        Check status of a Zarinpal payment.
        
        Args:
            payment_id: Zarinpal authority code
            
        Returns:
            PaymentResponse with current status
        """
        # Zarinpal doesn't have a direct status check endpoint
        # so we implement a verification attempt
        return await self._verify_zarinpal_payment(payment_id, None)
    
    # For Shaparak gateway, we would implement similar methods:
    # _create_shaparak_payment, _verify_shaparak_payment, _check_shaparak_status
    # Each would handle the specific API requirements of that gateway
    
    async def _create_shaparak_payment(self, payment_request: PaymentRequest) -> PaymentResponse:
        """Placeholder for Shaparak payment creation."""
        # Implementation would be similar to Zarinpal but with Shaparak-specific endpoints
        raise NotImplementedError("Shaparak gateway not implemented yet")
    
    async def _verify_shaparak_payment(self, payment_id: str, additional_data: Optional[Dict[str, Any]] = None) -> PaymentResponse:
        """Placeholder for Shaparak payment verification."""
        raise NotImplementedError("Shaparak gateway not implemented yet")
    
    async def _check_shaparak_status(self, payment_id: str) -> PaymentResponse:
        """Placeholder for Shaparak payment status check."""
        raise NotImplementedError("Shaparak gateway not implemented yet") 