import os
import pytest
import sys
from unittest.mock import patch

from app.core.config import Settings, Environment


def test_validate_production_secrets_in_dev_mode():
    """Test that validation is skipped in dev mode."""
    test_settings = Settings(ENVIRONMENT=Environment.dev)
    # This should not raise an exception
    test_settings.validate_production_secrets()


def test_validate_production_secrets_with_default_values():
    """Test that validation fails in production mode with default secrets."""
    # Create settings with production environment
    test_settings = Settings(ENVIRONMENT=Environment.prod)
    
    # Mock sys.exit to prevent test from actually exiting
    with patch('sys.exit') as mock_exit, patch('sys.stderr'):
        test_settings.validate_production_secrets()
        # Assert that sys.exit was called with code 1
        mock_exit.assert_called_once_with(1)


def test_validate_production_secrets_with_custom_values():
    """Test that validation passes in production mode with custom secrets."""
    # Create settings with production environment and custom secrets
    test_settings = Settings(
        ENVIRONMENT=Environment.prod,
        SECRET_KEY="custom-secure-key-for-production",
        JWT_SECRET_KEY="custom-secure-jwt-key-for-production",
        ENCRYPTION_KEY="custom-secure-encryption-key-for-production",
        AUTH0_CLIENT_ID="real-client-id",
        AUTH0_CLIENT_SECRET="real-client-secret",
        REDIS_PASSWORD="secure-redis-password",
        PRIMARY_PRICE_API_KEY="real-price-api-key-1",
        SECONDARY_PRICE_API_KEY="real-price-api-key-2",
        TERTIARY_PRICE_API_KEY="real-price-api-key-3",
        SUMSUB_APP_TOKEN="real-sumsub-token",
        SUMSUB_SECRET_KEY="real-sumsub-secret",
        SUMSUB_WEBHOOK_SECRET="real-sumsub-webhook-secret",
    )
    
    # This should not raise an exception or call sys.exit
    with patch('sys.exit') as mock_exit:
        test_settings.validate_production_secrets()
        # Assert that sys.exit was not called
        mock_exit.assert_not_called()


def test_validate_production_secrets_with_some_default_values():
    """Test that validation fails in production mode if any secret has default value."""
    # Create settings with production environment and some custom secrets
    test_settings = Settings(
        ENVIRONMENT=Environment.prod,
        SECRET_KEY="custom-secure-key-for-production",  # Changed
        JWT_SECRET_KEY="09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7",  # Default
        ENCRYPTION_KEY="custom-secure-encryption-key-for-production",  # Changed
    )
    
    # Mock sys.exit to prevent test from actually exiting
    with patch('sys.exit') as mock_exit, patch('sys.stderr'):
        test_settings.validate_production_secrets()
        # Assert that sys.exit was called with code 1
        mock_exit.assert_called_once_with(1)


if __name__ == "__main__":
    pytest.main(["-xvs", __file__]) 