"""
Contact form API endpoint for sending user inquiries via SendGrid.

This module provides a FastAPI router for handling contact form submissions,
including spam detection and email delivery via SendGrid.
"""

import json
import logging
import uuid
import hmac
import hashlib
from datetime import datetime
from typing import Optional
import re

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer
from pydantic import BaseModel, EmailStr, Field, validator
from app.core.rate_limit import rate_limit
from app.core.config import settings
from app.core.redis import get_redis_client

# Configure logging
logger = logging.getLogger(__name__)

# Security scheme
security = HTTPBearer(auto_error=False)
router = APIRouter(prefix="/contact", tags=["contact"])

# SendGrid API key (would be loaded from env/settings in production)
SENDGRID_API_KEY = settings.SENDGRID_API_KEY
SENDGRID_FROM_EMAIL = settings.SENDGRID_FROM_EMAIL
SENDGRID_TO_EMAIL = settings.SENDGRID_TO_EMAIL

# Pydantic models
class ContactRequest(BaseModel):
    """Request for contact form submission."""
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr = Field(...)
    subject: str = Field(..., min_length=3, max_length=200)
    message: str = Field(..., min_length=10, max_length=5000)
    phone: Optional[str] = Field(None, max_length=20)
    captcha_token: Optional[str] = None
    
    @validator('name')
    def name_must_be_valid(cls, v):
        """Validate that the name contains only valid characters."""
        if not re.match(r'^[a-zA-Z\s\u0600-\u06FF.\'()-]+$', v):
            raise ValueError('Name contains invalid characters')
        return v
    
    @validator('message')
    def message_must_not_contain_spam(cls, v):
        """Basic spam detection for message content."""
        spam_keywords = [
            'viagra', 'cialis', 'bitcoin', 'crypto', 'lottery', 'winner',
            'million dollar', 'casino', 'jackpot', 'loan offer', 'debt relief'
        ]
        
        v_lower = v.lower()
        for keyword in spam_keywords:
            if keyword in v_lower:
                raise ValueError(f'Message contains potentially prohibited content')
        
        # Check for too many URLs (likely spam)
        url_count = len(re.findall(r'https?://(?:[-\w.]|(?:%[\da-fA-F]{2}))+', v))
        if url_count > 3:
            raise ValueError('Message contains too many URLs')
            
        return v

class ContactResponse(BaseModel):
    """Response for contact form submission."""
    id: str
    status: str
    message: str
    timestamp: str

# Helper function to calculate spam score
async def calculate_spam_score(request: ContactRequest, ip_address: str) -> float:
    """
    Calculate spam score based on various factors.
    
    Higher score indicates higher likelihood of spam.
    Score > 0.7 should be rejected.
    """
    score = 0.0
    
    # Check for common spam patterns in email
    if any(pattern in request.email.lower() for pattern in ['.ru', '.cn']):
        score += 0.2
    
    # Check for suspicious domains
    suspicious_domains = ['mailinator.com', 'tempmail.com', 'guerrillamail.com']
    if any(domain in request.email.lower() for domain in suspicious_domains):
        score += 0.5
    
    # Check message for spam characteristics
    message_lower = request.message.lower()
    
    # Too many capital letters
    caps_ratio = sum(1 for c in request.message if c.isupper()) / max(len(request.message), 1)
    if caps_ratio > 0.3:
        score += 0.2
    
    # Check for suspicious keywords
    mild_spam_keywords = ['discount', 'offer', 'click here', 'buy now', 'free']
    for keyword in mild_spam_keywords:
        if keyword in message_lower:
            score += 0.1
    
    # Too many exclamation marks
    if request.message.count('!') > 5:
        score += 0.2
    
    # Check for IP rate limiting in Redis
    redis_client = await get_redis_client()
    ip_count = await redis_client.get(f"contact:ip:{ip_address}")
    if ip_count:
        ip_count = int(ip_count)
        if ip_count > 5:
            score += 0.3
    
    # Update IP count
    await redis_client.incr(f"contact:ip:{ip_address}")
    await redis_client.expire(f"contact:ip:{ip_address}", 3600)  # 1 hour
    
    # Check for email rate limiting in Redis
    email_count = await redis_client.get(f"contact:email:{request.email}")
    if email_count:
        email_count = int(email_count)
        if email_count > 3:
            score += 0.4
    
    # Update email count
    await redis_client.incr(f"contact:email:{request.email}")
    await redis_client.expire(f"contact:email:{request.email}", 86400)  # 24 hours
    
    return score

# Helper function to send email via SendGrid
async def send_email_via_sendgrid(data: ContactRequest, spam_score: float) -> bool:
    """
    Send email via SendGrid API.
    
    In a production environment, this would use the SendGrid Python SDK.
    """
    import httpx
    
    # Prepare the SendGrid API request
    url = "https://api.sendgrid.com/v3/mail/send"
    
    # Add spam score warning to email subject if it's elevated
    subject_prefix = ""
    if spam_score > 0.4:
        subject_prefix = f"[SPAM SCORE: {spam_score:.2f}] "
    
    # Prepare the email payload
    payload = {
        "personalizations": [
            {
                "to": [{"email": SENDGRID_TO_EMAIL}],
                "subject": f"{subject_prefix}{data.subject}"
            }
        ],
        "from": {"email": SENDGRID_FROM_EMAIL, "name": "MelliGold Contact Form"},
        "reply_to": {"email": data.email, "name": data.name},
        "content": [
            {
                "type": "text/plain",
                "value": f"Name: {data.name}\nEmail: {data.email}\nPhone: {data.phone or 'Not provided'}\n\nMessage:\n{data.message}"
            },
            {
                "type": "text/html",
                "value": f"""
                <h2>Contact Form Submission</h2>
                <p><strong>Name:</strong> {data.name}</p>
                <p><strong>Email:</strong> {data.email}</p>
                <p><strong>Phone:</strong> {data.phone or 'Not provided'}</p>
                <p><strong>Spam Score:</strong> {spam_score:.2f}</p>
                <h3>Message:</h3>
                <p style="white-space: pre-line;">{data.message}</p>
                """
            }
        ]
    }
    
    # Send the request
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                url,
                json=payload,
                headers={
                    "Authorization": f"Bearer {SENDGRID_API_KEY}",
                    "Content-Type": "application/json"
                }
            )
        
        if response.status_code >= 200 and response.status_code < 300:
            logger.info(f"Email sent successfully via SendGrid: {response.status_code}")
            return True
        else:
            logger.error(f"SendGrid API error: {response.status_code} - {response.text}")
            return False
    
    except Exception as e:
        logger.error(f"Error sending email via SendGrid: {str(e)}")
        return False

@router.post("", response_model=ContactResponse, status_code=201)
async def submit_contact_form(
    request: ContactRequest,
    background_tasks: BackgroundTasks,
    req: Request,
    _: None = Depends(rate_limit(max_requests=5, period=60))
):
    """
    Submit a contact form inquiry.
    
    This endpoint handles contact form submissions, performs spam detection,
    and forwards valid messages to SendGrid for delivery.
    """
    # Get client IP for spam detection
    client_ip = req.client.host
    
    try:
        # Calculate spam score
        spam_score = await calculate_spam_score(request, client_ip)
        
        # Generate a unique ID for this contact request
        contact_id = str(uuid.uuid4())
        
        # Store contact form data in Redis
        redis_client = await get_redis_client()
        contact_data = {
            "id": contact_id,
            "name": request.name,
            "email": request.email,
            "subject": request.subject,
            "message": request.message,
            "phone": request.phone,
            "ip_address": client_ip,
            "spam_score": spam_score,
            "timestamp": datetime.now().isoformat()
        }
        
        # Store in Redis with 30-day expiry
        await redis_client.set(
            f"contact:{contact_id}",
            json.dumps(contact_data),
            ex=2592000  # 30 days
        )
        
        # If spam score is too high, reject the submission
        if spam_score > 0.7:
            logger.warning(f"Contact form submission rejected due to high spam score: {spam_score}")
            return ContactResponse(
                id=contact_id,
                status="rejected",
                message="Your message was flagged as potentially inappropriate. If this is an error, please try again or contact us directly.",
                timestamp=datetime.now().isoformat()
            )
        
        # Send email via SendGrid in the background
        background_tasks.add_task(send_email_via_sendgrid, request, spam_score)
        
        # Return success response
        return ContactResponse(
            id=contact_id,
            status="submitted",
            message="Thank you for your message. We'll get back to you soon.",
            timestamp=datetime.now().isoformat()
        )
    
    except Exception as e:
        logger.error(f"Error processing contact form: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process contact form: {str(e)}"
        ) 