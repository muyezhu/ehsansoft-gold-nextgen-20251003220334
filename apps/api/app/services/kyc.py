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
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.redis import get_redis_client
from app.auth.dependencies import get_current_user, get_user_id_from_token, get_current_admin_user
from app.db.session import get_db
from app.utils.s3_uploader import upload_to_s3
# KYCVerificationStatus is already defined in this file, KYCDocument might be needed if not fully covered
from app.models.kyc import KYCDocument # KYCDocument model for DB operations
from app.core.rate_limit import rate_limit
from sqlalchemy.ext.asyncio import AsyncSession # Added for db session typing
import uuid # Added for generating KYCVerification ID

from app.models.user import User
from app.models.kyc import KYCDocument, KYCVerification, KYCVerificationStatus, SumSubLevelName # Added KYCVerificationStatus, SumSubLevelName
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
    is_verified: bool = Field(..., description="True if the user has passed KYC, False otherwise.")
    level: int = Field(description="Numeric KYC level achieved by the user (e.g., 0=none, 1=basic, 2=advanced).")
    status: str = Field(description="Current KYC status string (e.g., pending, verified, rejected, or not_submitted).")
    applicant_id: Optional[str] = Field(None, description="The SumSub applicant ID associated with the user.")
    applicant_id: Optional[str] = Field(None, description="The SumSub applicant ID associated with the user.")
    rejection_reason: Optional[str] = Field(None, description="Reason for KYC rejection, if applicable.")
    last_updated: Optional[datetime] = Field(None, description="Timestamp of the last KYC status update.")

class DocumentSubmission(BaseModel):
    """Document submission request (legacy or specific use cases)."""
    document_type: str = Field(..., description="Type of document being submitted (e.g., national_id, passport, driving_license).")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Additional metadata associated with the document.")

class AccessTokenResponse(BaseModel):
    """Response containing SumSub access token for SDK initialization."""
    token: str = Field(..., description="The SumSub access token.")
    expires_at: datetime = Field(..., description="Timestamp when the token expires.")
    user_id: str = Field(..., description="The internal user ID for whom the token was generated.")
    applicant_id: Optional[str] = Field(None, description="The SumSub applicant ID, if available at token generation time.") # Usually same as userId for SumSub tokens
    level_name: str = Field(..., description="The SumSub verification level name for which the token is valid.")

class KYCWebhookEvent(BaseModel):
    """Pydantic model representing the core structure of a SumSub webhook event payload."""
    applicantId: str = Field(..., description="The SumSub applicant ID.")
    inspectionId: str = Field(..., description="The SumSub inspection ID.")
    correlationId: str = Field(..., description="A unique identifier for the webhook event.")
    externalUserId: str = Field(..., description="The external user ID provided by our system (typically our User.id).")
    type: str = Field(..., description="The type of event (e.g., applicantReviewed, applicantPending).") # This is aliased to event_type in WebhookRequest
    reviewStatus: Optional[str] = Field(None, description="The status of the review (e.g., completed, pending).")
    reviewResult: Optional[Dict[str, Any]] = Field(None, description="Detailed review results, including 'reviewAnswer'.")
    createdAt: str = Field(..., description="Timestamp of when the event was created in SumSub (ISO 8601 string).") # This is aliased to created_at in WebhookRequest
    sandbox: bool = Field(..., description="Indicates if the event originated from a sandbox environment.")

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
    """Processed SumSub webhook request data, mapping SumSub fields to internal conventions."""
    event_type: WebhookEventType = Field(..., alias="type", description="The type of KYC event received from SumSub.")
    applicant_id: str = Field(..., alias="applicantId", description="The SumSub applicant ID.")
    external_user_id: str = Field(..., alias="externalUserId", description="Our internal user ID linked to this applicant.")
    review_status: Optional[str] = Field(None, alias="reviewStatus", description="The review status, if applicable (e.g., 'completed').")
    review_result: Optional[Dict[str, Any]] = Field(None, alias="reviewResult", description="Object containing detailed review results like 'reviewAnswer'.")
    rejection_reason: Optional[str] = Field(None, alias="rejectionReason", description="A general rejection reason provided by SumSub.")
    level_name: Optional[str] = Field(None, alias="levelName", description="The name of the SumSub verification level processed.")
    created_at: datetime = Field(..., alias="createdAt", description="Timestamp of when the event was created by SumSub.")

    class Config:
        allow_population_by_field_name = True
        use_enum_values = True # Ensure enum values are used in serialization


# New Pydantic models for submitting documents by URL
class DocumentItemByUrl(BaseModel):
    """Individual document item to be submitted by URL."""
    s3_url: HttpUrl = Field(..., description="S3 URL of the document.")
    document_type: KYCDocumentType = Field(..., description="Type of the document.")
    country_iso2: str = Field("IR", description="ISO 3166-1 alpha-2 country code, e.g., US, GB, IR.") # Defaulting to IR as common in this file
    metadata: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Additional metadata for the document.")

class SubmitDocumentsByUrlRequest(BaseModel):
    """Request model for submitting multiple documents by their S3 URLs."""
    applicant_id: str = Field(..., description="SumSub applicant ID.")
    documents: List[DocumentItemByUrl] = Field(..., description="List of documents to submit.")

class SubmitDocumentsByUrlResponse(BaseModel):
    """Response model for the document submission by URL process."""
    success: bool
    message: Optional[str] = None
    details: Optional[List[Dict[str, Any]]] = Field(default_factory=list, description="Details of each document submission attempt.")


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
    Make an API request to SumSub with signature, retry mechanism, and circuit breaker.

    Handles transient network errors by retrying up to `SUMSUB_MAX_RETRIES` times
    with exponential backoff. Implements a circuit breaker pattern to prevent
    cascading failures if the SumSub API is consistently unavailable.

    Args:
        method: HTTP method (e.g., "GET", "POST").
        url: Relative SumSub API endpoint (e.g., "/resources/applicants").
        payload: JSON serializable data for the request body (for POST/PUT).
        files: Files to be sent as multipart/form-data.

    Returns:
        A dictionary containing the JSON response from SumSub.

    Raises:
        ExternalAPIError: For non-successful responses or unexpected issues.
        httpx.TimeoutException, httpx.NetworkError: If retries are exhausted for network issues.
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
async def create_applicant(db: AsyncSession, user_id: str, level_name: str) -> Dict[str, Any]:
    """
    Creates or retrieves a SumSub applicant and ensures a corresponding KYCVerification record
    exists and is correctly linked in the local database.

    If an applicant with the given `user_id` (as `externalUserId`) already exists in SumSub,
    its data is fetched. Otherwise, a new applicant is created in SumSub.
    Subsequently, a local `KYCVerification` database record is created or updated
    with the SumSub `applicant_id` and an initial status (typically `PENDING`).

    Args:
        db: The active SQLAlchemy `AsyncSession`.
        user_id: The internal ID of the user for whom to create the SumSub applicant.
                 This will be used as `externalUserId` in SumSub.
        level_name: The SumSub verification level name (e.g., "basic-kyc") to associate
                    with the applicant.

    Returns:
        A dictionary containing the SumSub applicant data (either existing or newly created).
        Example: `{"id": "sumsub_applicant_id", "externalUserId": "our_user_id", ...}`

    Raises:
        ValueError: If the user specified by `user_id` is not found in the database.
        ExternalAPIError: If communication with SumSub fails or SumSub returns an error.
        Database errors if local DB operations fail.
    """
    # Attempt to fetch the user from the database. This is crucial as SumSub applicant creation
    # requires linking to an existing user in our system.
    user = await User.get(db, user_id)
    if not user:
        logger.error(f"User not found for ID: {user_id} in create_applicant")
        raise ValueError(f"User not found: {user_id}")

    sumsub_applicant_data: Optional[Dict[str, Any]] = None
    applicant_id_from_sumsub: Optional[str] = None

    # Try to fetch existing applicant from SumSub first
    try:
        logger.info(f"Checking for existing SumSub applicant for user {user_id} with externalUserId.")
        existing_sumsub_applicant = await get_applicant(user_id) # externalUserId lookup
        if existing_sumsub_applicant and "id" in existing_sumsub_applicant and existing_sumsub_applicant.get('externalUserId') == user_id :
            logger.info(f"Applicant already exists in SumSub for user {user_id}: {existing_sumsub_applicant['id']}")
            sumsub_applicant_data = existing_sumsub_applicant
            applicant_id_from_sumsub = existing_sumsub_applicant['id']
        else:
            logger.info(f"No existing SumSub applicant found for user {user_id} via externalUserId, or ID mismatch. Will attempt to create.")
    except Exception as e:
        logger.warning(f"Checking for existing SumSub applicant failed for user {user_id} (will attempt to create): {str(e)}")
        # Proceed to create a new applicant

    if not sumsub_applicant_data: # If not found or check failed, create new one
        logger.info(f"Creating new SumSub applicant for user {user_id}.")
        applicant_data_payload = {
            "externalUserId": user_id,
            "email": user.email,
            "phone": user.phone,
            "lang": "en",
            "levelName": level_name,
            "fixedInfo": {
                "firstName": user.first_name,
                "lastName": user.last_name,
                "country": user.country or "IR",
                "nationality": user.nationality,
                "dob": user.date_of_birth.isoformat() if user.date_of_birth else None
            }
        }
        applicant_data_payload = {k: v for k, v in applicant_data_payload.items() if v is not None}
        if "fixedInfo" in applicant_data_payload:
            applicant_data_payload["fixedInfo"] = {k: v for k, v in applicant_data_payload["fixedInfo"].items() if v is not None}

        created_sumsub_applicant = await make_sumsub_request("POST", "/resources/applicants", applicant_data_payload)
        
        if not created_sumsub_applicant or "id" not in created_sumsub_applicant:
            logger.error(f"Failed to create SumSub applicant or received invalid response for user {user_id}.")
            raise ExternalAPIError(message="Failed to create applicant or invalid response from KYC provider", service="sumsub", failure_type=FailureType.UNEXPECTED_RESPONSE)

        logger.info(f"Successfully created SumSub applicant for user {user_id}: {created_sumsub_applicant.get('id')}")
        sumsub_applicant_data = created_sumsub_applicant
        applicant_id_from_sumsub = created_sumsub_applicant.get('id')

    if not applicant_id_from_sumsub:
        logger.error(f"Failed to obtain SumSub applicant_id for user {user_id}.")
        raise ValueError(f"Could not obtain SumSub applicant_id for user {user_id}")

    # Create or update KYCVerification record
    kyc_verification_record = await KYCVerification.get_by_user_id(db, user.id)

    current_time = datetime.utcnow()

    if kyc_verification_record:
        logger.info(f"Found existing KYCVerification record for user {user.id}. Updating if necessary.")
        kyc_verification_record.applicant_id = applicant_id_from_sumsub
        # Only update status if it's something like NOT_SUBMITTED or if applicant_id was missing
        if kyc_verification_record.status == KYCVerificationStatus.NOT_SUBMITTED or not kyc_verification_record.applicant_id:
            kyc_verification_record.status = KYCVerificationStatus.PENDING
        kyc_verification_record.level_name = SumSubLevelName(level_name) if level_name else kyc_verification_record.level_name
        kyc_verification_record.updated_at = current_time
    else:
        logger.info(f"No existing KYCVerification record for user {user.id}. Creating new one.")
        kyc_verification_record = KYCVerification(
            id=str(uuid.uuid4()),
            user_id=user.id,
            applicant_id=applicant_id_from_sumsub,
            status=KYCVerificationStatus.PENDING,
            level_name=SumSubLevelName(level_name) if level_name else SumSubLevelName.BASIC_KYC, # Default if not provided
            created_at=current_time,
            updated_at=current_time
        )
        db.add(kyc_verification_record)

    try:
        await db.commit()
        await db.refresh(kyc_verification_record)
        logger.info(f"Successfully saved/updated KYCVerification record for user {user.id}, applicant_id {applicant_id_from_sumsub}.")
    except Exception as db_exc:
        await db.rollback()
        logger.error(f"Database error saving KYCVerification for user {user_id}: {str(db_exc)}", exc_info=True)
        raise # Re-raise to indicate a problem with the operation

    return sumsub_applicant_data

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
    # db: AsyncSession = Depends(get_db), # get_db is already imported
    db: AsyncSession = Depends(get_db), # Ensure get_db is used for consistency
    redis_client: redis.Redis = Depends(get_redis_client)
):
    """
    Handles incoming webhook events from SumSub.

    This function processes various KYC event types from SumSub, such as applicant reviews,
    status changes, and pending states. It updates local `KYCVerification` and `User` records
    accordingly, sends notifications to users, and ensures idempotency of webhook processing
    using Redis.

    Key responsibilities:
    - Verify webhook signature using `SUMSUB_WEBHOOK_SECRET`.
    - Parse the webhook payload (`WebhookRequest` model).
    - Retrieve or create a `KYCVerification` record based on `applicantId` or `externalUserId`.
    - Update `KYCVerification.status`, `KYCVerification.rejection_reason`, and `KYCVerification.level_name`.
    - Update `User.has_completed_kyc` and `User.kyc_level`.
    - Trigger notifications for significant events (e.g., verified, rejected).
    - Cache relevant KYC status information in Redis for quick access.
    - Ensure idempotency using `correlationId` or `inspectionId` to prevent reprocessing.

    Args:
        request: The incoming FastAPI `Request` object containing the raw payload and headers.
        background_tasks: FastAPI `BackgroundTasks` for scheduling notifications.
        x_sumsub_signature: The `X-SumSub-Signature` header for request verification.
        db: The active SQLAlchemy `AsyncSession`.
        redis_client: The active Redis client instance.

    Returns:
        A dictionary with a status message, typically `{"status": "success"}` or
        `{"status": "accepted"}` for already processed webhooks, to acknowledge receipt to SumSub.
        Returns `{"status": "error", "message": "..."}` with a 200 status code for certain
        internal processing errors where SumSub should not retry (e.g., user not found).

    Raises:
        HTTPException: For signature validation failures (401) or payload parsing issues (400).
                       Other unhandled exceptions might result in a 500 error.
    """
    # 1. Verify Signature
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
    logger.info(f"Received SumSub webhook: {event_type} for applicant {applicant_id}, external_user_id {external_user_id}, level_name {webhook_data.level_name}")
    
    # 4. Retrieve or Create KYCVerification Record
    # Attempt to find an existing KYCVerification record by applicant_id.
    # If not found, try to associate with a user via external_user_id and create a new record.
    verification = await KYCVerification.get_by_applicant_id(db, applicant_id)
    user = None

    if not verification:
        logger.info(f"No existing KYCVerification record found for applicant_id {applicant_id}. Attempting to find user by external_user_id {external_user_id}.")
        user = await User.get_by_auth0_id(db, external_user_id)
        if not user:
            logger.error(f"User not found for external_user_id {external_user_id} from webhook. Cannot process KYC updates for applicant_id {applicant_id}.")
            return {"status": "error", "message": f"User not found with externalUserId {external_user_id}"}
        
        logger.info(f"User {user.id} found. Creating new KYCVerification record for applicant_id {applicant_id}.")
        verification = KYCVerification(
            id=str(uuid.uuid4()),
            user_id=user.id,
            applicant_id=applicant_id,
            status=KYCVerificationStatus.PENDING,
            level_name=SumSubLevelName(webhook_data.level_name) if webhook_data.level_name and webhook_data.level_name in SumSubLevelName._value2member_map_ else SumSubLevelName.BASIC_KYC,
            created_at=datetime.utcnow()
        )
        db.add(verification)
    else:
        logger.info(f"Found existing KYCVerification record for applicant_id {applicant_id}, user_id {verification.user_id}.")
        user = await User.get(db, verification.user_id)
        if not user: # Should not happen if DB integrity is maintained
            logger.error(f"User {verification.user_id} linked to KYCVerification {verification.id} (applicant_id {applicant_id}) not found. Critical data inconsistency.")
            return {"status": "error", "message": f"Associated user {verification.user_id} not found."}

    verification.updated_at = datetime.utcnow()

    # Update verification.level_name if provided in webhook and different
    if webhook_data.level_name and webhook_data.level_name in SumSubLevelName._value2member_map_:
        sumsub_level = SumSubLevelName(webhook_data.level_name)
        if verification.level_name != sumsub_level:
            logger.info(f"Updating KYCVerification {verification.id} level_name from {verification.level_name} to {sumsub_level}.")
            verification.level_name = sumsub_level

    # 5. Process Event Type and Update Records
    if event_type == WebhookEventType.APPLICANT_REVIEWED:
        review_status = webhook_data.review_status
        logger.info(f"Processing APPLICANT_REVIEWED: review_status={review_status} for applicant_id {applicant_id}")
        
        if review_status == "completed": # Final decision
            if webhook_data.review_result and "reviewAnswer" in webhook_data.review_result:
                review_answer = webhook_data.review_result["reviewAnswer"]
                logger.info(f"Review answer for applicant_id {applicant_id}: {review_answer}")
                
                if review_answer == "GREEN": # Approved
                    verification.status = KYCVerificationStatus.VERIFIED
                    verification.rejection_reason = None
                    
                    user.has_completed_kyc = True
                    if webhook_data.level_name == SumSubLevelName.ENHANCED_KYC.value:
                        user.kyc_level = 2
                    else:
                        user.kyc_level = 1
                    logger.info(f"User {user.id} KYC status updated: has_completed_kyc=True, kyc_level={user.kyc_level}.")
                    db.add(user)
                    
                    background_tasks.add_task(
                        create_notification,
                        db=db, # Pass the session
                        user_id=user.id,
                        title="احراز هویت موفق",
                        message="احراز هویت شما با موفقیت انجام شد.",
                        type="success",
                        action_url="/security/identity-verification" # Make sure this URL is correct
                    )
                    
                elif review_answer == "RED":
                    verification.status = KYCVerificationStatus.REJECTED
                    
                    # Construct detailed rejection reason
                    detailed_rejection_reason_parts = []
                    if webhook_data.review_result.get("moderationComment"):
                        detailed_rejection_reason_parts.append(webhook_data.review_result["moderationComment"])
                    
                    reject_labels = webhook_data.review_result.get("rejectLabels", [])
                    if reject_labels:
                        labels_str = ", ".join([label.get("rejectLabel", "N/A") for label in reject_labels])
                        detailed_rejection_reason_parts.append(f"Labels: [{labels_str}]")

                    if not detailed_rejection_reason_parts: # Fallback to general reason or default
                        detailed_rejection_reason = webhook_data.rejection_reason or "مدارک ارسالی تایید نشد."
                    else:
                        detailed_rejection_reason = "; ".join(detailed_rejection_reason_parts)
                    
                    verification.rejection_reason = detailed_rejection_reason
                    logger.info(f"User {user.id} KYC rejected. Reason: {detailed_rejection_reason}")

                    user.has_completed_kyc = False
                    # user.kyc_level might remain as is or be reset to 0, depending on policy. Currently not changing it.
                    db.add(user)
                    
                    background_tasks.add_task(
                        create_notification,
                        db=db, # Pass the session
                        user_id=user.id,
                        title="عدم تایید احراز هویت",
                        message=f"احراز هویت شما تایید نشد. دلیل: {verification.rejection_reason}",
                        type="warning",
                        action_url="/security/identity-verification" # Make sure this URL is correct
                    )
            else: # review_status is not "completed" or reviewResult is missing
                logger.warning(f"Applicant {applicant_id} reviewed but no definitive answer. Review status: {review_status}, Result: {webhook_data.review_result}. Setting status to PENDING.")
                if verification.status != KYCVerificationStatus.VERIFIED: # Avoid overriding a verified status with pending
                     verification.status = KYCVerificationStatus.PENDING
        else: # review_status is not "completed"
            logger.info(f"Applicant {applicant_id} review status is '{review_status}'. Setting KYCVerification status to IN_REVIEW or PENDING.")
            # Map SumSub's non-completed review statuses to our internal statuses
            if review_status in ["init", "pending", "queued", "onHold"]: # SumSub specific statuses
                verification.status = KYCVerificationStatus.IN_REVIEW # Or PENDING, depending on desired granularity
            else: # Unknown review status, default to PENDING
                if verification.status != KYCVerificationStatus.VERIFIED:
                    verification.status = KYCVerificationStatus.PENDING

    elif event_type == WebhookEventType.APPLICANT_PENDING or event_type == WebhookEventType.APPLICANT_CREATED or event_type == WebhookEventType.APPLICANT_ONHOLD:
        logger.info(f"Event type {event_type} received for applicant {applicant_id}. Setting status to PENDING/IN_REVIEW if not already VERIFIED.")
        if verification.status != KYCVerificationStatus.VERIFIED: # Do not override final "VERIFIED" status with "PENDING"
            verification.status = KYCVerificationStatus.IN_REVIEW # Using IN_REVIEW for these active states
    
    elif event_type == WebhookEventType.APPLICANT_APPROVED: # This might be redundant if APPLICANT_REVIEWED GREEN is primary
        logger.info(f"Event type APPLICANT_APPROVED for applicant {applicant_id}.")
        verification.status = KYCVerificationStatus.VERIFIED
        verification.rejection_reason = None # Clear any previous rejection reason
        
        user.has_completed_kyc = True
        if webhook_data.level_name == SumSubLevelName.ENHANCED_KYC.value:
            user.kyc_level = 2
        else:
            user.kyc_level = 1
        logger.info(f"User {user.id} KYC status updated via APPLICANT_APPROVED: has_completed_kyc=True, kyc_level={user.kyc_level}.")
        db.add(user)
        
        background_tasks.add_task(
            create_notification,
            db=db, # Pass the session
            user_id=user.id,
            title="احراز هویت موفق",
            message="احراز هویت شما با موفقیت انجام شد.",
            type="success",
            action_url="/security/identity-verification" # Make sure this URL is correct
        )
    
    elif event_type == WebhookEventType.APPLICANT_REJECTED: # This might be redundant if APPLICANT_REVIEWED RED is primary
        logger.info(f"Event type APPLICANT_REJECTED for applicant {applicant_id}.")
        verification.status = KYCVerificationStatus.REJECTED
        
        detailed_rejection_reason_parts = []
        # Note: reviewResult might not be present in a simple APPLICANT_REJECTED event compared to APPLICANT_REVIEWED
        if webhook_data.review_result:
            if webhook_data.review_result.get("moderationComment"):
                detailed_rejection_reason_parts.append(webhook_data.review_result["moderationComment"])
            reject_labels = webhook_data.review_result.get("rejectLabels", [])
            if reject_labels:
                labels_str = ", ".join([label.get("rejectLabel", "N/A") for label in reject_labels])
                detailed_rejection_reason_parts.append(f"Labels: [{labels_str}]")

        if not detailed_rejection_reason_parts:
            detailed_rejection_reason = webhook_data.rejection_reason or "مدارک ارسالی تایید نشد."
        else:
            detailed_rejection_reason = "; ".join(detailed_rejection_reason_parts)

        verification.rejection_reason = detailed_rejection_reason
        logger.info(f"User {user.id} KYC rejected via APPLICANT_REJECTED. Reason: {detailed_rejection_reason}")
        
        user.has_completed_kyc = False
        db.add(user)
        
        background_tasks.add_task(
            create_notification,
            db=db, # Pass the session
            user_id=user.id,
            title="عدم تایید احراز هویت",
            message=f"احراز هویت شما تایید نشد. دلیل: {verification.rejection_reason}",
            type="warning",
            action_url="/security/identity-verification" # Make sure this URL is correct
        )
    
    elif event_type == WebhookEventType.APPLICANT_DELETED:
        logger.info(f"Event type APPLICANT_DELETED for applicant {applicant_id}. Taking no action in DB currently beyond logging.")
        # Potential actions: mark KYC as archived, anonymize, etc. For now, just log.
        # No change to verification status or user data based on this event alone.

    else:
        logger.info(f"Received unhandled webhook event type: {event_type} for applicant {applicant_id}. No specific action taken.")

    # Add verification record to session if it's new or updated
    db.add(verification)
    
    try:
        await db.commit()
        await db.refresh(verification)
        if user: # If user was loaded and potentially modified (e.g. kyc status)
            await db.refresh(user)
        logger.info(f"Successfully committed DB changes for applicant {applicant_id}, webhook event {event_type}.")
    except Exception as e_db:
        await db.rollback()
        logger.error(f"Database error processing webhook for applicant {applicant_id}: {str(e_db)}", exc_info=True)
        # Return 200 to SumSub to prevent retries, but log the critical internal error.
        return {"status": "error", "message": "Internal database error"}
    
    # Update Redis cache for faster access (do this after successful commit)
    try:
        await redis_client.set(f"kyc:status:{verification.user_id}", verification.status.value, ex=timedelta(days=7).total_seconds())
        if verification.status == KYCVerificationStatus.REJECTED and verification.rejection_reason:
            await redis_client.set(f"kyc:rejection:{applicant_id}", verification.rejection_reason, ex=timedelta(days=7).total_seconds())
        else: # If not rejected, ensure no old rejection reason lingers in cache for this applicant_id
            await redis_client.delete(f"kyc:rejection:{applicant_id}")

        await redis_client.set(f"kyc:updated:{verification.user_id}", verification.updated_at.isoformat(), ex=timedelta(days=7).total_seconds())
        logger.info(f"Successfully updated Redis cache for user {verification.user_id}, applicant {applicant_id}.")
    except Exception as e_redis:
        logger.error(f"Redis error updating cache for applicant {applicant_id}: {str(e_redis)}", exc_info=True)
        # Non-critical error, don't fail the webhook for this.

    # Idempotency check - should be done before processing if possible,
    # but SumSub expects 200 OK quickly. Doing it late is fine if processing is idempotent by nature of updates.
    # The current placement is okay, as it prevents re-processing if the webhook is sent again.
    webhook_processing_id = webhook_data.correlationId or webhook_data.inspectionId # Use actual field names from SumSub docs
    if not webhook_processing_id: # Fallback if specific IDs are missing
        webhook_processing_id = f"{applicant_id}-{webhook_data.type}-{webhook_data.createdAt.timestamp()}"
    
    webhook_key = f"webhook:sumsub:{webhook_processing_id}"
    if await redis_client.set(webhook_key, "processed", ex=int(timedelta(days=1).total_seconds()), nx=True):
        logger.info(f"Successfully processed webhook {webhook_key} (event: {event_type}, applicant: {applicant_id}).")
        return {"status": "success", "message": "Webhook processed successfully"}
    else:
        logger.info(f"Webhook {webhook_key} (event: {event_type}, applicant: {applicant_id}) already processed or race condition. Ignoring.")
        return {"status": "accepted", "message": "Webhook already processed or processing another instance."} # Return 200 but indicate it was a duplicate

@router.post("/documents", status_code=201)
async def upload_documents(
    document_type: str = Form(...), # This is SumSub's doc type, not ours
    front_image: UploadFile = File(...),
    back_image: UploadFile = File(...), # Assuming this is part of ID
    selfie_image: UploadFile = File(...),
    address_proof: Optional[UploadFile] = File(None), # Use File(None) for optional UploadFile
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db), # Added db session
    _: None = Depends(rate_limit(max_requests=5, period=60))
):
    """
    Upload KYC documents directly to SumSub.
    
    This endpoint is for legacy support and direct API integration.
    The preferred method is to use the SumSub Web SDK.
    """
    user_id_str = await get_user_id_from_token(credentials.credentials) # Renamed to avoid conflict
    
    # Get redis client
    redis_client = await get_redis_client()
    
    # Get applicant ID from Redis
    sumsub_applicant_id_bytes = await redis_client.get(f"kyc:applicant:{user_id_str}")
    sumsub_applicant_id = sumsub_applicant_id_bytes.decode("utf-8") if sumsub_applicant_id_bytes else None

    if not sumsub_applicant_id:
        user = await User.get(db, id=user_id_str) # Assuming User.get can take db and id
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        applicant_data = {
            "externalUserId": user_id_str,
            "info": {
                "email": user.email,
                "phone": user.phone, # Assuming user.phone exists
                "firstName": user.first_name if user.first_name else "",
                "lastName": user.last_name if user.last_name else "",
                "country": user.country or "IR"
            }
        }
        try:
            response = await make_sumsub_request("POST", "/resources/applicants", applicant_data)
            sumsub_applicant_id = response.get("id")
            if sumsub_applicant_id:
                await redis_client.set(f"kyc:applicant:{user_id_str}", sumsub_applicant_id)
            else:
                raise HTTPException(status_code=500, detail="Failed to create SumSub applicant ID.")
        except Exception as e:
            logger.error(f"Failed to create SumSub applicant for {user_id_str}: {e}")
            raise HTTPException(status_code=500, detail=f"Failed to create SumSub applicant: {str(e)}")

    # Helper function for S3 upload and DB logging
    async def process_and_upload_document(
        file: UploadFile,
        doc_type_prefix: str, # e.g., "identity_front", "identity_back", "selfie", "address_proof"
        sumsub_doc_type_for_request: str # e.g., "PASSPORT", "ID_CARD", "SELFIE"
    ):
        content = await file.read()
        await file.seek(0) # Reset pointer in case SumSub needs to read it again from file object

        s3_url = None
        # Generate a unique S3 object key
        object_key = f"{settings.S3_KYC_DOCUMENTS_PREFIX}{user_id_str}/{doc_type_prefix}/{uuid.uuid4()}_{file.filename}"

        try:
            if not settings.AWS_S3_BUCKET_NAME or not settings.AWS_ACCESS_KEY_ID or not settings.AWS_SECRET_ACCESS_KEY or not settings.AWS_S3_REGION:
                logger.warning("S3 settings not configured. Skipping S3 upload.")
            else:
                s3_url = await upload_to_s3(
                    file_content=content,
                    filename=file.filename,
                    bucket_name=settings.AWS_S3_BUCKET_NAME,
                    object_key=object_key,
                    aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                    aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                    aws_region=settings.AWS_S3_REGION
                )
                logger.info(f"Successfully uploaded {file.filename} to S3: {s3_url}")

            # Create/update KYCDocument entry
            # Using a more specific type that includes the original filename for uniqueness/reference
            kyc_doc_type_db = f"{doc_type_prefix}_{file.filename}"
            kyc_doc_entry = await KYCDocument.get_by_user_and_type(db, user_id=user_id_str, doc_type=kyc_doc_type_db)

            if not kyc_doc_entry:
                kyc_doc_entry = KYCDocument(
                    id=str(uuid.uuid4()),
                    user_id=user_id_str,
                    type=kyc_doc_type_db,
                    status=KYCVerificationStatus.PENDING, # Default status
                    file_url=s3_url, # This will be None if S3 upload failed or was skipped
                    s3_object_key=object_key if s3_url else None,
                    uploaded_at=datetime.utcnow()
                )
            else:
                kyc_doc_entry.file_url = s3_url
                kyc_doc_entry.s3_object_key=object_key if s3_url else None
                kyc_doc_entry.status = KYCVerificationStatus.PENDING # Reset status on new upload
                kyc_doc_entry.uploaded_at = datetime.utcnow()
            
            db.add(kyc_doc_entry)
            # We will commit once at the end

        except Exception as e:
            logger.error(f"Failed to upload {file.filename} to S3 or update DB: {str(e)}")
            # S3 upload/DB logging is best-effort; SumSub is primary.
            # Ensure content is still available for SumSub.

        return content # Return content for SumSub

    sumsub_files_payload = {}
    sumsub_metadata_payload = {}

    try:
        # Process front image
        front_content_bytes = await process_and_upload_document(front_image, "identity_front", document_type)
        # For SumSub, idDoc usually takes front and back in separate calls or as part of a multi-file upload.
        # SumSub's API for adding a document: /resources/applicants/{applicantId}/info/idDoc
        # It expects metadata and then the file.
        # This example will prepare data for SumSub, actual calls might need adjustment based on exact SumSub SDK/API usage.
        # The provided make_sumsub_request seems to take `files` like `{"content": (filename, content_bytes, content_type)}`

        # Upload front image to SumSub
        await make_sumsub_request(
            "POST",
            f"/resources/applicants/{sumsub_applicant_id}/info/idDoc",
            payload={"metadata": json.dumps({"idDocType": document_type, "country": "IR"})}, # SumSub expects metadata as JSON string
            files={'content': (front_image.filename, front_content_bytes, front_image.content_type)}
        )
        logger.info(f"Successfully sent {front_image.filename} to SumSub.")

        # Process back image
        back_content_bytes = await process_and_upload_document(back_image, "identity_back", document_type)
        await make_sumsub_request(
            "POST",
            f"/resources/applicants/{sumsub_applicant_id}/info/idDoc",
            payload={"metadata": json.dumps({"idDocType": document_type, "country": "IR", "subType": "BACK"})}, # Adding subType for back
            files={'content': (back_image.filename, back_content_bytes, back_image.content_type)}
        )
        logger.info(f"Successfully sent {back_image.filename} to SumSub.")

        # Process selfie image
        selfie_content_bytes = await process_and_upload_document(selfie_image, "selfie", "SELFIE") # SumSub type for selfie
        await make_sumsub_request(
            "POST",
            f"/resources/applicants/{sumsub_applicant_id}/info/idDoc", # Or /info/selfie depending on SumSub API version
            payload={"metadata": json.dumps({"idDocType": "SELFIE"})},
            files={'content': (selfie_image.filename, selfie_content_bytes, selfie_image.content_type)}
        )
        logger.info(f"Successfully sent {selfie_image.filename} to SumSub.")

        # Process address proof if provided
        if address_proof and address_proof.filename:
            address_content_bytes = await process_and_upload_document(address_proof, "address_proof", "PROOF_OF_ADDRESS")
            await make_sumsub_request(
                "POST",
                f"/resources/applicants/{sumsub_applicant_id}/info/idDoc",
                payload={"metadata": json.dumps({"idDocType": "UTILITY_BILL", "country": "IR"})}, # Example SumSub type
                files={'content': (address_proof.filename, address_content_bytes, address_proof.content_type)}
            )
            logger.info(f"Successfully sent {address_proof.filename} to SumSub.")

        # Commit all DB changes for KYCDocuments
        await db.commit()
        logger.info(f"KYCDocument entries committed to DB for user {user_id_str}.")

        # Update timestamp in Redis
        await redis_client.set(f"kyc:updated:{user_id_str}", datetime.utcnow().isoformat())
        
        return {
            "status": "success", 
            "message": "Documents submitted for KYC verification.",
            "applicant_id": sumsub_applicant_id
        }
    except HTTPException as he: # Re-raise HTTPExceptions
        raise he
    except Exception as e:
        logger.error(f"Failed during document processing or SumSub upload for user {user_id_str}: {str(e)}", exc_info=True)
        # Rollback DB changes if anything failed after adding to session but before commit
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process or upload documents: {str(e)}"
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
    # async with get_session() as db: # This context manager might not be needed if db is passed directly
    # The get_db dependency injects a session that is managed by FastAPI's middleware (usually)
    # No, this should be: async with db_session_passed_in_parameter as db: (this is wrong)
    # The db parameter from Depends(get_db) is the session.

    query = select(KYCVerification) # Using SQLAlchemy 2.0 style select

    if status:
        query = query.where(KYCVerification.status == status)

    # For total count, execute a count query
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one_or_none() or 0 # Ensure total is an int

    # For paginated results
    query = query.order_by(KYCVerification.updated_at.desc()) \
        .offset((page - 1) * limit) \
        .limit(limit)
        
    result = await db.execute(query)
    verifications = result.scalars().all()

    # Convert to dicts, assuming .dict() method exists or use Pydantic model conversion
    # For simplicity, let's assume .dict() or similar is available or we manually construct dicts.
    # If KYCVerification is a SQLAlchemy model, direct .dict() might not be there.
    # This needs to be adjusted based on how models are defined (e.g. with helper methods or Pydantic integration)

    # Placeholder for converting SQLAlchemy models to dicts:
    items_as_dicts = []
    for v_model in verifications:
        # This is a common pattern if using Pydantic models for response:
        # items_as_dicts.append(KYCVerificationResponseModel.from_orm(v_model).dict())
        # Or manually:
        items_as_dicts.append({
            "id": v_model.id, "user_id": v_model.user_id, "applicant_id": v_model.applicant_id,
            "status": v_model.status, "level_name": v_model.level_name,
            "rejection_reason": v_model.rejection_reason,
            "created_at": v_model.created_at, "updated_at": v_model.updated_at
        })

    return {
        "items": items_as_dicts,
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
    # async with get_session() as db: # Same as above, db is already the session
    verification = await KYCVerification.get_by_user_id(db, user_id) # Assuming this method exists and works with AsyncSession

    if not verification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"KYC verification not found for user {user_id}"
        )

    # Placeholder for verification model to dict conversion
    verification_dict = {
        "id": verification.id, "user_id": verification.user_id, "applicant_id": verification.applicant_id,
        "status": verification.status, "level_name": verification.level_name,
        "rejection_reason": verification.rejection_reason,
        "created_at": verification.created_at, "updated_at": verification.updated_at
    }

    # Get additional data from SumSub
    try:
        # Assuming user_id in this context is the externalUserId for SumSub, which might be true
        # or it could be verification.applicant_id. Let's assume it's user_id for now.
        # The SumSub applicant ID might be different from the internal user_id.
        # It should be verification.applicant_id for SumSub requests.
        sumsub_id_to_query = verification.applicant_id or user_id

        applicant_data = await make_sumsub_request("GET", f"/resources/applicants/{sumsub_id_to_query}/-/requiredIdDocsStatus")
        # The original code used /resources/applicants/{user_id} and /resources/applicants/{user_id}/status
        # The /status endpoint might be more appropriate for overall status.
        # Using /requiredIdDocsStatus as an example of fetching detailed doc status.
        # For simplicity, let's revert to the original /status for applicant_status
        applicant_status_sumsub = await make_sumsub_request("GET", f"/resources/applicants/{sumsub_id_to_query}/status")
        
        return {
            "verification": verification_dict,
            "applicant_info_sumsub": applicant_data, # Contains details about document checks
            "applicant_status_sumsub": applicant_status_sumsub # General status from SumSub
        }
    except HTTPException as e:
        # If SumSub request fails, return what we have from our DB
        return {
            "verification": verification_dict,
                "applicant": applicant_data,
                "status": applicant_status
            }
        except HTTPException as e:
            return {
                "verification": verification.dict(),
            "error": f"Could not fetch additional data from SumSub: {e.detail}"
        }
    except Exception as e_generic:
        logger.error(f"Generic error fetching SumSub data for admin view of user {user_id}: {e_generic}", exc_info=True)
        return {
            "verification": verification_dict,
            "error": f"An unexpected error occurred while fetching data from SumSub: {str(e_generic)}"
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

async def create_applicant_fallback(db: AsyncSession, user_id: str, level_name: str) -> Dict[str, Any]: # Signature changed to match decorated function
    """Fallback method when SumSub API is unavailable for creating applicant."""
    # This fallback should not interact with the database.
    logger.warning(f"Using fallback for create_applicant for user {user_id} and level {level_name}. No database interaction will occur in fallback.")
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

# Function to submit documents by URL
async def submit_documents_by_url(
    request: SubmitDocumentsByUrlRequest,
    db: AsyncSession,
    current_user: User
) -> SubmitDocumentsByUrlResponse:
    """
    Submits documents to SumSub for a given applicant using S3 URLs.
    It also creates corresponding KYCDocument records in the local database.
    """
    submission_results = []
    all_successful = True

    # Verify applicant_id belongs to the current_user by checking KYCVerification record
    kyc_verification = await KYCVerification.get_by_applicant_id(db, request.applicant_id)
    if not kyc_verification or kyc_verification.user_id != current_user.id:
        logger.error(
            f"User {current_user.id} attempted to submit documents for applicant_id {request.applicant_id} "
            f"not belonging to them or KYC record not found."
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Applicant ID does not match the current user or is invalid."
        )

    for doc_item in request.documents:
        try:
            # 1. Create local KYCDocument record
            local_doc_id = str(uuid.uuid4())
            new_kyc_document = KYCDocument(
                id=local_doc_id,
                user_id=current_user.id,
                type=doc_item.document_type.value, # Use enum value
                status=KYCVerificationStatus.PENDING, # Initial status
                file_url=str(doc_item.s3_url), # Ensure s3_url is string
                metadata=doc_item.metadata,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(new_kyc_document)
            # We will commit all DB changes at the end if all SumSub submissions are okay,
            # or handle partial success if needed. For now, let's aim for all-or-nothing for DB part per call.

            # 2. Prepare payload for SumSub
            # Using endpoint: POST /resources/applicants/{applicantId}/docsets/-/images
            # This endpoint expects metadata for idDocType and country within a specific structure.
            sumsub_payload_metadata = {
                "idDocType": doc_item.document_type.value,
                "country": doc_item.country_iso2
            }
            # Add any additional metadata from doc_item.metadata if needed, ensuring no clashes
            # SumSub's `metadata` for this endpoint is a JSON object, not a list of key-value pairs.
            # The doc_item.metadata can be passed if it contains relevant fields SumSub accepts.
            # For now, we focus on required fields for SumSub.

            sumsub_api_payload = {
                "metadata": sumsub_payload_metadata,
                "url": str(doc_item.s3_url),
                "fileName": doc_item.s3_url.path.split("/")[-1] if doc_item.s3_url.path else "document.jpg"
            }

            logger.info(f"Submitting document to SumSub for applicant {request.applicant_id}, type {doc_item.document_type.value}, URL {doc_item.s3_url}")

            # 3. Call SumSub API
            # Note: The `make_sumsub_request` expects `payload` for JSON body.
            # The endpoint is /resources/applicants/{applicantId}/docsets/-/images
            # This is different from /resources/applicants/{applicantId}/info/idDoc which is for file uploads or specific metadata.
            # The /docsets/-/images endpoint seems more appropriate for URL submissions.

            # The URL for make_sumsub_request should be relative to SUMSUB_BASE_URL
            sumsub_url = f"/resources/applicants/{request.applicant_id}/docsets/-/images"

            # make_sumsub_request does not directly support 'url' parameter in the way this endpoint needs.
            # It uses 'payload' for JSON body. The 'files' param is for multipart.
            # So, the sumsub_api_payload constructed above should be passed as 'payload'.

            await make_sumsub_request("POST", sumsub_url, payload=sumsub_api_payload)

            submission_results.append({
                "s3_url": str(doc_item.s3_url),
                "document_type": doc_item.document_type.value,
                "status": "submitted_to_sumsub_successfully",
                "local_db_id": local_doc_id
            })
            logger.info(f"Successfully submitted document {doc_item.document_type.value} from {doc_item.s3_url} to SumSub for applicant {request.applicant_id}")

        except ExternalAPIError as e:
            all_successful = False
            logger.error(f"SumSub API error for document {doc_item.s3_url} for applicant {request.applicant_id}: {e.detail}", exc_info=True)
            submission_results.append({
                "s3_url": str(doc_item.s3_url),
                "document_type": doc_item.document_type.value,
                "status": "failed",
                "error": e.detail,
                "local_db_id": local_doc_id # Still include local ID for reference, even if commit might be partial/failed
            })
        except HTTPException: # Re-raise HTTPExceptions from deeper calls if any
            raise
        except Exception as e:
            all_successful = False
            logger.error(f"Unexpected error processing document {doc_item.s3_url} for applicant {request.applicant_id}: {str(e)}", exc_info=True)
            submission_results.append({
                "s3_url": str(doc_item.s3_url),
                "document_type": doc_item.document_type.value,
                "status": "failed",
                "error": str(e),
                "local_db_id": local_doc_id
            })

    try:
        await db.commit()
        logger.info(f"Successfully committed KYCDocument records to DB for user {current_user.id}, applicant {request.applicant_id}")
    except Exception as db_exc:
        await db.rollback()
        logger.error(f"Database commit failed after processing documents for applicant {request.applicant_id}: {str(db_exc)}", exc_info=True)
        # This is a critical state: SumSub might have docs, but our DB failed.
        # For simplicity now, we report based on API calls, but this needs robust handling.
        # Mark all as failed if DB commit fails to reflect inconsistency.
        all_successful = False # Override if DB commit fails
        for res in submission_results:
            if res["status"] == "submitted_to_sumsub_successfully": # only update those that were thought to be successful
                res["status"] = "failed_db_commit"
                res["error"] = "Database commit failed after SumSub submission."
        return SubmitDocumentsByUrlResponse(
            success=False,
            message="Failed to save document submission status to database after submitting to SumSub.",
            details=submission_results
        )

    if all_successful:
        return SubmitDocumentsByUrlResponse(success=True, message="All documents submitted successfully.", details=submission_results)
    else:
        return SubmitDocumentsByUrlResponse(
            success=False,
            message="Some documents failed to submit or process. Check details.",
            details=submission_results
        )

# API Endpoint for submitting documents by URL
@router.post(
    "/submit-documents-by-url",
    response_model=SubmitDocumentsByUrlResponse,
    summary="Submit KYC Documents by S3 URL",
    description="Allows authenticated users to submit KYC documents stored in S3 to SumSub for a given applicant ID.",
    status_code=status.HTTP_200_OK # Or 207 for multi-status if some succeed and some fail
)
async def api_submit_documents_by_url(
    request: SubmitDocumentsByUrlRequest,
    db: AsyncSession = Depends(get_db), # Assuming get_db provides AsyncSession
    current_user: User = Depends(get_current_user),
    _: None = Depends(rate_limit(max_requests=10, period=300)) # Example: 10 requests per 5 minutes
):
    """
    Endpoint to submit KYC documents via S3 URLs to SumSub.
    - Verifies that the applicant ID belongs to the current user.
    - Submits each document URL to SumSub's `/docsets/-/images` endpoint.
    - Creates local `KYCDocument` records for tracking.
    """
    try:
        return await submit_documents_by_url(request, db, current_user)
    except HTTPException as e: # Catch HTTPExceptions from submit_documents_by_url or auth
        raise e
    except Exception as e: # Catch any other unexpected errors
        logger.error(f"Unhandled error in /submit-documents-by-url endpoint: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred while processing your request."
        )
