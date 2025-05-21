"""
Unit tests for the PII logging filter.
"""
import logging
import io
import pytest
from app.core.logging import PIIFilter


class TestPIIFilter:
    """Test cases for the PII filter."""
    
    def setup_method(self):
        """Set up test environment before each test."""
        # Create a logger
        self.logger = logging.getLogger('test_pii_filter')
        self.logger.setLevel(logging.INFO)
        
        # Create a string IO object to capture log output
        self.log_capture = io.StringIO()
        
        # Create a handler that writes to the string IO
        self.handler = logging.StreamHandler(self.log_capture)
        self.handler.setFormatter(logging.Formatter('%(message)s'))
        
        # Add the handler to the logger
        self.logger.addHandler(self.handler)
        
        # Add the PII filter
        self.pii_filter = PIIFilter()
        self.logger.addFilter(self.pii_filter)
    
    def teardown_method(self):
        """Clean up after each test."""
        self.logger.removeHandler(self.handler)
        self.logger.removeFilter(self.pii_filter)
    
    def test_email_redaction(self):
        """Test that email addresses are redacted."""
        # Test with a simple email
        self.logger.info("User: john.doe@example.com logged in")
        log_output = self.log_capture.getvalue().strip()
        assert "john.doe@example.com" not in log_output
        assert "[REDACTED-EMAIL]" in log_output
        
        # Reset the capture
        self.log_capture.truncate(0)
        self.log_capture.seek(0)
        
        # Test with email in different context
        self.logger.info("Failed login attempt for user alice.smith@company.co.uk with error: Invalid password")
        log_output = self.log_capture.getvalue().strip()
        assert "alice.smith@company.co.uk" not in log_output
        assert "[REDACTED-EMAIL]" in log_output
    
    def test_phone_redaction(self):
        """Test that phone numbers are redacted."""
        self.logger.info("Phone: +1 (555) 123-4567")
        log_output = self.log_capture.getvalue().strip()
        assert "+1 (555) 123-4567" not in log_output
        assert "[REDACTED-PHONE]" in log_output
        
        # Reset the capture
        self.log_capture.truncate(0)
        self.log_capture.seek(0)
        
        # Test with different format
        self.logger.info("SMS sent to 5551234567")
        log_output = self.log_capture.getvalue().strip()
        assert "5551234567" not in log_output
        assert "[REDACTED-PHONE]" in log_output
    
    def test_jwt_redaction(self):
        """Test that JWT tokens are redacted."""
        token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
        self.logger.info(f"Authorization: Bearer {token}")
        log_output = self.log_capture.getvalue().strip()
        assert token not in log_output
        assert "[REDACTED-JWT]" in log_output
    
    def test_credit_card_redaction(self):
        """Test that credit card numbers are redacted."""
        self.logger.info("Card: 4111 1111 1111 1111")
        log_output = self.log_capture.getvalue().strip()
        assert "4111 1111 1111 1111" not in log_output
        assert "[REDACTED-CC]" in log_output
        
        # Reset the capture
        self.log_capture.truncate(0)
        self.log_capture.seek(0)
        
        # Test with different format
        self.logger.info("Payment with card 4111-1111-1111-1111 failed")
        log_output = self.log_capture.getvalue().strip()
        assert "4111-1111-1111-1111" not in log_output
        assert "[REDACTED-CC]" in log_output
    
    def test_password_redaction(self):
        """Test that passwords are redacted."""
        self.logger.info("password='secretpassword123'")
        log_output = self.log_capture.getvalue().strip()
        assert "secretpassword123" not in log_output
        assert "[REDACTED-PASSWORD]" in log_output
        
        # Reset the capture
        self.log_capture.truncate(0)
        self.log_capture.seek(0)
        
        # Test with different format
        self.logger.info('{"username": "admin", "pwd": "admin123!"}')
        log_output = self.log_capture.getvalue().strip()
        assert "admin123!" not in log_output
        assert "[REDACTED-PASSWORD]" in log_output
    
    def test_multiple_pii_redaction(self):
        """Test that multiple PII elements in the same message are redacted."""
        self.logger.info("User john.doe@example.com with phone +1-555-123-4567 paid with card 4111 1111 1111 1111")
        log_output = self.log_capture.getvalue().strip()
        assert "john.doe@example.com" not in log_output
        assert "+1-555-123-4567" not in log_output
        assert "4111 1111 1111 1111" not in log_output
        assert "[REDACTED-EMAIL]" in log_output
        assert "[REDACTED-PHONE]" in log_output
        assert "[REDACTED-CC]" in log_output
    
    def test_whitelisted_terms_not_redacted(self):
        """Test that whitelisted terms are not redacted."""
        # Add the whitelist examples from the filter
        self.logger.info("Example user@example.com is not redacted")
        log_output = self.log_capture.getvalue().strip()
        assert "user@example.com" in log_output
        assert "[REDACTED-EMAIL]" not in log_output
        
        # Reset the capture
        self.log_capture.truncate(0)
        self.log_capture.seek(0)
        
        # Test with localhost IP
        self.logger.info("Server running at 127.0.0.1 is not redacted")
        log_output = self.log_capture.getvalue().strip()
        assert "127.0.0.1" in log_output
        assert "[REDACTED-IP]" not in log_output


if __name__ == "__main__":
    pytest.main(["-xvs", __file__]) 