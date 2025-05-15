"""SendGrid email provider implementation."""

from __future__ import annotations

import base64
import logging
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple, Union

import httpx
from app.core.logger import logger
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from .errors import SendEmailError, InvalidRecipientError, RateLimitError

# Configure logger
logger = logging.getLogger("app.email.sendgrid")

@dataclass
class SendGrid:
    """SendGrid email provider implementation."""
    
    api_key: str
    default_sender: Tuple[str, Optional[str]] = None
    
    async def send_email(
        self,
        *,
        recipient: Tuple[str, Optional[str]],
        sender: Tuple[str, Optional[str]],
        subject: str,
        text: Optional[str] = None,
        html: Optional[str] = None,
        attachments: Optional[List[Dict[str, Any]]] = None,
        categories: Optional[List[str]] = None,
        template_id: Optional[str] = None,
        dynamic_template_data: Optional[Dict[str, Any]] = None,
    ) -> str:
        """
        Send an email using SendGrid.
        
        Args:
            recipient: Tuple of (email, name)
            sender: Tuple of (email, name)
            subject: Email subject
            text: Plain text content
            html: HTML content
            attachments: List of attachment objects
            categories: List of categories for tracking
            template_id: SendGrid template ID
            dynamic_template_data: Data for dynamic template
            
        Returns:
            Message ID if successful
            
        Raises:
            SendEmailError: If sending fails
            InvalidRecipientError: If recipient email is invalid
            RateLimitError: If rate limit is exceeded
        """
        from_email, from_name = sender
        to_email, to_name = recipient
        
        # Use default sender if provided and no sender specified
        if not from_email and self.default_sender:
            from_email, from_name = self.default_sender
            
        if not from_email:
            raise SendEmailError("Sender email is required")
        
        # Prepare personalization
        personalization = {
            "to": [{"email": to_email}]
        }
        
        if to_name:
            personalization["to"][0]["name"] = to_name
            
        if template_id and dynamic_template_data:
            personalization["dynamic_template_data"] = dynamic_template_data
            
        # Prepare email data
        email_data = {
            "personalizations": [personalization],
            "from": {"email": from_email},
            "subject": subject,
        }
        
        if from_name:
            email_data["from"]["name"] = from_name
            
        # Add content
        if html or text:
            email_data["content"] = []
            
            if text:
                email_data["content"].append({
                    "type": "text/plain",
                    "value": text
                })
                
            if html:
                email_data["content"].append({
                    "type": "text/html",
                    "value": html
                })
                
        # Add template ID if provided
        if template_id:
            email_data["template_id"] = template_id
            
        # Add categories if provided
        if categories:
            email_data["categories"] = categories
            
        # Add attachments if provided
        if attachments:
            email_data["attachments"] = []
            for attachment in attachments:
                if isinstance(attachment.get("content"), bytes):
                    # Encode bytes to base64 string
                    content = base64.b64encode(attachment["content"]).decode()
                else:
                    content = attachment["content"]
                    
                email_data["attachments"].append({
                    "content": content,
                    "type": attachment.get("type", "application/octet-stream"),
                    "filename": attachment["filename"],
                    "disposition": attachment.get("disposition", "attachment")
                })
                
        # Send email
        return await self._send_request(email_data)
    
    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=10),
        retry=retry_if_exception_type((httpx.ConnectTimeout, httpx.ReadTimeout)),
        reraise=True
    )
    async def _send_request(self, email_data: Dict[str, Any]) -> str:
        """
        Send request to SendGrid API.
        
        Args:
            email_data: Email data to send
            
        Returns:
            Message ID if successful
            
        Raises:
            SendEmailError: If sending fails
            InvalidRecipientError: If recipient email is invalid
            RateLimitError: If rate limit is exceeded
        """
        try:
            url = "https://api.sendgrid.com/v3/mail/send"
            
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(
                    url,
                    json=email_data,
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json"
                    }
                )
                
                # Handle response
                if response.status_code == 202:
                    # Successful
                    message_id = response.headers.get("X-Message-Id", "unknown")
                    logger.info(f"SendGrid message sent successfully, ID: {message_id}")
                    return message_id
                    
                elif response.status_code == 400:
                    # Bad request - usually invalid email
                    error_data = response.json()
                    error_message = error_data.get("errors", [{"message": "Invalid request"}])[0].get("message")
                    logger.error(f"SendGrid invalid request: {error_message}")
                    
                    if "recipient" in error_message.lower():
                        raise InvalidRecipientError(error_message)
                    else:
                        raise SendEmailError(error_message)
                        
                elif response.status_code == 429:
                    # Rate limit exceeded
                    logger.warning("SendGrid rate limit exceeded")
                    raise RateLimitError("Rate limit exceeded")
                    
                else:
                    # Other error
                    try:
                        error_data = response.json()
                        error_message = error_data.get("errors", [{"message": "Unknown error"}])[0].get("message")
                    except:
                        error_message = f"HTTP {response.status_code}: {response.text}"
                        
                    logger.error(f"SendGrid error: {error_message}")
                    raise SendEmailError(error_message)
                    
        except (InvalidRecipientError, RateLimitError):
            # Re-raise these specific exceptions
            raise
            
        except httpx.ConnectTimeout:
            logger.warning("Connection timeout with SendGrid")
            raise
            
        except httpx.ReadTimeout:
            logger.warning("Read timeout with SendGrid")
            raise
            
        except Exception as e:
            logger.error(f"Error sending email via SendGrid: {str(e)}", exc_info=True)
            raise SendEmailError(str(e)) 