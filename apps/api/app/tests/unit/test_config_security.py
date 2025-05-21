"""
Unit tests for the configuration security features.
Tests that default secrets are rejected in production environments.
"""
import os
import pytest
import sys
from unittest.mock import patch, MagicMock

from app.core.config import Settings, Environment


def test_validate_production_secrets_passes_in_dev_mode():
    """Test that validation doesn't run in dev mode."""
    settings = Settings(ENVIRONMENT=Environment.dev)
    
    # This should not raise any exceptions even with default values
    settings.validate_production_secrets()
    # Test passes if no exception is raised


@patch('sys.exit')
def test_validate_production_secrets_fails_with_defaults_in_prod(mock_exit):
    """Test that validation fails with default secrets in production."""
    # Create settings instance with production environment
    settings = Settings(
        ENVIRONMENT=Environment.prod,
        # Keep default values for secrets
        SECRET_KEY="qwtqwubYA0pN1GMmKsFKHMw_WCbboJvdTAgM9Fq-UyM",
        JWT_SECRET_KEY="09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7",
    )
    
    # Call the validation function
    settings.validate_production_secrets()
    
    # Check that sys.exit was called (indicating validation failure)
    mock_exit.assert_called_once_with(1)


@patch('sys.exit')
def test_validate_production_secrets_passes_with_custom_values_in_prod(mock_exit):
    """Test that validation passes with custom secrets in production."""
    # Create settings instance with production environment and custom secrets
    settings = Settings(
        ENVIRONMENT=Environment.prod,
        SECRET_KEY="custom-secret-key-value-for-production-use-only",
        JWT_SECRET_KEY="custom-jwt-secret-key-9d25e094faa6ca2556c818166b7a9563b93f7099f",
        ENCRYPTION_KEY="custom-encryption-key-for-production",
        AUTH0_CLIENT_ID="real-auth0-client-id",
        AUTH0_CLIENT_SECRET="real-auth0-client-secret",
        REDIS_PASSWORD="secure-redis-password",
        PRIMARY_PRICE_API_KEY="real-price-api-key",
        SECONDARY_PRICE_API_KEY="real-secondary-api-key",
        TERTIARY_PRICE_API_KEY="real-tertiary-api-key",
        SUMSUB_APP_TOKEN="real-sumsub-token",
        SUMSUB_SECRET_KEY="real-sumsub-secret",
        SUMSUB_WEBHOOK_SECRET="real-webhook-secret",
    )
    
    # Call the validation function
    settings.validate_production_secrets()
    
    # Check that sys.exit was not called (indicating validation success)
    mock_exit.assert_not_called()


@patch('sys.exit')
def test_validate_production_secrets_fails_with_partial_defaults_in_prod(mock_exit):
    """Test that validation fails if even one secret has default value in production."""
    # Create settings instance with production environment and mostly custom secrets
    # but one default value
    settings = Settings(
        ENVIRONMENT=Environment.prod,
        SECRET_KEY="custom-secret-key-value-for-production-use-only",
        # Keep one default value to trigger validation failure
        JWT_SECRET_KEY="09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7",
        ENCRYPTION_KEY="custom-encryption-key-for-production",
        AUTH0_CLIENT_ID="real-auth0-client-id",
        AUTH0_CLIENT_SECRET="real-auth0-client-secret",
    )
    
    # Call the validation function
    settings.validate_production_secrets()
    
    # Check that sys.exit was called (indicating validation failure)
    mock_exit.assert_called_once_with(1) 