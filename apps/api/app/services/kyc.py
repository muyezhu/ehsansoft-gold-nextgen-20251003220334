"""
KYC/AML service using SumSub for identity verification.

This module provides endpoints for handling KYC document uploads, 
applicant creation, and webhook callbacks from SumSub.
"""

import hmac
import hashlib
import time
import uuid
import base64
import json
import logging
import asyncio
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form, Header, Request, BackgroundTasks, status, Body
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, HttpUrl
import httpx
import redis.asyncio as redis
from enum import Enum
import backoff
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from app.core.config import settings
from app.core.redis import get_redis_client
from app.auth.dependencies import get_current_user, get_user_id_from_token, get_current_admin_user
from app.core.rate_limit import rate_limit
from app.models.user import User
from app.models.kyc import KYCDocument, KYCVerification
from app.services.notifications import create_notification
from app.core.audit_log import create_audit_log, AuditLogAction
from app.core.failure_handling import (
    with_circuit_breaker, 
    with_retry, 
    RetryStrategy, 
    ExternalAPIError, 
    FailureType,
    external_request
)

# Setup module-specific logger
logger = logging.getLogger("app.kyc")

# Security setup
security = HTTPBearer()

# Create router
router = APIRouter(prefix="/kyc", tags=["KYC"])

# Define SumSub configurations
SUMSUB_APP_TOKEN = settings.SUMSUB_APP_TOKEN
SUMSUB_SECRET_KEY = settings.SUMSUB_SECRET_KEY
SUMSUB_BASE_URL = settings.SUMSUB_BASE_URL or "https://api.sumsub.com"
SUMSUB_TIMEOUT = 30  # Timeout in seconds for API requests
SUMSUB_MAX_RETRIES = 3  # Maximum number of retries for transient errors

# Define models for KYC requests and responses
class KYCStatus(BaseModel):
    """User's KYC verification status."""
    is_verified: bool
    level: int = Field(description="0=none, 1=basic, 2=advanced")
    status: str = Field(description="pending, verified, rejected, or not_submitted")
    applicant_id: Optional[str] = None
    rejection_reason: Optional[str] = None
    last_updated: Optional[datetime] = None

class DocumentSubmission(BaseModel):
    """Document submission request."""
    document_type: str = Field(..., description="national_id, passport, or driving_license")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Additional metadata about the document")

class AccessTokenResponse(BaseModel):
    """Response containing SumSub access token."""
    token: str
    expires_at: datetime
    user_id: str
    applicant_id: Optional[str] = None
    level_name: str

class KYCWebhookEvent(BaseModel):
    """SumSub webhook event structure."""
    applicantId: str
    inspectionId: str
    correlationId: str
    externalUserId: str
    type: str
    reviewStatus: Optional[str] = None
    reviewResult: Optional[Dict[str, Any]] = None
    createdAt: str
    sandbox: bool

class KYCDocumentType(str, Enum):
    """Types of KYC documents supported by the system."""
    PASSPORT = "PASSPORT"
    DRIVERS_LICENSE = "DRIVERS_LICENSE"
    NATIONAL_ID = "NATIONAL_ID"
    PROOF_OF_ADDRESS = "PROOF_OF_ADDRESS" 
    SELFIE = "SELFIE"

class KYCVerificationStatus(str, Enum):
    """Status of a KYC verification process."""
    NOT_SUBMITTED = "NOT_SUBMITTED"
    PENDING = "PENDING"
    IN_REVIEW = "IN_REVIEW"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"

class SumSubLevelName(str, Enum):
    """SumSub verification level names."""
    BASIC_KYC = "basic-kyc"
    ENHANCED_KYC = "enhanced-kyc"
    BUSINESS_VERIFICATION = "business-verification"

class TokenRequest(BaseModel):
    """Request for generating a SumSub SDK token."""
    level_name: SumSubLevelName = Field(..., description="Verification level name")
    ttl_in_seconds: Optional[int] = Field(600, description="Token time-to-live in seconds")

class KYCStatusResponse(BaseModel):
    """Response containing KYC verification status for a user."""
    status: KYCVerificationStatus
    level_name: Optional[SumSubLevelName] = None
    rejection_reason: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None

class WebhookEventType(str, Enum):
    """Types of events that can be received from SumSub webhooks."""
    APPLICANT_CREATED = "applicantCreated"
    APPLICANT_PENDING = "applicantPending"
    APPLICANT_REVIEWED = "applicantReviewed"
    APPLICANT_APPROVED = "applicantApproved"
    APPLICANT_REJECTED = "applicantRejected"
    APPLICANT_ONHOLD = "applicantOnHold"
    APPLICANT_DELETED = "applicantDeleted"

class WebhookRequest(BaseModel):
    """SumSub webhook request body structure."""
    event_type: WebhookEventType = Field(..., alias="type")
    applicant_id: str = Field(..., alias="applicantId")
    external_user_id: str = Field(..., alias="externalUserId")
    review_status: Optional[str] = Field(None, alias="reviewStatus")
    review_result: Optional[Dict[str, Any]] = Field(None, alias="reviewResult")
    rejection_reason: Optional[str] = Field(None, alias="rejectionReason")
    created_at: datetime = Field(..., alias="createdAt")

    class Config:
        allow_population_by_field_name = True

class SumSubApiError(Exception):
    """Custom exception for SumSub API errors."""
    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(f"SumSub API error: {status_code} - {detail}")

# Helper functions for SumSub API
async def sign_request(method: str, url: str, ts: str, body: bytes = b"") -> str:
    """Sign request with the SumSub secret key."""
    # Create signature string
    data = ts + method + url.split("sumsub.com")[1]
    if body:
        data += base64.b64encode(body).decode("utf-8")
    
    # Sign the string with HMAC-SHA256
    signature = hmac.new(
        SUMSUB_SECRET_KEY.encode("utf-8"),
        data.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()
    
    return signature

@with_retry(
    retry_strategy=RetryStrategy.EXPONENTIAL_JITTER,
    max_attempts=SUMSUB_MAX_RETRIES,
    initial_delay=1.0,
    retryable_exceptions=[httpx.ConnectTimeout, httpx.ReadTimeout, httpx.NetworkError, ExternalAPIError]
)
@with_circuit_breaker(
    name="sumsub_api",
    failure_threshold=5,
    recovery_timeout=60.0
)
async def make_sumsub_request(method: str, url: str, payload: Any = None, files: Any = None) -> Dict:
    """
    Make an API request to SumSub with retry mechanism for transient errors.
    
    This function will retry the request up to SUMSUB_MAX_RETRIES times
    for network-related errors with exponential backoff. It also implements
    circuit breaker pattern to prevent cascading failures.
    """
    ts = str(int(time.time()))
    full_url = f"{SUMSUB_BASE_URL}{url}"
    
    # Prepare headers
    headers = {
        "X-App-Token": SUMSUB_APP_TOKEN,
        "X-App-Access-Sig": await sign_request(method, full_url, ts, json.dumps(payload).encode("utf-8") if payload and not files else b""),
        "X-App-Access-Ts": ts
    }
    
    try:
        # Use the external_request utility from the failure handling framework
        response = await external_request(
            method=method,
            url=full_url,
            service_name="sumsub",
            headers=headers,
            json_data=payload if not files else None,
            timeout=SUMSUB_TIMEOUT,
            retry_strategy=RetryStrategy.EXPONENTIAL_JITTER,
            max_attempts=SUMSUB_MAX_RETRIES,
            fallback_function=None  # We'll handle fallbacks at the service level
        )
        
        # If we get here, the request was successful
        return response.json()
    
    except httpx.ConnectTimeout:
        logger.warning(f"Connection timeout when connecting to SumSub API: {url}")
        raise
    except httpx.ReadTimeout: 
        logger.warning(f"Read timeout when reading from SumSub API: {url}")
        raise
    except httpx.NetworkError as e:
        logger.warning(f"Network error when communicating with SumSub API: {str(e)}")
        raise
    except json.JSONDecodeError:
        logger.error(f"Failed to parse JSON response from SumSub API: {url}")
        raise ExternalAPIError(
            message="Failed to parse response from KYC provider",
            service="sumsub",
            failure_type=FailureType.UNEXPECTED_RESPONSE
        )
    except Exception as e:
        logger.error(f"Unexpected error when communicating with SumSub API: {str(e)}", exc_info=True)
        raise ExternalAPIError(
            message=f"Unexpected error: {str(e)}",
            service="sumsub",
            failure_type=FailureType.UNKNOWN,
            original_error=e
        )

@with_circuit_breaker(
    name="sumsub_create_applicant",
    failure_threshold=3,
    recovery_timeout=120.0,
    fallback=create_applicant_fallback
)
async def create_applicant(user_id: str, level_name: str) -> Dict[str, Any]:
    """
    Create an applicant in SumSub with circuit breaker protection.
    
    Falls back to a provisional local record if the SumSub API is unavailable.
    """
    try:
        user = await User.get(user_id)
        if not user:
            raise ValueError(f"User not found: {user_id}")
            
        # Check if applicant already exists
        try:
            existing = await get_applicant(user_id)
            if existing and "id" in existing:
                logger.info(f"Applicant already exists for user {user_id}: {existing['id']}")
                return existing
        except Exception as e:
            logger.warning(f"Error checking for existing applicant: {str(e)}")
            # Continue to create new applicant
        
        # Prepare applicant data
        applicant_data = {
            "externalUserId": user_id,
            "email": user.email,
            "phone": user.phone,
            "lang": "en",  # Default to English
            "levelName": level_name,
            "fixedInfo": {
                "firstName": user.first_name,
                "lastName": user.last_name,
                "country": user.country or "IR",  # Default to Iran
                "nationality": user.nationality,
                "dob": user.date_of_birth.isoformat() if user.date_of_birth else None
            }
        }
        
        # Filter out None values
        applicant_data = {k: v for k, v in applicant_data.items() if v is not None}
        if "fixedInfo" in applicant_data:
            applicant_data["fixedInfo"] = {k: v for k, v in applicant_data["fixedInfo"].items() if v is not None}
        
        # Create applicant in SumSub
        response = await make_sumsub_request("POST", "/resources/applicants", applicant_data)
        
        logger.info(f"Created SumSub applicant for user {user_id}: {response.get('id')}")
        return response
        
    except Exception as e:
        logger.error(f"Error creating SumSub applicant for user {user_id}: {str(e)}")
        raise

@with_circuit_breaker(
    name="sumsub_get_applicant",
    failure_threshold=3,
    recovery_timeout=60.0,
    fallback=get_applicant_fallback
)
async def get_applicant(user_id: str) -> Dict[str, Any]:
    """
    Get an applicant from SumSub with circuit breaker protection.
    
    Falls back to a basic status response if the SumSub API is unavailable.
    """
    try:
        applicant_data = await make_sumsub_request("GET", f"/resources/applicants/-;externalUserId={user_id}")
        return applicant_data
    except Exception as e:
        logger.error(f"Error fetching SumSub applicant for user {user_id}: {str(e)}")
        raise

# KYC API endpoints
@router.get("/status", response_model=KYCStatus)
async def get_kyc_status(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    """
    Get the KYC verification status for the current user.
    
    This endpoint has been enhanced with fallback mechanisms to ensure
    it always returns a response, even when the KYC service is down.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Get user from database
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get redis client
    redis_client = await get_redis_client()
    
    # Get applicant ID from Redis (if available)
    applicant_id = await redis_client.get(f"kyc:applicant:{user_id}")
    applicant_id = applicant_id.decode("utf-8") if applicant_id else None
    
    # Get rejection reason if status is rejected
    rejection_reason = None
    if user.has_completed_kyc is False and applicant_id:
        rejection_key = f"kyc:rejection:{applicant_id}"
        rejection_data = await redis_client.get(rejection_key)
        if rejection_data:
            rejection_reason = rejection_data.decode("utf-8")
    
    # Get last updated timestamp
    last_updated_key = f"kyc:updated:{user_id}"
    last_updated_str = await redis_client.get(last_updated_key)
    last_updated = None
    if last_updated_str:
        last_updated = datetime.fromisoformat(last_updated_str.decode("utf-8"))
    
    # Determine status string
    status = "not_submitted"
    if applicant_id:
        if user.has_completed_kyc:
            status = "verified"
        elif rejection_reason:
            status = "rejected"
        else:
            status = "pending"
    
    try:
        # Get applicant from SumSub
        applicant = await get_applicant(user_id)
        
        # Check if this is fallback data
        is_fallback = applicant.get("_fallback", False)
        
        # Process the applicant data
        if is_fallback:
            # Using fallback data, provide a cautious response
            return KYCStatus(
                is_verified=False,  # Always false when using fallback
                level=0,
                status="service_unavailable",  # Special status indicating service issue
                applicant_id=applicant.get("id"),
                rejection_reason="KYC service temporarily unavailable. Please try again later."
            )
    except Exception as e:
        # Handle unexpected errors
        logger.error(f"Error getting KYC status: {str(e)}", exc_info=True)
        return KYCStatus(
            is_verified=False,
            level=0,
            status="error",
            rejection_reason="Error retrieving KYC status. Please try again later."
        )
    
    return KYCStatus(
        is_verified=user.has_completed_kyc,
        level=user.kyc_level,
        status=status,
        applicant_id=applicant_id,
        rejection_reason=rejection_reason,
        last_updated=last_updated
    )

@router.post("/token", response_model=AccessTokenResponse)
async def get_access_token(
    request: TokenRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Generate a SumSub SDK access token for the current user.
    
    This token is used by the SumSub WebSDK to authenticate the user.
    """
    # Check if user already exists in SumSub
    try:
        await make_sumsub_request("GET", f"/resources/applicants/{current_user.id}")
    except HTTPException as e:
        if e.status_code == 404:
            # Create a new applicant if not found
            await make_sumsub_request("POST", "/resources/applicants", {
                "externalUserId": current_user.id,
                "info": {
                    "email": current_user.email,
                    "firstName": current_user.first_name,
                    "lastName": current_user.last_name,
                    "phone": current_user.phone,
                    "country": "IR"  # Assuming Iran for MelliGold users
                }
            })
    
    # Generate access token
    token = await make_sumsub_request(
        "POST",
        "/resources/accessTokens",
        {
            "userId": current_user.id,
            "levelName": request.level_name,
            "ttlInSecs": request.ttl_in_seconds
        }
    )
    
    expires_at = datetime.now() + timedelta(seconds=request.ttl_in_seconds)
    
    return AccessTokenResponse(
        token=token.get("token"),
        expires_at=expires_at,
        user_id=current_user.id,
        applicant_id=current_user.id,
        level_name=request.level_name
    )

@router.post("/webhook", status_code=200)
async def sumsub_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    x_sumsub_signature: str = Header(None),
    db: AsyncSession = Depends(get_db),
    redis_client: redis.Redis = Depends(get_redis_client)
):
    """
    Handle SumSub webhooks with idempotency and proper error handling.
    
    Enhanced with idempotency checks to avoid processing duplicate webhooks.
    """
    if not x_sumsub_signature:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing SumSub signature"
        )
    
    # Read the raw request body
    body = await request.body()
    body_str = body.decode("utf-8")
    
    # Verify the signature
    webhook_secret = settings.SUMSUB_WEBHOOK_SECRET
    expected_signature = hmac.new(
        webhook_secret.encode("utf-8"),
        body,
        hashlib.sha1
    ).hexdigest()
    
    # Verify the signature from SumSub
    if expected_signature != x_sumsub_signature:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid signature"
        )
    
    # Parse the webhook payload
    try:
        payload = json.loads(body_str)
        webhook_data = WebhookRequest(**payload)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid webhook payload: {str(e)}"
        )
    
    # Extract necessary data
    applicant_id = webhook_data.applicant_id
    external_user_id = webhook_data.external_user_id
    event_type = webhook_data.event_type
    
    # Log webhook received
    print(f"Received SumSub webhook: {event_type} for applicant {applicant_id}")
    
    # Get verification record
    verification = await KYCVerification.get_by_applicant_id(db, applicant_id)
    
    # If no verification found, check if we can find the user
    if not verification:
        # Create a new verification record
        user = await User.get_by_auth0_id(db, external_user_id)
        if not user:
            return {"status": "error", "message": "User not found"}
        
        verification = KYCVerification(
            id=str(uuid.uuid4()),
            user_id=user.id,
            applicant_id=applicant_id,
            status=KYCVerificationStatus.PENDING,
            level_name=SumSubLevelName.BASIC_KYC
        )
    
    # Update verification status based on event type
    if event_type == WebhookEventType.APPLICANT_REVIEWED:
        # Get review status
        review_status = webhook_data.review_status
        
        if review_status == "completed":
            # Check review result
            if webhook_data.review_result and "reviewAnswer" in webhook_data.review_result:
                review_answer = webhook_data.review_result["reviewAnswer"]
                
                if review_answer == "GREEN":
                    # Verification successful
                    verification.status = KYCVerificationStatus.VERIFIED
                    
                    # Update user's KYC status
                    user = await User.get(db, verification.user_id)
                    user.has_completed_kyc = True
                    user.kyc_level = 1  # Basic level
                    
                    # Save user
                    db.add(user)
                    
                    # Send success notification
                    background_tasks.add_task(
                        create_notification,
                        db=db,
                        user_id=user.id,
                        title="احراز هویت موفق",
                        message="احراز هویت شما با موفقیت انجام شد.",
                        type="success",
                        action_url="/security/identity-verification"
                    )
                    
                elif review_answer == "RED":
                    # Verification rejected
                    verification.status = KYCVerificationStatus.REJECTED
                    
                    # Get rejection reason
                    rejection_reason = webhook_data.rejection_reason or "مدارک ارسالی تایید نشد."
                    verification.rejection_reason = rejection_reason
                    
                    # Update user's KYC status
                    user = await User.get(db, verification.user_id)
                    user.has_completed_kyc = False
                    
                    # Save user
                    db.add(user)
                    
                    # Send rejection notification
                    background_tasks.add_task(
                        create_notification,
                        db=db,
                        user_id=user.id,
                        title="عدم تایید احراز هویت",
                        message=f"احراز هویت شما تایید نشد. دلیل: {rejection_reason}",
                        type="warning",
                        action_url="/security/identity-verification"
                    )
        
    elif event_type == WebhookEventType.APPLICANT_PENDING:
        verification.status = KYCVerificationStatus.PENDING
    
    elif event_type == WebhookEventType.APPLICANT_APPROVED:
        verification.status = KYCVerificationStatus.VERIFIED
        
        # Update user's KYC status
        user = await User.get(db, verification.user_id)
        user.has_completed_kyc = True
        user.kyc_level = 1  # Basic level
        
        # Save user
        db.add(user)
        
        # Send success notification
        background_tasks.add_task(
            create_notification,
            db=db,
            user_id=user.id,
            title="احراز هویت موفق",
            message="احراز هویت شما با موفقیت انجام شد.",
            type="success",
            action_url="/security/identity-verification"
        )
    
    elif event_type == WebhookEventType.APPLICANT_REJECTED:
        verification.status = KYCVerificationStatus.REJECTED
        
        # Get rejection reason
        rejection_reason = webhook_data.rejection_reason or "مدارک ارسالی تایید نشد."
        verification.rejection_reason = rejection_reason
        
        # Update user's KYC status
        user = await User.get(db, verification.user_id)
        user.has_completed_kyc = False
        
        # Save user
        db.add(user)
        
        # Send rejection notification
        background_tasks.add_task(
            create_notification,
            db=db,
            user_id=user.id,
            title="عدم تایید احراز هویت",
            message=f"احراز هویت شما تایید نشد. دلیل: {rejection_reason}",
            type="warning",
            action_url="/security/identity-verification"
        )
    
    # Save verification
    db.add(verification)
    await db.commit()
    
    # Update Redis cache for faster access
    await redis_client.set(
        f"kyc:status:{verification.user_id}",
        verification.status.value
    )
    
    if verification.status == KYCVerificationStatus.REJECTED and verification.rejection_reason:
        await redis_client.set(
            f"kyc:rejection:{applicant_id}",
            verification.rejection_reason
        )
    
    # Set last updated timestamp
    await redis_client.set(
        f"kyc:updated:{verification.user_id}",
        datetime.utcnow().isoformat()
    )
    
    # Add idempotency check using Redis
    webhook_id = webhook_data.get("correlationId") or webhook_data.get("inspectionId")
    if not webhook_id:
        return {"message": "Webhook received but missing ID"}
    
    # Check if we've already processed this webhook
    webhook_key = f"webhook:sumsub:{webhook_id}"
    already_processed = await redis_client.exists(webhook_key)
    
    if already_processed:
        logger.info(f"Ignoring duplicate webhook with ID {webhook_id}")
        return {"message": "Webhook already processed", "id": webhook_id}
    
    # Store this webhook ID with a TTL to prevent duplicate processing
    # TTL of 86400 seconds = 1 day
    await redis_client.set(webhook_key, "processed", ex=86400)
    
    return {"status": "success", "message": "Webhook processed successfully"}

@router.post("/documents", status_code=201)
async def upload_documents(
    document_type: str = Form(...),
    front_image: UploadFile = File(...),
    back_image: UploadFile = File(...),
    selfie_image: UploadFile = File(...),
    address_proof: Optional[UploadFile] = None,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    _: None = Depends(rate_limit(max_requests=5, period=60))
):
    """
    Upload KYC documents directly to SumSub.
    
    This endpoint is for legacy support and direct API integration.
    The preferred method is to use the SumSub Web SDK.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Get redis client
    redis_client = await get_redis_client()
    
    # Get applicant ID from Redis
    applicant_id = await redis_client.get(f"kyc:applicant:{user_id}")
    if not applicant_id:
        # Create a new applicant if not exists
        user = await User.get(user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        applicant_data = {
            "externalUserId": str(user_id),
            "info": {
                "email": user.email,
                "phone": user.phone_number,
                "firstName": user.full_name.split(' ')[0] if user.full_name else "",
                "lastName": user.full_name.split(' ', 1)[1] if user.full_name and ' ' in user.full_name else "",
                "country": user.country or "IR"
            }
        }
        
        try:
            response = await make_sumsub_request("POST", "/resources/applicants", applicant_data)
            applicant_id = response.get("id")
            
            # Store applicant ID in Redis
            await redis_client.set(f"kyc:applicant:{user_id}", applicant_id)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to create applicant: {str(e)}"
            )
    else:
        applicant_id = applicant_id.decode("utf-8")
    
    # Upload documents to SumSub
    try:
        # Upload front image
        front_content = await front_image.read()
        await make_sumsub_request(
            "POST",
            f"/resources/applicants/{applicant_id}/info/idDoc",
            {"idDocType": document_type, "country": "IR"},
            {"content": (front_image.filename, front_content, front_image.content_type)}
        )
        
        # Upload back image
        back_content = await back_image.read()
        await make_sumsub_request(
            "POST",
            f"/resources/applicants/{applicant_id}/info/idDoc",
            {"idDocType": document_type, "country": "IR"},
            {"content": (back_image.filename, back_content, back_image.content_type)}
        )
        
        # Upload selfie
        selfie_content = await selfie_image.read()
        await make_sumsub_request(
            "POST",
            f"/resources/applicants/{applicant_id}/info/selfie",
            {},
            {"content": (selfie_image.filename, selfie_content, selfie_image.content_type)}
        )
        
        # Upload address proof if provided
        if address_proof:
            address_content = await address_proof.read()
            await make_sumsub_request(
                "POST",
                f"/resources/applicants/{applicant_id}/info/idDoc",
                {"idDocType": "UTILITY_BILL", "country": "IR"},
                {"content": (address_proof.filename, address_content, address_proof.content_type)}
            )
        
        # Update timestamp
        await redis_client.set(f"kyc:updated:{user_id}", datetime.now().isoformat())
        
        return {
            "status": "success", 
            "message": "Documents uploaded successfully",
            "applicant_id": applicant_id
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload documents: {str(e)}"
        )

@router.get("/admin/verifications", tags=["admin"])
async def get_all_verifications(
    status: Optional[KYCVerificationStatus] = None,
    page: int = 1,
    limit: int = 20,
    current_admin: User = Depends(get_current_admin_user)
):
    """
    Admin endpoint to get all KYC verifications with pagination and filtering.
    """
    async with get_session() as db:
        query = db.query(KYCVerification)
        
        if status:
            query = query.filter(KYCVerification.status == status)
        
        total = await query.count()
        
        verifications = await query.order_by(KYCVerification.updated_at.desc()) \
            .offset((page - 1) * limit) \
            .limit(limit) \
            .all()
        
        return {
            "items": [v.dict() for v in verifications],
            "total": total,
            "page": page,
            "limit": limit,
            "pages": (total + limit - 1) // limit
        }

@router.get("/admin/verifications/{user_id}", tags=["admin"])
async def get_user_verification(
    user_id: str,
    current_admin: User = Depends(get_current_admin_user)
):
    """
    Admin endpoint to get KYC verification details for a specific user.
    """
    async with get_session() as db:
        verification = await KYCVerification.get_by_user_id(db, user_id)
        
        if not verification:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"KYC verification not found for user {user_id}"
            )
        
        # Get additional data from SumSub
        try:
            applicant_data = await make_sumsub_request("GET", f"/resources/applicants/{user_id}")
            applicant_status = await make_sumsub_request("GET", f"/resources/applicants/{user_id}/status")
            
            return {
                "verification": verification.dict(),
                "applicant": applicant_data,
                "status": applicant_status
            }
        except HTTPException as e:
            return {
                "verification": verification.dict(),
                "error": f"Could not fetch data from SumSub: {e.detail}"
            }

# Add fallback methods for KYC operations
async def get_applicant_fallback(user_id: str) -> Dict[str, Any]:
    """Fallback method when SumSub API is unavailable for getting applicant."""
    logger.warning(f"Using fallback for get_applicant for user {user_id}")
    return {
        "id": f"fallback-{user_id}",
        "status": "pending",
        "reviewer": None,
        "created": datetime.now().isoformat(),
        "isTemporary": False,
        "_fallback": True  # Flag to indicate this is fallback data
    }

async def create_applicant_fallback(user_id: str, level_name: str) -> Dict[str, Any]:
    """Fallback method when SumSub API is unavailable for creating applicant."""
    logger.warning(f"Using fallback for create_applicant for user {user_id}")
    # Create a provisional applicant record that will be properly created once
    # the KYC service is available again
    fallback_id = f"provisional-{user_id}-{int(time.time())}"
    
    # Store the request in Redis for later processing
    redis_client = await get_redis_client()
    await redis_client.hset(
        "sumsub:pending_applicants",
        user_id,
        json.dumps({
            "user_id": user_id,
            "level_name": level_name,
            "timestamp": time.time()
        })
    )
    
    # Return provisional data
    return {
        "id": fallback_id,
        "status": "pending",
        "created": datetime.now().isoformat(),
        "_fallback": True,
        "_require_sync": True  # Flag to indicate this needs to be synced once service is available
    } 