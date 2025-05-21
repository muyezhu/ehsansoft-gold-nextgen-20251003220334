"""
Tests for the PII filtering middleware.

This module contains tests to ensure that the PII filtering middleware
correctly redacts sensitive information from logs.
"""
import unittest
import json
import logging
from unittest.mock import MagicMock, patch

from fastapi import FastAPI, Request, Response
from fastapi.testclient import TestClient

from app.middleware.pii_filter import (
    PIIFilter, PIIFilterMiddleware, PIILoggingFilter, setup_pii_filter
)


class TestPIIFiltering(unittest.TestCase):
    """Tests for the PII filtering utilities."""
    
    def test_email_redaction(self):
        """Test that emails are correctly redacted."""
        text = "Please contact user@example.com for more information."
        redacted = PIIFilter.redact_pii(text)
        
        self.assertNotIn("user@example.com", redacted)
        self.assertIn(PIIFilter.EMAIL_REPLACEMENT, redacted)
    
    def test_phone_redaction(self):
        """Test that phone numbers are correctly redacted."""
        text = "Call me at +1 (123) 456-7890 or 987-654-3210"
        redacted = PIIFilter.redact_pii(text)
        
        self.assertNotIn("123", redacted)
        self.assertNotIn("456-7890", redacted)
        self.assertNotIn("987-654-3210", redacted)
        self.assertIn(PIIFilter.PHONE_REPLACEMENT, redacted)
    
    def test_jwt_redaction(self):
        """Test that JWT tokens are correctly redacted."""
        jwt_token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
        text = f"Bearer {jwt_token}"
        redacted = PIIFilter.redact_pii(text)
        
        self.assertNotIn(jwt_token, redacted)
        self.assertIn(PIIFilter.TOKEN_REPLACEMENT, redacted)
    
    def test_credit_card_redaction(self):
        """Test that credit card numbers are correctly redacted."""
        text = "Payment with card 4111-1111-1111-1111 was successful."
        redacted = PIIFilter.redact_pii(text)
        
        self.assertNotIn("4111-1111-1111-1111", redacted)
        self.assertIn(PIIFilter.CREDIT_CARD_REPLACEMENT, redacted)
    
    def test_nested_object_redaction(self):
        """Test that nested objects are correctly redacted."""
        data = {
            "user": {
                "name": "John Doe",
                "email": "john.doe@example.com",
                "phone": "123-456-7890",
                "address": {
                    "street": "123 Main St",
                    "city": "New York"
                }
            },
            "payment": {
                "card_number": "4111-1111-1111-1111",
                "exp_date": "12/24"
            },
            "logs": [
                "User john.doe@example.com logged in",
                "Payment with card 4111-1111-1111-1111 processed"
            ]
        }
        
        redacted = PIIFilter.redact_object(data)
        
        # Check that sensitive fields are redacted
        self.assertNotEqual(redacted["user"]["email"], "john.doe@example.com")
        self.assertNotEqual(redacted["user"]["phone"], "123-456-7890")
        
        # Check that entire sensitive fields are redacted
        self.assertEqual(redacted["payment"]["card_number"], PIIFilter.GENERIC_REPLACEMENT)
        
        # Check that list items are redacted
        self.assertNotIn("john.doe@example.com", redacted["logs"][0])
        self.assertNotIn("4111-1111-1111-1111", redacted["logs"][1])
    
    def test_headers_redaction(self):
        """Test that sensitive headers are correctly redacted."""
        headers = {
            "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
            "Content-Type": "application/json",
            "Cookie": "session=abc123; user=john",
            "X-API-Key": "secret-api-key-123"
        }
        
        redacted = PIIFilter.redact_headers(headers)
        
        # Sensitive headers should be redacted
        self.assertEqual(redacted["Authorization"], PIIFilter.TOKEN_REPLACEMENT)
        self.assertEqual(redacted["Cookie"], PIIFilter.TOKEN_REPLACEMENT)
        self.assertEqual(redacted["X-API-Key"], PIIFilter.TOKEN_REPLACEMENT)
        
        # Non-sensitive headers should remain unchanged
        self.assertEqual(redacted["Content-Type"], "application/json")


class TestPIILoggingFilter(unittest.TestCase):
    """Tests for the PII logging filter."""
    
    def setUp(self):
        """Set up the test case."""
        self.logger = logging.getLogger("test_logger")
        self.logger.setLevel(logging.INFO)
        
        # Create a mock handler
        self.mock_handler = MagicMock()
        self.logger.addHandler(self.mock_handler)
        
        # Add the PII filter
        self.pii_filter = PIILoggingFilter()
        self.logger.addFilter(self.pii_filter)
    
    def test_logging_filter(self):
        """Test that log messages are filtered for PII."""
        # Log a message with PII
        self.logger.info("User email: user@example.com, Phone: 123-456-7890")
        
        # Check that the message was redacted
        args, kwargs = self.mock_handler.handle.call_args
        record = args[0]
        
        self.assertNotIn("user@example.com", record.msg)
        self.assertNotIn("123-456-7890", record.msg)
        self.assertIn(PIIFilter.EMAIL_REPLACEMENT, record.msg)
        self.assertIn(PIIFilter.PHONE_REPLACEMENT, record.msg)
    
    def test_logging_with_args(self):
        """Test that log args are filtered for PII."""
        # Log with arguments containing PII
        self.logger.info(
            "User %s with card %s",
            "user@example.com",
            "4111-1111-1111-1111"
        )
        
        # Check that the arguments were redacted
        args, kwargs = self.mock_handler.handle.call_args
        record = args[0]
        
        self.assertEqual(record.args[0], PIIFilter.EMAIL_REPLACEMENT)
        self.assertEqual(record.args[1], PIIFilter.CREDIT_CARD_REPLACEMENT)
    
    def test_logging_complex_objects(self):
        """Test that complex objects in logs are filtered for PII."""
        # Log with a complex object
        user_data = {
            "email": "user@example.com",
            "phone": "123-456-7890",
            "password": "secret123"
        }
        self.logger.info("User data: %s", user_data)
        
        # Check that the object was redacted
        args, kwargs = self.mock_handler.handle.call_args
        record = args[0]
        
        # Convert to dict for inspection
        logged_data = record.args[0]
        
        self.assertNotEqual(logged_data["email"], "user@example.com")
        self.assertNotEqual(logged_data["phone"], "123-456-7890")
        self.assertEqual(logged_data["password"], PIIFilter.GENERIC_REPLACEMENT)


class TestPIIFilterMiddleware(unittest.TestCase):
    """Tests for the PII filter middleware."""
    
    def setUp(self):
        """Set up the test case."""
        self.app = FastAPI()
        
        @self.app.get("/test")
        async def test_endpoint():
            return {"message": "Test endpoint"}
        
        @self.app.post("/user")
        async def user_endpoint(request: Request):
            body = await request.json()
            return {"received": body}
        
        # Add the PII filter middleware
        self.app.add_middleware(PIIFilterMiddleware)
        
        # Create a test client
        self.client = TestClient(self.app)
    
    @patch("app.middleware.pii_filter.logger")
    def test_middleware_request_redaction(self, mock_logger):
        """Test that request data is redacted by the middleware."""
        # Make a request with sensitive data
        self.client.post(
            "/user",
            json={
                "name": "John Doe",
                "email": "john.doe@example.com",
                "card": "4111-1111-1111-1111"
            },
            headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."}
        )
        
        # Check that the logger was called with redacted data
        info_calls = [
            args[0] for args, _ in mock_logger.info.call_args_list
        ]
        
        # Find the request log
        request_log = next(
            (log for log in info_calls if "Request:" in log),
            None
        )
        
        self.assertIsNotNone(request_log)
        
        # Check that PII is redacted
        self.assertNotIn("john.doe@example.com", request_log)
        self.assertNotIn("4111-1111-1111-1111", request_log)
        self.assertNotIn("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9", request_log)
        
        # Check that the redacted tokens are present
        self.assertIn(PIIFilter.EMAIL_REPLACEMENT, request_log) or self.assertIn(PIIFilter.GENERIC_REPLACEMENT, request_log)
        self.assertIn(PIIFilter.GENERIC_REPLACEMENT, request_log)  # For the card
        self.assertIn(PIIFilter.TOKEN_REPLACEMENT, request_log)    # For the token
    
    @patch("app.middleware.pii_filter.logger")
    def test_middleware_response_redaction(self, mock_logger):
        """Test that response data is redacted by the middleware."""
        # Make a request that will return sensitive data
        self.client.post(
            "/user",
            json={"email": "return.this@example.com"}
        )
        
        # Check that the logger was called with redacted data
        info_calls = [
            args[0] for args, _ in mock_logger.info.call_args_list
        ]
        
        # Find the response log
        response_log = next(
            (log for log in info_calls if "Response:" in log),
            None
        )
        
        self.assertIsNotNone(response_log)
        
        # Check that PII is redacted
        self.assertNotIn("return.this@example.com", response_log)


if __name__ == "__main__":
    unittest.main() 