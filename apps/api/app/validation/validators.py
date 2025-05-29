"""
Advanced validation utilities for financial transactions and sensitive operations.

This module provides specialized validators for financial transactions,
user inputs, and other critical operations to ensure data integrity and security.
"""

from typing import Any, Dict, List, Optional, Union, Callable, Type
from pydantic import BaseModel, validator, Field, ValidationError
from decimal import Decimal
from datetime import datetime
import re
import ipaddress
import json
from fastapi import HTTPException, status

from app.validation.base import APIError, ErrorCode
from app.core.config import settings

# Validation constants
MIN_TRANSACTION_AMOUNT = Decimal("10000")  # 10,000 IRT
MAX_TRANSACTION_AMOUNT = Decimal("1000000000")  # 1 billion IRT
MIN_USERNAME_LENGTH = 3
MAX_USERNAME_LENGTH = 50
MAX_DESCRIPTION_LENGTH = 500
PHONE_REGEX = r"^09\d{9}$|^\+989\d{9}$"  # Iranian mobile format
BANK_CARD_REGEX = r"^\d{16}$"  # 16-digit bank card
BANK_ACCOUNT_REGEX = r"^[0-9]{9,26}$"  # Bank account number
SHEBA_REGEX = r"^IR[0-9]{24}$"  # Iranian SHEBA format

# Common validators for financial operations
def validate_amount(
    value: Union[int, float, Decimal, str],
    min_value: Decimal = MIN_TRANSACTION_AMOUNT,
    max_value: Decimal = MAX_TRANSACTION_AMOUNT,
    field_name: str = "amount"
) -> Decimal:
    """
    Validate a financial amount is within acceptable range.
    
    Args:
        value: Amount to validate
        min_value: Minimum allowed value
        max_value: Maximum allowed value
        field_name: Name of the field for error messages
        
    Returns:
        Decimal: Validated amount
        
    Raises:
        HTTPException: If validation fails
    """
    try:
        # Convert to Decimal for precise comparison
        if isinstance(value, str):
            value = value.strip()
        
        amount = Decimal(str(value))
        
        # Check minimum value
        if amount < min_value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.INVALID_INPUT,
                    message=f"{field_name.capitalize()} must be at least {min_value}"
                ).dict()
            )
        
        # Check maximum value
        if amount > max_value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.INVALID_INPUT,
                    message=f"{field_name.capitalize()} cannot exceed {max_value}"
                ).dict()
            )
        
        return amount
    except (ValueError, TypeError, decimal.InvalidOperation):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message=f"Invalid {field_name} format"
            ).dict()
        )

def validate_bank_card(card_number: str) -> str:
    """
    Validate a bank card number format and check digit.
    
    Args:
        card_number: Card number to validate
        
    Returns:
        str: Validated card number
        
    Raises:
        HTTPException: If validation fails
    """
    # Remove any spaces or hyphens
    card_number = re.sub(r'[\s-]', '', card_number)
    
    # Check format
    if not re.match(BANK_CARD_REGEX, card_number):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message="Invalid bank card format. Must be 16 digits."
            ).dict()
        )
    
    # Implement Luhn algorithm (mod 10) for card check digit validation
    digits = [int(d) for d in card_number]
    checksum = 0
    
    for i, digit in enumerate(reversed(digits)):
        if i % 2 == 1:
            digit *= 2
            if digit > 9:
                digit -= 9
        checksum += digit
    
    if checksum % 10 != 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message="Invalid bank card number (failed checksum)"
            ).dict()
        )
    
    return card_number

def validate_phone_number(phone: str) -> str:
    """
    Validate an Iranian phone number format.
    
    Args:
        phone: Phone number to validate
        
    Returns:
        str: Validated phone number
        
    Raises:
        HTTPException: If validation fails
    """
    # Remove any spaces, hyphens or parentheses
    phone = re.sub(r'[\s\-()]', '', phone)
    
    # Check format
    if not re.match(PHONE_REGEX, phone):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message="Invalid phone number format. Must be 11 digits starting with 09 or +989."
            ).dict()
        )
    
    return phone

def validate_sheba(sheba: str) -> str:
    """
    Validate an Iranian SHEBA (IBAN) format and check digits.
    
    Args:
        sheba: SHEBA to validate
        
    Returns:
        str: Validated SHEBA
        
    Raises:
        HTTPException: If validation fails
    """
    # Remove any spaces
    sheba = re.sub(r'\s', '', sheba.upper())
    
    # Check format
    if not re.match(SHEBA_REGEX, sheba):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message="Invalid SHEBA format. Must be 26 characters starting with 'IR'."
            ).dict()
        )
    
    # IBAN validation algorithm (moving country code and check digits to end)
    sheba_rearranged = sheba[4:] + sheba[:4]
    
    # Convert letters to numbers (A=10, B=11, ...)
    numeric_sheba = ""
    for char in sheba_rearranged:
        if char.isalpha():
            numeric_sheba += str(ord(char) - ord('A') + 10)
        else:
            numeric_sheba += char
    
    # Check if mod 97 equals 1
    if int(numeric_sheba) % 97 != 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message="Invalid SHEBA (failed checksum)"
            ).dict()
        )
    
    return sheba

def validate_bank_account(account_number: str) -> str:
    """
    Validate a bank account number format.
    
    Args:
        account_number: Account number to validate
        
    Returns:
        str: Validated account number
        
    Raises:
        HTTPException: If validation fails
    """
    # Remove any spaces or hyphens
    account_number = re.sub(r'[\s-]', '', account_number)
    
    # Check format
    if not re.match(BANK_ACCOUNT_REGEX, account_number):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message="Invalid bank account format. Must be 9-26 digits."
            ).dict()
        )
    
    return account_number

def validate_withdrawal_destination(
    currency: str,
    destination: str,
    destination_type: str = "bank_account"
) -> str:
    """
    Validate a withdrawal destination based on currency and type.
    
    Args:
        currency: Currency code
        destination: Destination address or account
        destination_type: Type of destination (bank_account, card, crypto_address)
        
    Returns:
        str: Validated destination
        
    Raises:
        HTTPException: If validation fails
    """
    if currency == "IRT":
        if destination_type == "bank_account":
            return validate_bank_account(destination)
        elif destination_type == "card":
            return validate_bank_card(destination)
        elif destination_type == "sheba":
            return validate_sheba(destination)
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.INVALID_INPUT,
                    message=f"Invalid destination type '{destination_type}' for IRT"
                ).dict()
            )
    elif currency in ["BTC", "ETH", "USDT"]:
        # Basic crypto address validation - would need more specific validation per currency
        if not destination or len(destination) < 26:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.INVALID_INPUT,
                    message=f"Invalid {currency} address format"
                ).dict()
            )
        return destination
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message=f"Unsupported currency: {currency}"
            ).dict()
        )

def sanitize_input(input_text: str, max_length: int = 255, allow_html: bool = False) -> str:
    """
    Sanitize user input to prevent injection attacks.
    
    Args:
        input_text: Text to sanitize
        max_length: Maximum allowed length
        allow_html: Whether to allow HTML tags
        
    Returns:
        str: Sanitized text
    """
    if not input_text:
        return ""
    
    # Truncate to max length
    sanitized = input_text[:max_length]
    
    if not allow_html:
        # Remove HTML tags
        sanitized = re.sub(r'<[^>]*>', '', sanitized)
    
    # Remove any control characters
    sanitized = re.sub(r'[\x00-\x1F\x7F]', '', sanitized)
    
    return sanitized

def validate_json_body(body: Any, model: Type[BaseModel]) -> BaseModel:
    """
    Validate a JSON request body against a Pydantic model.
    
    Args:
        body: Request body to validate
        model: Pydantic model class
        
    Returns:
        BaseModel: Validated model instance
        
    Raises:
        HTTPException: If validation fails
    """
    try:
        return model.parse_obj(body)
    except ValidationError as e:
        errors = []
        for error in e.errors():
            field = ".".join(str(loc) for loc in error["loc"])
            errors.append({
                "field": field,
                "message": error["msg"]
            })
        
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "code": ErrorCode.VALIDATION_ERROR,
                "message": "Validation error",
                "errors": errors
            }
        )

# IP address validation (for security logs, whitelists, etc.)
def validate_ip_address(ip_str: str) -> str:
    """
    Validate an IP address format.
    
    Args:
        ip_str: IP address to validate
        
    Returns:
        str: Validated IP address
        
    Raises:
        HTTPException: If validation fails
    """
    try:
        # Try to parse as IP address
        ipaddress.ip_address(ip_str)
        return ip_str
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message="Invalid IP address format"
            ).dict()
        )

def validate_ip_range(ip_range: str) -> str:
    """
    Validate an IP range (CIDR notation).
    
    Args:
        ip_range: IP range to validate
        
    Returns:
        str: Validated IP range
        
    Raises:
        HTTPException: If validation fails
    """
    try:
        # Try to parse as IP network
        ipaddress.ip_network(ip_range, strict=False)
        return ip_range
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message="Invalid IP range format. Use CIDR notation (e.g., 192.168.1.0/24)"
            ).dict()
        ) 