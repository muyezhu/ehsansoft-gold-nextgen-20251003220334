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
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form, Header, Request, BackgroundTasks, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, HttpUrl
import httpx
import redis.asyncio as redis

from app.core.config import settings
from app.core.redis import get_redis_client
from app.auth.dependencies import get_current_user, get_user_id_from_token
from app.core.rate_limit import rate_limit
from app.models.user import User
from app.services.notifications import create_notification

# Security setup
security = HTTPBearer()

# Create router
router = APIRouter(prefix="/kyc", tags=["KYC"])

# Define SumSub configurations
SUMSUB_APP_TOKEN = settings.SUMSUB_APP_TOKEN
SUMSUB_SECRET_KEY = settings.SUMSUB_SECRET_KEY
SUMSUB_BASE_URL = "https://api.sumsub.com"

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

async def make_sumsub_request(method: str, url: str, payload: Any = None, files: Any = None) -> Dict:
    """Make an API request to SumSub."""
    ts = str(int(time.time()))
    full_url = f"{SUMSUB_BASE_URL}{url}"
    
    # Prepare headers
    headers = {
        "X-App-Token": SUMSUB_APP_TOKEN,
        "X-App-Access-Sig": await sign_request(method, full_url, ts, json.dumps(payload).encode("utf-8") if payload else b""),
        "X-App-Access-Ts": ts
    }
    
    async with httpx.AsyncClient() as client:
        if method == "GET":
            response = await client.get(full_url, headers=headers)
        elif method == "POST":
            if files:
                # Don't include the payload in the signature calculation for file uploads
                headers["X-App-Access-Sig"] = await sign_request(method, full_url, ts)
                response = await client.post(full_url, headers=headers, data=payload, files=files)
            else:
                response = await client.post(full_url, headers=headers, json=payload)
        elif method == "DELETE":
            response = await client.delete(full_url, headers=headers)
        else:
            raise ValueError(f"Unsupported method: {method}")
    
    if response.status_code >= 400:
        raise HTTPException(
            status_code=response.status_code,
            detail=f"SumSub API error: {response.text}"
        )
    
    return response.json()

# KYC API endpoints
@router.get("/status", response_model=KYCStatus)
async def get_kyc_status(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    """
    Get the current KYC verification status for the authenticated user.
    
    This endpoint returns the user's verification status, level, and 
    any additional information such as rejection reasons.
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
    credentials: HTTPAuthorizationCredentials = Depends(security),
    level_name: str = "basic",
    _: None = Depends(rate_limit(max_requests=10, period=60))
):
    """
    Get a SumSub access token for the frontend SDK.
    
    This token is used to initialize the SumSub Web SDK on the frontend.
    The level_name parameter determines which verification level to use.
    """
    user_id = await get_user_id_from_token(credentials.credentials)
    
    # Get user from database
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get redis client
    redis_client = await get_redis_client()
    
    # Check if user already has an applicant ID
    applicant_id = await redis_client.get(f"kyc:applicant:{user_id}")
    applicant_id = applicant_id.decode("utf-8") if applicant_id else None
    
    # If no applicant ID exists, create a new applicant
    if not applicant_id:
        # Create applicant in SumSub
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
            await redis_client.set(f"kyc:updated:{user_id}", datetime.now().isoformat())
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to create applicant: {str(e)}"
            )
    
    # Get access token from SumSub
    try:
        token_data = await make_sumsub_request(
            "POST", 
            f"/resources/accessTokens?userId={user_id}&levelName={level_name}",
            None
        )
        
        return AccessTokenResponse(
            token=token_data.get("token"),
            expires_at=datetime.now() + timedelta(seconds=token_data.get("expiresIn", 600)),
            user_id=str(user_id),
            applicant_id=applicant_id,
            level_name=level_name
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get access token: {str(e)}"
        )

@router.post("/webhook", status_code=200)
async def sumsub_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    x_sumsub_signature: str = Header(None),
):
    """
    Webhook endpoint for receiving status updates from SumSub.
    
    This endpoint is called by SumSub when there is a change in the verification
    status of an applicant.
    """
    # Read request body
    body = await request.body()
    
    # Verify signature
    if SUMSUB_SECRET_KEY and x_sumsub_signature:
        signature = hmac.new(
            SUMSUB_SECRET_KEY.encode("utf-8"),
            body,
            hashlib.sha256
        ).hexdigest()
        
        if signature != x_sumsub_signature:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid signature"
            )
    
    # Parse event data
    try:
        event_data = json.loads(body)
        event = KYCWebhookEvent(**event_data)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid event data: {str(e)}"
        )
    
    # Process different event types
    if event.type == "applicantReviewed":
        # Process review result
        review_status = event.reviewStatus
        user_id = event.externalUserId
        applicant_id = event.applicantId
        
        # Get redis client
        redis_client = await get_redis_client()
        
        # Update verification status in database
        user = await User.get(user_id)
        if not user:
            return {"status": "error", "message": "User not found"}
        
        # Update user based on review result
        if review_status == "approved":
            user.has_completed_kyc = True
            user.kyc_level = 2  # Advanced level
            await user.save()
            
            # Remove any rejection reason
            await redis_client.delete(f"kyc:rejection:{applicant_id}")
            
            # Create notification
            background_tasks.add_task(
                create_notification,
                user_id=user_id,
                title="احراز هویت تأیید شد",
                content="احراز هویت شما با موفقیت تأیید شد. اکنون می‌توانید از تمامی امکانات پلتفرم استفاده کنید.",
                notification_type="kyc",
                reference_id=str(applicant_id)
            )
        elif review_status == "declined":
            user.has_completed_kyc = False
            await user.save()
            
            # Store rejection reason
            rejection_reason = "احراز هویت شما تأیید نشد. لطفاً مجدداً تلاش کنید."
            if event.reviewResult and "moderationComment" in event.reviewResult:
                rejection_reason = event.reviewResult["moderationComment"]
            
            await redis_client.set(f"kyc:rejection:{applicant_id}", rejection_reason)
            
            # Create notification
            background_tasks.add_task(
                create_notification,
                user_id=user_id,
                title="احراز هویت تأیید نشد",
                content=f"احراز هویت شما تأیید نشد. دلیل: {rejection_reason}",
                notification_type="kyc",
                reference_id=str(applicant_id)
            )
        
        # Update last updated timestamp
        await redis_client.set(f"kyc:updated:{user_id}", datetime.now().isoformat())
    
    # Always return a success response to acknowledge receipt
    return {"status": "success"}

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