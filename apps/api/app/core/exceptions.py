"""
Custom exception classes for the MelliGold application.

This module defines various custom exceptions used throughout the application.
"""

class BaseException(Exception):
    """Base exception class for all custom exceptions."""
    pass


class DatabaseException(BaseException):
    """Exception raised for database errors."""
    pass


class ValidationException(BaseException):
    """Exception raised for validation errors."""
    pass


class AuthenticationException(BaseException):
    """Exception raised for authentication errors."""
    pass


class AuthorizationException(BaseException):
    """Exception raised for authorization errors."""
    pass


class NotFoundException(BaseException):
    """Exception raised when a resource is not found."""
    pass


class ConflictException(BaseException):
    """Exception raised for resource conflicts."""
    pass


class RateLimitException(BaseException):
    """Exception raised when rate limits are exceeded."""
    pass


class IntegrationException(BaseException):
    """Exception raised for third-party integration issues."""
    pass


class ServiceUnavailableException(BaseException):
    """Exception raised when a service is unavailable."""
    pass


class BalanceException(BaseException):
    """Exception raised for account balance issues.
    
    This includes insufficient funds, unbalanced ledger entries,
    and other financial balance-related errors.
    """
    pass


class TransactionException(BaseException):
    """Exception raised for transaction processing errors."""
    pass 