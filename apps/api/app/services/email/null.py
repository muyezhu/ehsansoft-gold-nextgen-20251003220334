"""Null email provider implementation for testing/development."""

from __future__ import annotations

import logging
import uuid
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

# Configure logger
logger = logging.getLogger("app.email.null")

@dataclass
class Null:
    """
    Null email provider implementation.
    
    This provider doesn't actually send emails, but logs the attempt
    and returns a fake message ID. Useful for testing and development.
    """
    
    default_sender: Optional[Tuple[str, Optional[str]]] = None
    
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
        **kwargs: Any,
    ) -> str:
        """
        Pretend to send an email but just log it.
        
        Args:
            recipient: Tuple of (email, name)
            sender: Tuple of (email, name)
            subject: Email subject
            text: Plain text content
            html: HTML content
            attachments: List of attachment dictionaries
            cc: List of CC recipients
            bcc: List of BCC recipients
            **kwargs: Additional arguments (ignored)
            
        Returns:
            Fake message ID
        """
        from_email, from_name = sender
        to_email, to_name = recipient
        
        # Use default sender if provided and no sender specified
        if not from_email and self.default_sender:
            from_email, from_name = self.default_sender
        
        # Generate fake message ID
        message_id = f"NULL-{uuid.uuid4()}"
        
        # Log the email information
        logger.info(
            f"NULL EMAIL: To: {to_email} ({to_name or ''}) | From: {from_email} ({from_name or ''}) | "
            f"Subject: {subject} | Message ID: {message_id}"
        )
        
        # Log email length info without content
        content_info = []
        if text:
            content_info.append(f"Text: {len(text)} chars")
        if html:
            content_info.append(f"HTML: {len(html)} chars")
        if attachments:
            content_info.append(f"Attachments: {len(attachments)}")
        
        if content_info:
            logger.debug(f"NULL EMAIL CONTENT: {' | '.join(content_info)}")
        
        return message_id
