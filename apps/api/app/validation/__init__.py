"""
Validation module initialization.

This module provides utilities for validating API requests and ensuring
consistent error handling across the application.
"""

from .base import (
    APIError, 
    ValidationErrorItem, 
    ValidationErrorResponse, 
    ErrorCode,
    validate_request,
    validate_entity_exists,
    ValidationHandler,
    validation_exception_handler,
    http_exception_handler,
    generic_exception_handler,
    validate_id_format,
    register_exception_handlers
)

__all__ = [
    'APIError',
    'ValidationErrorItem',
    'ValidationErrorResponse',
    'ErrorCode',
    'validate_request',
    'validate_entity_exists',
    'ValidationHandler',
    'validation_exception_handler',
    'http_exception_handler',
    'generic_exception_handler',
    'validate_id_format',
    'register_exception_handlers'
] 