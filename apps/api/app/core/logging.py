"""
Logging configuration for the application.

This module provides a PII redaction filter and configures the application's
logging to ensure sensitive information is never logged.
"""
import logging
import re
from typing import Dict, List, Pattern, Tuple, Set


class PIIFilter(logging.Filter):
    """
    Filter to redact Personally Identifiable Information (PII) from log messages.
    
    This filter scans log messages for patterns that might contain PII and
    replaces them with a redaction marker.
    """
    
    def __init__(self) -> None:
        """Initialize the PII filter with regex patterns for detection."""
        super().__init__()
        
        # Define patterns for various types of PII
        self.patterns: Dict[str, Pattern] = {
            # Email addresses
            "email": re.compile(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'),
            
            # Phone numbers - various formats
            "phone": re.compile(r'(\+\d{1,3})?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}'),
            
            # JWT tokens - look for eyJ (base64 encoded JSON header)
            "jwt": re.compile(r'eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+'),
            
            # API keys - common formats
            "api_key": re.compile(r'(api[_-]?key|apikey|access[_-]?key|auth[_-]?key)[=: "\']([a-zA-Z0-9]{20,})'),
            
            # Credit card numbers
            "credit_card": re.compile(r'\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}'),
            
            # National ID numbers (general pattern, would need country-specific rules)
            "national_id": re.compile(r'\d{3}[\s-]?\d{2}[\s-]?\d{4}'),  # SSN-like
            
            # IP addresses
            "ip_address": re.compile(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}'),
            
            # Password values in logs
            "password": re.compile(r'(password|pwd|passwd)[=: "\']([^"\'\s]{6,})')
        }
        
        # Words that should not be redacted even if they match patterns
        self.whitelist: Set[str] = {
            "user@example.com",  # Example email in documentation
            "127.0.0.1",  # Localhost IP
            "0.0.0.0",    # Default binding IP
        }
        
        # Redaction markers for each type
        self.redaction_markers: Dict[str, str] = {
            "email": "[REDACTED-EMAIL]",
            "phone": "[REDACTED-PHONE]",
            "jwt": "[REDACTED-JWT]",
            "api_key": "[REDACTED-API-KEY]",
            "credit_card": "[REDACTED-CC]",
            "national_id": "[REDACTED-ID]",
            "ip_address": "[REDACTED-IP]",
            "password": "[REDACTED-PASSWORD]"
        }
    
    def filter(self, record: logging.LogRecord) -> bool:
        """
        Filter log records to redact PII.
        
        Args:
            record: LogRecord to filter
            
        Returns:
            bool: Always True (allowing the log record but with redacted content)
        """
        if record.getMessage():
            # Convert to string in case getMessage returns something else
            message = str(record.getMessage())
            
            # Skip redaction for whitelisted terms
            for term in self.whitelist:
                if term in message:
                    # Replace with placeholder temporarily to avoid redacting it
                    message = message.replace(term, "___WHITELISTED_TERM___")
            
            # Apply redaction for each pattern
            for pii_type, pattern in self.patterns.items():
                message = pattern.sub(self.redaction_markers[pii_type], message)
            
            # Restore whitelisted terms
            message = message.replace("___WHITELISTED_TERM___", term)
            
            # Override the log message with the redacted version
            # Note: This is a bit of a hack since getMessage() is not meant to be overridden
            record.msg = message
            
            # If args were used for formatting, clear them since we've already formatted
            if record.args:
                record.args = ()
        
        return True


def setup_logging() -> None:
    """
    Configure application logging.
    
    Sets up log handlers, formats, and adds the PII filter to
    ensure sensitive data is not logged.
    """
    # Create PII filter
    pii_filter = PIIFilter()
    
    # Get root logger
    root_logger = logging.getLogger()
    
    # Add filter to root logger
    root_logger.addFilter(pii_filter)
    
    # Also add filter to commonly used loggers
    common_loggers = [
        "uvicorn",
        "uvicorn.access",
        "fastapi",
        "sqlalchemy",
        "app",
    ]
    
    for logger_name in common_loggers:
        logger = logging.getLogger(logger_name)
        logger.addFilter(pii_filter)
    
    # Note: This setup assumes your logging configuration (e.g., levels, handlers)
    # is done elsewhere, such as in a config file or the main application setup.
    # This function just adds the PII filter to existing loggers. 