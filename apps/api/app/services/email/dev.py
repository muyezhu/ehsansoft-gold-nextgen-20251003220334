"""Development environment email provider that saves emails to files."""

import asyncio
import json
import logging
import os
import time
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import settings

# Configure logger
logger = logging.getLogger("app.email.dev")

@dataclass
class DevMailer:
    """
    Development environment email provider that saves emails to files.
    
    This provider is intended for local development where you don't want to
    actually send emails but still want to verify email content.
    """
    
    output_dir: str = field(default_factory=lambda: os.path.join(settings.PATHS.ROOT_DIR, "dev_emails"))
    default_sender: Optional[Tuple[str, Optional[str]]] = None
    
    def __post_init__(self):
        """Ensure the output directory exists."""
        os.makedirs(self.output_dir, exist_ok=True)
        logger.info(f"DevMailer initialized, saving emails to {self.output_dir}")
        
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
        Save an email to a file instead of sending it.
        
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
            Filename where the email was saved
        """
        from_email, from_name = sender
        to_email, to_name = recipient
        
        # Use default sender if provided and no sender specified
        if not from_email and self.default_sender:
            from_email, from_name = self.default_sender
            
        if not from_email:
            logger.warning("No sender email provided, using default")
            from_email = "dev@example.com"
            from_name = "Dev Mailer"
            
        # Generate a unique ID for this email
        timestamp = int(time.time())
        unique_id = f"{timestamp}_{asyncio.current_task().get_name()}"
        
        # Create email metadata
        email_data = {
            "id": unique_id,
            "timestamp": timestamp,
            "datetime": datetime.now().isoformat(),
            "sender": {
                "email": from_email,
                "name": from_name
            },
            "recipient": {
                "email": to_email,
                "name": to_name
            },
            "subject": subject,
            "has_text": text is not None,
            "has_html": html is not None,
            "cc": [{"email": email, "name": name} for email, name in (cc or [])],
            "bcc": [{"email": email, "name": name} for email, name in (bcc or [])],
            "attachments": [{"filename": a.get("filename")} for a in (attachments or [])]
        }
        
        # Create output filenames
        base_filename = f"{timestamp}_{to_email.split('@')[0]}_{subject[:20].replace(' ', '_')}"
        base_path = os.path.join(self.output_dir, base_filename)
        
        # Save metadata
        with open(f"{base_path}.meta.json", "w") as f:
            json.dump(email_data, f, indent=2)
            
        # Save text content if provided
        if text:
            with open(f"{base_path}.txt", "w") as f:
                f.write(text)
                
        # Save HTML content if provided
        if html:
            with open(f"{base_path}.html", "w") as f:
                f.write(html)
                
        # Log the email information
        logger.info(
            f"DEV EMAIL: To: {to_email} ({to_name or ''}) | From: {from_email} ({from_name or ''}) | "
            f"Subject: {subject} | Saved to: {base_path}.*"
        )
        
        # Save any attachments
        if attachments:
            os.makedirs(f"{base_path}_attachments", exist_ok=True)
            for i, attachment in enumerate(attachments):
                filename = attachment.get("filename", f"attachment_{i}")
                content = attachment.get("content", b"")
                
                if isinstance(content, str) and attachment.get("is_base64", False):
                    import base64
                    content = base64.b64decode(content)
                elif isinstance(content, str):
                    content = content.encode("utf-8")
                    
                with open(os.path.join(f"{base_path}_attachments", filename), "wb") as f:
                    f.write(content)
        
        return unique_id 