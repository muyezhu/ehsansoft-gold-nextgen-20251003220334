"""
KYC provider client for identity verification.

This module provides a client for interacting with KYC providers
with circuit breaker pattern for resilience.
"""
import asyncio
import json
import logging
import time
from datetime import datetime
from typing import Dict, List, Optional, Union, Any

from pydantic import BaseModel

from app.core.config import settings
from app.ext_services.base_client import BaseServiceClient, ServiceResponse
from app.core.failure_handling import RetryStrategy

# Configure logger
logger = logging.getLogger(__name__)


class KYCApplicant(BaseModel):
    """KYC applicant model for identity verification."""
    applicant_id: Optional[str] = None
    external_user_id: str
    email: str
    phone: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    dob: Optional[str] = None
    country: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


class KYCResponse(BaseModel):
    """Response model for KYC verification requests."""
    success: bool
    applicant_id: Optional[str] = None
    status: Optional[str] = None
    verification_url: Optional[str] = None
    expire_at: Optional[str] = None
    error: Optional[str] = None
    review_result: Optional[str] = None
    review_answer: Optional[str] = None
    review_rejectType: Optional[str] = None
    review_rejectLabels: Optional[List[str]] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class KYCProviderClient(BaseServiceClient):
    """
    Client for KYC provider APIs.
    
    Implements circuit breaker pattern for resilience.
    """
    
    def __init__(
        self,
        service_name: str = "kyc_provider",
        provider: Optional[str] = None,
        base_url: Optional[str] = None,
        timeout: float = 20.0,  # Higher timeout for KYC operations
        retry_attempts: int = 3,
        failure_threshold: int = 5,
        recovery_timeout: float = 90.0,
    ):
        """
        Initialize the KYC provider client.
        
        Args:
            service_name: Service identifier
            provider: KYC provider name (e.g., "sumsub", "shufti")
            base_url: API base URL
            timeout: Request timeout in seconds
            retry_attempts: Maximum number of retry attempts
            failure_threshold: Number of failures before opening circuit
            recovery_timeout: Seconds to wait before attempting reset
        """
        # Set the KYC provider
        self.provider = provider or getattr(settings, "DEFAULT_KYC_PROVIDER", "sumsub")
        service_name = f"{service_name}_{self.provider}"
        
        # Get provider-specific URL if not explicitly provided
        if not base_url:
            setting_name = f"{self.provider.upper()}_API_URL"
            base_url = getattr(settings, setting_name, None)
            
        super().__init__(
            service_name=service_name,
            base_url=base_url,
            timeout=timeout,
            retry_attempts=retry_attempts,
            failure_threshold=failure_threshold,
            recovery_timeout=recovery_timeout
        )
        
        # Get provider-specific credentials
        if self.provider == "sumsub":
            self.secret_key = getattr(settings, "SUMSUB_SECRET_KEY", None)
            self.app_token = getattr(settings, "SUMSUB_APP_TOKEN", None)
            
            # Override API key from parent with SumSub specific token
            self.api_key = self.app_token
            
        elif self.provider == "shufti":
            self.client_id = getattr(settings, "SHUFTI_CLIENT_ID", None)
            self.client_secret = getattr(settings, "SHUFTI_CLIENT_SECRET", None)
            
            # For Shufti, we'll use Basic auth
            if self.client_id and self.client_secret:
                import base64
                auth_str = f"{self.client_id}:{self.client_secret}"
                encoded = base64.b64encode(auth_str.encode()).decode()
                self.api_key = f"Basic {encoded}"
    
    async def create_applicant(self, applicant: KYCApplicant) -> KYCResponse:
        """
        Create a new KYC applicant.
        
        Args:
            applicant: Applicant data
            
        Returns:
            KYCResponse with applicant details and access URL
            
        Raises:
            Exception if applicant creation fails
        """
        # Different providers have different API structures
        if self.provider == "sumsub":
            return await self._create_sumsub_applicant(applicant)
        elif self.provider == "shufti":
            return await self._create_shufti_applicant(applicant)
        else:
            raise ValueError(f"Unsupported KYC provider: {self.provider}")
    
    async def check_applicant_status(self, applicant_id: str) -> KYCResponse:
        """
        Check the status of an applicant's verification.
        
        Args:
            applicant_id: ID of the applicant to check
            
        Returns:
            KYCResponse with current verification status
            
        Raises:
            Exception if status check fails
        """
        # Different providers have different status endpoints
        if self.provider == "sumsub":
            return await self._check_sumsub_status(applicant_id)
        elif self.provider == "shufti":
            return await self._check_shufti_status(applicant_id)
        else:
            raise ValueError(f"Unsupported KYC provider: {self.provider}")
    
    async def get_applicant_docs(self, applicant_id: str) -> ServiceResponse:
        """
        Get documents for an applicant.
        
        Args:
            applicant_id: ID of the applicant
            
        Returns:
            ServiceResponse with document data
            
        Raises:
            Exception if document retrieval fails
        """
        # Different providers have different document endpoints
        if self.provider == "sumsub":
            circuit_name = f"{self.circuit_name}_docs"
            return await self.get(
                path=f"resources/applicants/{applicant_id}/documents",
                circuit_name=circuit_name
            )
        elif self.provider == "shufti":
            circuit_name = f"{self.circuit_name}_docs"
            return await self.get(
                path=f"verification/documents/{applicant_id}",
                circuit_name=circuit_name
            )
        else:
            raise ValueError(f"Unsupported KYC provider: {self.provider}")
    
    async def _create_sumsub_applicant(self, applicant: KYCApplicant) -> KYCResponse:
        """
        Create a new applicant with SumSub.
        
        Args:
            applicant: Applicant data
            
        Returns:
            KYCResponse with SumSub details
        """
        # SumSub requires special request signing
        headers = self._get_sumsub_headers("POST", f"/resources/applicants?levelName=basic-kyc-level")
        
        # Prepare request body
        body = {
            "externalUserId": applicant.external_user_id,
            "email": applicant.email,
            "phone": applicant.phone,
            "lang": "fa" if applicant.country == "IR" else "en",
            "metadata": applicant.metadata or {}
        }
        
        # Add optional fields if provided
        if applicant.first_name:
            body["firstName"] = applicant.first_name
        if applicant.last_name:
            body["lastName"] = applicant.last_name
        if applicant.dob:
            body["dob"] = applicant.dob
        if applicant.country:
            body["country"] = applicant.country
        
        # Make the API request with circuit breaker
        circuit_name = f"{self.circuit_name}_create"
        response = await self.post(
            path="resources/applicants?levelName=basic-kyc-level",
            json_data=body,
            headers=headers,
            circuit_name=circuit_name
        )
        
        # Parse the response
        if response.success and response.data:
            # Extract applicant ID
            applicant_id = response.data.get("id")
            if not applicant_id:
                return KYCResponse(
                    success=False,
                    error="No applicant ID in response"
                )
            
            # Generate access token for the verification URL
            token_response = await self._generate_sumsub_access_token(applicant_id)
            if not token_response.success:
                return KYCResponse(
                    success=False,
                    applicant_id=applicant_id,
                    error=f"Failed to generate access token: {token_response.error}"
                )
            
            # Extract token and create verification URL
            token = token_response.data.get("token")
            if not token:
                return KYCResponse(
                    success=False,
                    applicant_id=applicant_id,
                    error="No token in access token response"
                )
            
            # Base verification URL
            verification_url = f"https://verify.sumsub.com/{token}"
            
            return KYCResponse(
                success=True,
                applicant_id=applicant_id,
                status="pending",
                verification_url=verification_url,
                created_at=datetime.utcnow().isoformat()
            )
        else:
            # API call failed
            error = response.error or "API call failed"
            return KYCResponse(
                success=False,
                error=error
            )
    
    async def _check_sumsub_status(self, applicant_id: str) -> KYCResponse:
        """
        Check verification status with SumSub.
        
        Args:
            applicant_id: SumSub applicant ID
            
        Returns:
            KYCResponse with current status
        """
        # SumSub requires special request signing
        headers = self._get_sumsub_headers("GET", f"/resources/applicants/{applicant_id}/status")
        
        # Make the API request with circuit breaker
        circuit_name = f"{self.circuit_name}_status"
        response = await self.get(
            path=f"resources/applicants/{applicant_id}/status",
            headers=headers,
            circuit_name=circuit_name
        )
        
        # Parse the response
        if response.success and response.data:
            # Extract status information
            review_result = response.data.get("reviewResult", {})
            status = review_result.get("reviewAnswer", "pending")
            
            if status == "GREEN":
                # Approved
                return KYCResponse(
                    success=True,
                    applicant_id=applicant_id,
                    status="approved",
                    review_result=review_result.get("reviewResult"),
                    review_answer=status
                )
            elif status == "RED":
                # Rejected
                return KYCResponse(
                    success=True,
                    applicant_id=applicant_id,
                    status="rejected",
                    review_result=review_result.get("reviewResult"),
                    review_answer=status,
                    review_rejectType=review_result.get("rejectType"),
                    review_rejectLabels=review_result.get("rejectLabels")
                )
            else:
                # Still pending
                return KYCResponse(
                    success=True,
                    applicant_id=applicant_id,
                    status="pending"
                )
        else:
            # API call failed
            error = response.error or "Status check failed"
            return KYCResponse(
                success=False,
                applicant_id=applicant_id,
                error=error
            )
    
    async def _generate_sumsub_access_token(self, applicant_id: str) -> ServiceResponse:
        """
        Generate an access token for SumSub verification.
        
        Args:
            applicant_id: SumSub applicant ID
            
        Returns:
            ServiceResponse with access token
        """
        # SumSub requires special request signing
        headers = self._get_sumsub_headers("POST", f"/resources/accessTokens?userId={applicant_id}")
        
        # Make the API request with circuit breaker
        circuit_name = f"{self.circuit_name}_token"
        return await self.post(
            path=f"resources/accessTokens?userId={applicant_id}",
            headers=headers,
            circuit_name=circuit_name
        )
    
    def _get_sumsub_headers(self, method: str, endpoint: str) -> Dict[str, str]:
        """
        Generate headers for SumSub API requests.
        
        SumSub requires request signing with a timestamp.
        
        Args:
            method: HTTP method
            endpoint: API endpoint
            
        Returns:
            Headers with SumSub signature
        """
        import hmac
        import hashlib
        
        # Generate timestamp
        ts = int(time.time() * 1000)
        
        # Create signature string
        signature_string = f"{ts}{method}{endpoint}"
        
        # Sign with secret key
        signature = hmac.new(
            self.secret_key.encode('utf-8'),
            signature_string.encode('utf-8'),
            hashlib.sha256
        ).hexdigest()
        
        # Return headers
        return {
            "X-App-Token": self.app_token,
            "X-App-Access-Sig": signature,
            "X-App-Access-Ts": str(ts)
        }
    
    # For Shufti provider, we would implement similar methods:
    # _create_shufti_applicant, _check_shufti_status
    # Each would handle the specific API requirements of that provider
    
    async def _create_shufti_applicant(self, applicant: KYCApplicant) -> KYCResponse:
        """Placeholder for Shufti applicant creation."""
        # Implementation would be similar to SumSub but with Shufti-specific endpoints
        raise NotImplementedError("Shufti provider not implemented yet")
    
    async def _check_shufti_status(self, applicant_id: str) -> KYCResponse:
        """Placeholder for Shufti status check."""
        raise NotImplementedError("Shufti provider not implemented yet") 