"""
PII (Personally Identifiable Information) filtering middleware.

This module provides a middleware for filtering/redacting PII from logs
to ensure compliance with data protection regulations.
"""
import re
import logging
import json
from typing import Pattern, List, Dict, Any, Optional, Union
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp

# Configure logger
logger = logging.getLogger(__name__)


class PIIFilter:
    """
    PII filtering utility class.
    
    Contains methods for redacting sensitive information from strings and objects.
    """
    
    # Regex patterns for different types of PII
    EMAIL_PATTERN: Pattern = re.compile(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+')
    PHONE_PATTERN: Pattern = re.compile(r'\b(?:\+\d{1,3}[- ]?)?\(?\d{3}\)?[- ]?\d{3,4}[- ]?\d{4}\b')
    ID_CARD_PATTERN: Pattern = re.compile(r'\b\d{10,14}\b')  # National ID card numbers
    IP_PATTERN: Pattern = re.compile(r'\b(?:\d{1,3}\.){3}\d{1,3}\b')
    JWT_PATTERN: Pattern = re.compile(r'eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+')
    CREDIT_CARD_PATTERN: Pattern = re.compile(r'\b(?:\d{4}[- ]?){3}\d{4}\b')
    SSN_PATTERN: Pattern = re.compile(r'\b\d{3}-\d{2}-\d{4}\b')  # US SSN format
    
    # JSON keys that typically contain sensitive data
    SENSITIVE_KEYS = [
        'password', 'token', 'secret', 'key', 'auth', 'credential', 'jwt',
        'email', 'phone', 'mobile', 'address', 'birth', 'ssn', 'social',
        'credit', 'card', 'cvv', 'pan', 'account', 'iban', 'license'
    ]
    
    # Default replacements
    EMAIL_REPLACEMENT = "[REDACTED_EMAIL]"
    PHONE_REPLACEMENT = "[REDACTED_PHONE]"
    ID_REPLACEMENT = "[REDACTED_ID]"
    IP_REPLACEMENT = "[REDACTED_IP]"
    TOKEN_REPLACEMENT = "[REDACTED_TOKEN]"
    CREDIT_CARD_REPLACEMENT = "[REDACTED_CC]"
    SSN_REPLACEMENT = "[REDACTED_SSN]"
    GENERIC_REPLACEMENT = "[REDACTED]"
    
    @classmethod
    def redact_pii(cls, text: str) -> str:
        """
        Redact PII from a string.
        
        Args:
            text: Input string that may contain PII
            
        Returns:
            str: String with PII redacted
        """
        if not isinstance(text, str):
            return text
            
        # Apply all regex pattern replacements
        text = cls.EMAIL_PATTERN.sub(cls.EMAIL_REPLACEMENT, text)
        text = cls.PHONE_PATTERN.sub(cls.PHONE_REPLACEMENT, text)
        text = cls.ID_CARD_PATTERN.sub(cls.ID_REPLACEMENT, text)
        text = cls.IP_PATTERN.sub(cls.IP_REPLACEMENT, text)
        text = cls.JWT_PATTERN.sub(cls.TOKEN_REPLACEMENT, text)
        text = cls.CREDIT_CARD_PATTERN.sub(cls.CREDIT_CARD_REPLACEMENT, text)
        text = cls.SSN_PATTERN.sub(cls.SSN_REPLACEMENT, text)
        
        return text
    
    @classmethod
    def redact_object(cls, obj: Any) -> Any:
        """
        Recursively redact PII from an object (dict, list, or scalar).
        
        Args:
            obj: Input object that may contain PII
            
        Returns:
            Any: Object with PII redacted
        """
        if isinstance(obj, dict):
            return cls._redact_dict(obj)
        elif isinstance(obj, list):
            return cls._redact_list(obj)
        elif isinstance(obj, str):
            return cls.redact_pii(obj)
        else:
            return obj
    
    @classmethod
    def _redact_dict(cls, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Redact PII from a dictionary.
        
        Args:
            data: Input dictionary
            
        Returns:
            Dict[str, Any]: Dictionary with PII redacted
        """
        result = {}
        for key, value in data.items():
            # Check if this key indicates sensitive data
            is_sensitive = any(
                sensitive_key in key.lower() 
                for sensitive_key in cls.SENSITIVE_KEYS
            )
            
            if is_sensitive and isinstance(value, str):
                # Fully redact sensitive values
                result[key] = cls.GENERIC_REPLACEMENT
            elif isinstance(value, dict):
                # Recursively process nested dicts
                result[key] = cls._redact_dict(value)
            elif isinstance(value, list):
                # Recursively process lists
                result[key] = cls._redact_list(value)
            elif isinstance(value, str):
                # Apply regex-based redaction to string values
                result[key] = cls.redact_pii(value)
            else:
                # Keep non-string values as is
                result[key] = value
                
        return result
    
    @classmethod
    def _redact_list(cls, data: List[Any]) -> List[Any]:
        """
        Redact PII from a list.
        
        Args:
            data: Input list
            
        Returns:
            List[Any]: List with PII redacted
        """
        result = []
        for item in data:
            if isinstance(item, dict):
                result.append(cls._redact_dict(item))
            elif isinstance(item, list):
                result.append(cls._redact_list(item))
            elif isinstance(item, str):
                result.append(cls.redact_pii(item))
            else:
                result.append(item)
                
        return result
    
    @classmethod
    def redact_headers(cls, headers: Dict[str, str]) -> Dict[str, str]:
        """
        Redact sensitive information from HTTP headers.
        
        Args:
            headers: HTTP headers dictionary
            
        Returns:
            Dict[str, str]: Headers with sensitive information redacted
        """
        sensitive_headers = [
            'authorization', 'cookie', 'set-cookie', 'x-api-key',
            'x-auth-token', 'proxy-authorization'
        ]
        
        result = {}
        for name, value in headers.items():
            lower_name = name.lower()
            if lower_name in sensitive_headers:
                result[name] = cls.TOKEN_REPLACEMENT
            else:
                result[name] = value
                
        return result


class PIIFilterMiddleware(BaseHTTPMiddleware):
    """
    Middleware for filtering PII from request and response data before logging.
    
    This middleware inspects incoming requests and outgoing responses,
    redacting sensitive information before it reaches the logs.
    """
    
    def __init__(self, app: ASGIApp):
        """
        Initialize the middleware.
        
        Args:
            app: ASGI application
        """
        super().__init__(app)
    
    async def dispatch(
        self, request: Request, call_next: callable
    ) -> Response:
        """
        Process the request and response, filtering PII before logging.
        
        Args:
            request: FastAPI request object
            call_next: Function to call the next middleware or route handler
            
        Returns:
            Response: FastAPI response object
        """
        # Process the request
        try:
            # Clone request data for logging (don't modify the actual request)
            request_data = await self._get_request_data(request)
            redacted_request = PIIFilter.redact_object(request_data)
            
            # Log the redacted request
            logger.info(
                f"Request: {request.method} {request.url.path} - "
                f"Redacted payload: {json.dumps(redacted_request)}"
            )
        except Exception as e:
            # Don't let logging errors interfere with request processing
            logger.error(f"Error during request PII filtering: {str(e)}")
            
        # Process the response
        response = await call_next(request)
        
        # Process the response for logging
        try:
            # Clone response data for logging (don't modify the actual response)
            response_data = await self._get_response_data(response)
            
            # Redact PII from response
            if response_data:
                redacted_response = PIIFilter.redact_object(response_data)
                
                # Log the redacted response
                logger.info(
                    f"Response: {response.status_code} - "
                    f"Redacted payload: {json.dumps(redacted_response)}"
                )
        except Exception as e:
            # Don't let logging errors interfere with response
            logger.error(f"Error during response PII filtering: {str(e)}")
            
        return response
    
    async def _get_request_data(self, request: Request) -> Dict[str, Any]:
        """
        Extract request data for logging.
        
        Args:
            request: FastAPI request object
            
        Returns:
            Dict[str, Any]: Request data including headers, query params, and body
        """
        headers = dict(request.headers)
        redacted_headers = PIIFilter.redact_headers(headers)
        
        # Try to parse request body if possible
        try:
            body = await request.body()
            body_str = body.decode('utf-8')
            
            try:
                body_data = json.loads(body_str)
            except json.JSONDecodeError:
                body_data = body_str
        except Exception:
            body_data = None
            
        return {
            "method": request.method,
            "url": str(request.url),
            "path_params": dict(request.path_params),
            "query_params": dict(request.query_params),
            "headers": redacted_headers,
            "body": body_data
        }
    
    async def _get_response_data(self, response: Response) -> Optional[Dict[str, Any]]:
        """
        Extract response data for logging.
        
        Args:
            response: FastAPI response object
            
        Returns:
            Optional[Dict[str, Any]]: Response data including headers and body
        """
        # Only try to parse JSON responses
        if "application/json" not in response.headers.get("content-type", ""):
            return None
            
        headers = dict(response.headers)
        redacted_headers = PIIFilter.redact_headers(headers)
        
        # Try to parse response body if possible
        try:
            body_str = response.body.decode('utf-8')
            try:
                body_data = json.loads(body_str)
            except json.JSONDecodeError:
                body_data = body_str
        except Exception:
            body_data = None
            
        return {
            "status_code": response.status_code,
            "headers": redacted_headers,
            "body": body_data
        }


# Logging filter class for use with Python's logging module
class PIILoggingFilter(logging.Filter):
    """
    Logging filter to redact PII from log records.
    
    This filter can be added to any logger to process log messages
    before they are output to handlers.
    """
    
    def filter(self, record: logging.LogRecord) -> bool:
        """
        Filter log records, redacting PII from the message.
        
        Args:
            record: Log record to filter
            
        Returns:
            bool: Always True (filter modifies but doesn't drop records)
        """
        if hasattr(record, "msg") and isinstance(record.msg, str):
            record.msg = PIIFilter.redact_pii(record.msg)
            
        # If args contain strings, redact those too
        if hasattr(record, "args") and record.args:
            args = list(record.args)
            for i, arg in enumerate(args):
                if isinstance(arg, str):
                    args[i] = PIIFilter.redact_pii(arg)
                elif isinstance(arg, (dict, list)):
                    # For complex objects, use the recursive redaction
                    args[i] = PIIFilter.redact_object(arg)
            record.args = tuple(args)
            
        return True


# Setup function to add the PII filter to all loggers
def setup_pii_filter() -> None:
    """
    Set up PII filtering for all loggers.
    
    This function adds the PIILoggingFilter to the root logger,
    affecting all logging output.
    """
    root_logger = logging.getLogger()
    pii_filter = PIILoggingFilter()
    root_logger.addFilter(pii_filter)
    logger.info("PII logging filter enabled")
    
    # Also add to common libraries that might log sensitive data
    for lib_logger_name in ["requests", "urllib3", "http", "fastapi", "uvicorn"]:
        lib_logger = logging.getLogger(lib_logger_name)
        lib_logger.addFilter(pii_filter) 