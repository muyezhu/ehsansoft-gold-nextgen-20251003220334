"""
SMS service with multiple provider implementations.

This module provides:
1. SMS sending functionality with multiple providers
2. OTP generation and verification
3. Rate limiting and security measures
4. Failure handling with circuit breaker and retry mechanisms
"""

import logging
import random
import string
import time
from enum import Enum
from typing import Dict, Optional, Protocol, Tuple, Union, List, Any
import httpx
from pydantic import BaseModel
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from app.core.config import settings
from app.services.redis import Redis, get_redis
from app.core.failure_handling import (
    with_circuit_breaker,
    with_retry,
    RetryStrategy,
    ExternalAPIError,
    FailureType,
    external_request
)

# Configure logger
logger = logging.getLogger("app.sms")

# TTL for OTP codes in seconds (2 minutes)
OTP_TTL = 120

class SmsType(str, Enum):
    """Types of SMS messages."""
    OTP = "otp"
    MARKETING = "marketing"
    TRANSACTIONAL = "transactional"
    CRITICAL = "critical"

class SmsError(Exception):
    """Base exception for SMS-related errors."""
    pass

class SmsSendError(SmsError):
    """Failed to send SMS."""
    pass

class SmsConfigError(SmsError):
    """SMS service configuration error."""
    pass

class SmsRateLimitError(SmsError):
    """SMS sending rate limit exceeded."""
    pass

class SmsProvider(Protocol):
    """Protocol that all SMS providers must implement."""
    
    async def send_sms(
        self,
        *,
        phone_number: str,
        message: str,
        sms_type: SmsType = SmsType.TRANSACTIONAL,
        **kwargs: Any,
    ) -> Tuple[bool, str, Optional[str]]:
        """
        Send an SMS.
        
        Args:
            phone_number: Recipient phone number
            message: SMS content
            sms_type: Type of SMS
            **kwargs: Additional provider-specific arguments
            
        Returns:
            Tuple of (success, message, message_id)
            
        Raises:
            SmsSendError: If sending fails
        """
        ...

class KavenegarProvider:
    """Kavenegar SMS provider implementation for Iran."""
    
    def __init__(self, api_key: str):
        """Initialize with API key."""
        self.api_key = api_key
        self.base_url = "https://api.kavenegar.com/v1"
    
    @with_retry(
        retry_strategy=RetryStrategy.EXPONENTIAL_JITTER,
        max_attempts=3,
        initial_delay=1.0,
        retryable_exceptions=[httpx.ConnectTimeout, httpx.ReadTimeout, httpx.NetworkError, ExternalAPIError]
    )
    @with_circuit_breaker(
        name="kavenegar_sms",
        failure_threshold=5,
        recovery_timeout=60.0
    )
    async def send_sms(
        self,
        *,
        phone_number: str,
        message: str,
        sms_type: SmsType = SmsType.TRANSACTIONAL,
        **kwargs: Any,
    ) -> Tuple[bool, str, Optional[str]]:
        """
        Send SMS via Kavenegar with circuit breaker and retry protection.
        
        Args:
            phone_number: Recipient phone number (should be in international format)
            message: SMS content
            sms_type: Type of SMS
            **kwargs: Additional provider-specific arguments
            
        Returns:
            Tuple of (success, message, message_id)
            
        Raises:
            SmsSendError: If sending fails
        """
        try:
            # Normalize phone number (remove spaces, ensure starts with +)
            if not phone_number.startswith('+'):
                if phone_number.startswith('0'):
                    # Assume Iran number, convert to international format
                    phone_number = '+98' + phone_number[1:]
                else:
                    # Add + if not present
                    phone_number = '+' + phone_number
            
            # Remove any remaining spaces or dashes
            phone_number = ''.join(c for c in phone_number if c not in ' -')
            
            # Template ID for OTP if provided
            template = kwargs.get("template")
            
            if sms_type == SmsType.OTP and template:
                # Use template-based OTP sending
                url = f"{self.base_url}/{self.api_key}/verify/lookup.json"
                params = {
                    "receptor": phone_number,
                    "template": template,
                    "token": kwargs.get("token", "")
                }
                
                # Add additional tokens if provided
                for i, token_key in enumerate(["token2", "token3", "token10"], start=2):
                    if token_key in kwargs:
                        params[f"token{i}"] = kwargs[token_key]
            else:
                # Use regular SMS sending
                url = f"{self.base_url}/{self.api_key}/sms/send.json"
                params = {
                    "receptor": phone_number,
                    "message": message,
                    "type": kwargs.get("message_type", 1)  # 1=normal, 2=advertising
                }
                
                # Set sender if provided
                if "sender" in kwargs:
                    params["sender"] = kwargs["sender"]
            
            # Use the failure handling framework for the HTTP request
            response = await external_request(
                method="POST",
                url=url,
                service_name="kavenegar",
                params=params,
                timeout=10.0,
                retry_strategy=RetryStrategy.EXPONENTIAL_JITTER,
                max_attempts=3
            )
            
            data = response.json()
            
            if response.status_code == 200 and data.get("return", {}).get("status") == 200:
                # Success
                entries = data.get("entries", [])
                message_id = entries[0].get("messageid") if entries else None
                return True, "SMS sent successfully", message_id
            else:
                # Error
                error_message = data.get("return", {}).get("message", "Unknown error")
                logger.error(f"Kavenegar SMS error: {error_message}")
                raise ExternalAPIError(
                    message=f"Failed to send SMS: {error_message}",
                    service="kavenegar",
                    failure_type=FailureType.UNEXPECTED_RESPONSE,
                    status_code=response.status_code,
                    response=data
                )
                    
        except httpx.ConnectTimeout:
            logger.warning(f"Connection timeout with Kavenegar: {phone_number}")
            raise ExternalAPIError(
                message="Connection timeout with SMS provider",
                service="kavenegar",
                failure_type=FailureType.TIMEOUT
            )
            
        except httpx.ReadTimeout:
            logger.warning(f"Read timeout with Kavenegar: {phone_number}")
            raise ExternalAPIError(
                message="Read timeout with SMS provider",
                service="kavenegar",
                failure_type=FailureType.TIMEOUT
            )
            
        except httpx.NetworkError as e:
            logger.warning(f"Network error with Kavenegar: {str(e)}")
            raise ExternalAPIError(
                message=f"Network error with SMS provider: {str(e)}",
                service="kavenegar",
                failure_type=FailureType.CONNECTION_ERROR,
                original_error=e
            )
            
        except ExternalAPIError:
            # Re-raise ExternalAPIError instances
            raise
            
        except Exception as e:
            logger.error(f"Error sending SMS via Kavenegar: {str(e)}", exc_info=True)
            raise ExternalAPIError(
                message=f"SMS sending error: {str(e)}",
                service="kavenegar",
                failure_type=FailureType.UNKNOWN,
                original_error=e
            )

class MockProvider:
    """Mock SMS provider for development and testing."""
    
    async def send_sms(
        self,
        *,
        phone_number: str,
        message: str,
        sms_type: SmsType = SmsType.TRANSACTIONAL,
        **kwargs: Any,
    ) -> Tuple[bool, str, Optional[str]]:
        """
        Mock sending an SMS.
        
        Args:
            phone_number: Recipient phone number
            message: SMS content
            sms_type: Type of SMS
            **kwargs: Additional provider-specific arguments
            
        Returns:
            Tuple of (success, message, message_id)
        """
        # Generate a random message ID
        message_id = ''.join(random.choices(string.ascii_uppercase + string.digits, k=12))
        
        # Log the SMS details
        logger.info(f"MOCK SMS to {phone_number}: {message} [Type: {sms_type.value}]")
        
        # Always succeeds in mock mode
        return True, "SMS sent successfully (mock)", message_id

class SmsService:
    """SMS service with multiple provider implementations."""
    
    def __init__(self, redis: Redis):
        """Initialize the SMS service with available providers."""
        self.redis = redis
        self.primary_provider: Optional[SmsProvider] = None
        self.fallback_provider: Optional[SmsProvider] = None
        
        # Initialize providers based on configuration
        if settings.SMS_ENABLED:
            # Initialize Kavenegar if configured
            if settings.KAVENEGAR_API_KEY:
                self.primary_provider = KavenegarProvider(api_key=settings.KAVENEGAR_API_KEY)
                logger.info("Kavenegar SMS provider initialized")
        
        # Always initialize mock provider for testing and fallback
        self.fallback_provider = MockProvider()
        
        if not self.primary_provider:
            if settings.SMS_ENABLED:
                logger.warning("No SMS provider configured, using mock provider")
            self.primary_provider = self.fallback_provider
    
    async def send_sms(
        self,
        *,
        phone_number: str,
        message: str,
        sms_type: SmsType = SmsType.TRANSACTIONAL,
        fallback_on_failure: bool = True,
        **kwargs: Any,
    ) -> Tuple[bool, str, Optional[str]]:
        """
        Send an SMS using the configured provider.
        
        Args:
            phone_number: Recipient phone number
            message: SMS message
            sms_type: Type of SMS
            fallback_on_failure: Whether to try fallback provider on primary failure
            **kwargs: Additional provider-specific arguments
            
        Returns:
            Tuple of (success, message, message_id)
        """
        if not phone_number:
            return False, "No phone number provided", None
            
        # Check if we've exceeded rate limits
        rate_limited = await self._check_rate_limit(phone_number, sms_type)
        if rate_limited:
            return False, "Rate limit exceeded for SMS sending", None
            
        # Try primary provider first
        try:
            result = await self.primary_provider.send_sms(
                phone_number=phone_number,
                message=message,
                sms_type=sms_type,
                **kwargs
            )
            
            # Update rate limit counters if successful
            success, result_message, message_id = result
            if success:
                await self._update_rate_limit(phone_number, sms_type)
                return success, result_message, message_id
                
            # If not successful but not fallback_on_failure, return the result
            if not fallback_on_failure:
                return result
                
        except Exception as e:
            logger.error(f"Primary provider failed to send SMS: {str(e)}")
            
            # If not fallback_on_failure, raise the exception
            if not fallback_on_failure:
                return False, f"Primary provider error: {str(e)}", None
                
        # If we get here, primary provider failed and fallback is enabled
        logger.info(f"Trying fallback SMS provider for {phone_number}")
        try:
            result = await self.fallback_provider.send_sms(
                phone_number=phone_number,
                message=message,
                sms_type=sms_type,
                **kwargs
            )
            
            # Update rate limit counters if successful
            success, result_message, message_id = result
            if success:
                await self._update_rate_limit(phone_number, sms_type)
                
            # Return the fallback result regardless of success
            return success, f"Fallback provider: {result_message}", message_id
            
        except Exception as e:
            logger.error(f"Fallback provider also failed to send SMS: {str(e)}")
            return False, f"All SMS providers failed: {str(e)}", None
    
    async def generate_otp(self, phone_number: str) -> str:
        """
        Generate a random 6-digit OTP and store it in Redis.
        
        Args:
            phone_number: The phone number to generate OTP for
            
        Returns:
            The generated OTP code
        """
        # Generate random 6-digit code
        otp = ''.join(random.choices(string.digits, k=6))
        
        # Store in Redis with expiration
        key = f"otp:{phone_number}"
        await self.redis.set(key, otp, ex=OTP_TTL)
        
        return otp
    
    async def send_otp(self, phone_number: str) -> Tuple[bool, str, Optional[str]]:
        """
        Generate and send an OTP code to a phone number.
        
        Args:
            phone_number: The phone number to send OTP to
            
        Returns:
            Tuple of (success, message, message_id)
        """
        # Check rate limit (max 5 OTPs per phone number per hour)
        rate_key = f"otp:rate:{phone_number}"
        count = await self.redis.get(rate_key)
        
        if count and int(count) >= 5:
            return False, "Rate limit exceeded. Try again later.", None
        
        # Generate OTP
        otp = await self.generate_otp(phone_number)
        
        # Increment rate limit counter
        await self.redis.incr(rate_key)
        if not await self.redis.ttl(rate_key):
            # Set expiry if not already set
            await self.redis.expire(rate_key, 3600)  # 1 hour
        
        # Prepare message
        message = f"Your MelliGold verification code is: {otp}. Valid for {OTP_TTL // 60} minutes."
        
        # Send OTP
        if settings.KAVENEGAR_OTP_TEMPLATE:
            # Use template-based OTP sending for Kavenegar
            return await self.send_sms(
                phone_number=phone_number,
                message=message,  # Fallback message
                sms_type=SmsType.OTP,
                template=settings.KAVENEGAR_OTP_TEMPLATE,
                token=otp
            )
        else:
            # Use regular SMS sending
            return await self.send_sms(
                phone_number=phone_number,
                message=message,
                sms_type=SmsType.OTP
            )
    
    async def verify_otp(self, phone_number: str, code: str) -> bool:
        """
        Verify an OTP code for a phone number.
        
        Args:
            phone_number: The phone number to verify OTP for
            code: The OTP code to verify
            
        Returns:
            True if OTP is valid, False otherwise
        """
        # Get stored OTP
        key = f"otp:{phone_number}"
        stored_otp = await self.redis.get(key)
        
        if not stored_otp:
            logger.warning(f"No OTP found for {phone_number}")
            return False
        
        # Compare with provided code
        if stored_otp.decode('utf-8') == code:
            # OTP is valid, delete it to prevent reuse
            await self.redis.delete(key)
            return True
        
        # OTP is invalid
        logger.warning(f"Invalid OTP for {phone_number}")
        return False

# Dependency for FastAPI
async def get_sms_service(redis: Redis = get_redis()) -> SmsService:
    """
    Get the SMS service instance.
    
    Args:
        redis: Redis client instance
        
    Returns:
        SmsService instance
    """
    return SmsService(redis=redis)