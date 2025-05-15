"""AWS SES email provider implementation."""

from __future__ import annotations

import base64
import logging
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple, Union

import httpx
from aioaws.ses import SesConfig, SesClient, SesRecipient, SesAttachment
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from app.core.logger import logger
from .errors import SendEmailError, InvalidRecipientError, RateLimitError, AttachmentError, ConfigurationError

# Configure logger
logger = logging.getLogger("app.email.ses")

@dataclass
class SES:
    """AWS SES email provider implementation."""
    
    access_key: str
    secret_key: str
    region: str
    default_sender: Optional[Tuple[str, Optional[str]]] = None
    _client: Optional[SesClient] = field(default=None, init=False)

    def __post_init__(self):
        """Initialize the SES client."""
        try:
            # Create a SES client with an httpx AsyncClient
            self._client = SesClient(
                httpx.AsyncClient(), 
                SesConfig(self.access_key, self.secret_key, self.region)
            )
            logger.info(f"SES client initialized for region {self.region}")
        except Exception as e:
            logger.error(f"Failed to initialize SES client: {str(e)}", exc_info=True)
            raise ConfigurationError(f"SES client initialization failed: {str(e)}") from e

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=10),
        retry=retry_if_exception_type((httpx.ConnectTimeout, httpx.ReadTimeout, httpx.RequestError)),
        reraise=True
    )
    async def send_email(
        self,
        *,
        recipient: Tuple[str, Optional[str]],
        sender: Tuple[str, Optional[str]],
        subject: str,
        text: Optional[str] = None,
        html: Optional[str] = None,
        attachments: Optional[List[Dict[str, Any]]] = None,
        cc: Optional[List[Tuple[str, Optional[str]]]] = None,
        bcc: Optional[List[Tuple[str, Optional[str]]]] = None,
    ) -> str:
        """
        Send an email using AWS SES.
        
        Args:
            recipient: Tuple of (email, name)
            sender: Tuple of (email, name)
            subject: Email subject
            text: Plain text content
            html: HTML content
            attachments: List of attachment dictionaries
            cc: List of CC recipients
            bcc: List of BCC recipients
            
        Returns:
            Message ID if successful
            
        Raises:
            SendEmailError: If sending fails
            InvalidRecipientError: If recipient email is invalid
            RateLimitError: If rate limit is exceeded
            AttachmentError: If attachment processing fails
        """
        from_email, from_name = sender
        to_email, to_name = recipient
        
        # Use default sender if provided and no sender specified
        if not from_email and self.default_sender:
            from_email, from_name = self.default_sender
            
        if not from_email:
            raise SendEmailError("Sender email is required")
            
        # Ensure we have at least one content type
        text_body = text or ""
        
        # Process attachments
        ses_attachments = []
        if attachments:
            for attachment in attachments:
                try:
                    content = attachment["content"]
                    if isinstance(content, str) and not attachment.get("is_base64", False):
                        # Convert string to bytes if not already base64
                        content = content.encode("utf-8")
                    elif isinstance(content, str) and attachment.get("is_base64", False):
                        # Decode base64 string to bytes
                        content = base64.b64decode(content)
                        
                    ses_attachments.append(
                        SesAttachment(
                            content=content, 
                            filename=attachment["filename"],
                            mime_type=attachment.get("type", "application/octet-stream")
                        )
                    )
                except Exception as e:
                    logger.error(f"Failed to process attachment: {str(e)}", exc_info=True)
                    raise AttachmentError(f"Failed to process attachment: {str(e)}") from e
                    
        # Process CC recipients
        cc_recipients = []
        if cc:
            for cc_email, cc_name in cc:
                cc_recipients.append(SesRecipient(cc_email, cc_name))
                
        # Process BCC recipients
        bcc_recipients = []
        if bcc:
            for bcc_email, bcc_name in bcc:
                bcc_recipients.append(SesRecipient(bcc_email, bcc_name))
        
        try:
            # Send the email
            if self._client is None:
                raise ConfigurationError("SES client not initialized")
                
            message_id = await self._client.send_email(
                e_from=SesRecipient(from_email, from_name),
                subject=subject,
                to=[SesRecipient(to_email, to_name)],
                text_body=text_body,
                html_body=html,
                cc=cc_recipients if cc_recipients else None,
                bcc=bcc_recipients if bcc_recipients else None,
                attachments=ses_attachments if ses_attachments else None,
            )
            logger.info(f"SES message sent successfully, ID: {message_id}")
            return message_id
            
        except httpx.ConnectTimeout:
            logger.warning("Connection timeout with AWS SES")
            raise
            
        except httpx.ReadTimeout:
            logger.warning("Read timeout with AWS SES")
            raise
            
        except httpx.RequestError as e:
            error_message = str(e)
            logger.error(f"SES request error: {error_message}", exc_info=True)
            
            # Handle specific error types based on error message
            if "Invalid email" in error_message or "Email address is not verified" in error_message:
                raise InvalidRecipientError(error_message) from e
            elif "Throttling" in error_message or "Rate exceeded" in error_message:
                raise RateLimitError(error_message) from e
            else:
                raise SendEmailError(error_message) from e
                
        except Exception as e:
            logger.error(f"Error sending email via SES: {str(e)}", exc_info=True)
            raise SendEmailError(str(e)) from e
