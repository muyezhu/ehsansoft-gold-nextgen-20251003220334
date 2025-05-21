"""
Money utility functions.

This module provides functions for precise handling of monetary values,
ensuring consistent rounding and avoiding floating-point precision issues.
"""
from decimal import Decimal, ROUND_HALF_UP, getcontext
from typing import Dict, Union, Optional

# Set precision for Decimal operations
getcontext().prec = 28

# Define currency precision (decimal places)
CURRENCY_PRECISION = {
    # Fiat currencies (2 decimal places)
    "IRT": 2,    # Iranian Rial Toman
    "USD": 2,    # US Dollar
    "EUR": 2,    # Euro
    "GBP": 2,    # British Pound
    "AED": 2,    # UAE Dirham
    "TRY": 2,    # Turkish Lira
    
    # Precious metals (4-5 decimal places)
    "XAU": 5,    # Gold Troy Ounce
    "XAG": 4,    # Silver Troy Ounce
    "XPT": 4,    # Platinum Troy Ounce
    "XPD": 4,    # Palladium Troy Ounce
    
    # Cryptocurrencies (8 decimal places)
    "BTC": 8,    # Bitcoin
    "ETH": 8,    # Ethereum
    "USDT": 6,   # Tether
}

# Default precision for currencies not explicitly defined
DEFAULT_PRECISION = 2


def quantize_amount(amount: Union[Decimal, float, str], currency: str) -> Decimal:
    """
    Standardize decimal precision for a given currency.
    
    Args:
        amount: Amount to quantize
        currency: Currency code
        
    Returns:
        Decimal: Quantized amount with appropriate precision
    """
    # Convert amount to Decimal if it's not already
    if not isinstance(amount, Decimal):
        amount = Decimal(str(amount))
    
    # Get precision for currency
    precision = CURRENCY_PRECISION.get(currency, DEFAULT_PRECISION)
    
    # Create quantization format (e.g., "0.01" for 2 decimal places)
    quantize_format = Decimal('0.' + '0' * precision)
    
    # Quantize using ROUND_HALF_UP (standard financial rounding)
    return amount.quantize(quantize_format, rounding=ROUND_HALF_UP)


def format_money(amount: Union[Decimal, float, str], currency: str, 
                 include_symbol: bool = False, 
                 include_code: bool = False) -> str:
    """
    Format monetary value for display with appropriate precision.
    
    Args:
        amount: Amount to format
        currency: Currency code
        include_symbol: Whether to include currency symbol
        include_code: Whether to include currency code
        
    Returns:
        str: Formatted monetary value
    """
    # Quantize the amount
    quantized = quantize_amount(amount, currency)
    
    # Format with thousands separator
    formatted = '{:,}'.format(quantized)
    
    # Get currency symbol
    symbol = get_currency_symbol(currency) if include_symbol else ""
    
    # Assemble formatted string
    if include_symbol and include_code:
        return f"{symbol}{formatted} {currency}"
    elif include_symbol:
        return f"{symbol}{formatted}"
    elif include_code:
        return f"{formatted} {currency}"
    else:
        return formatted


def get_currency_symbol(currency: str) -> str:
    """
    Get the symbol for a currency code.
    
    Args:
        currency: Currency code
        
    Returns:
        str: Currency symbol
    """
    symbols = {
        "IRT": "﷼",
        "USD": "$",
        "EUR": "€",
        "GBP": "£",
        "AED": "د.إ",
        "TRY": "₺",
        "XAU": "XAU ",  # Gold doesn't have a standard symbol, use code
        "BTC": "₿",
        "ETH": "Ξ",
    }
    
    return symbols.get(currency, "")


def compare_money(a: Union[Decimal, float, str], 
                  b: Union[Decimal, float, str], 
                  currency: str) -> int:
    """
    Compare two monetary values with standardized precision.
    
    Args:
        a: First amount
        b: Second amount
        currency: Currency code
        
    Returns:
        int: -1 if a<b, 0 if a==b, 1 if a>b
    """
    a_quantized = quantize_amount(a, currency)
    b_quantized = quantize_amount(b, currency)
    
    if a_quantized < b_quantized:
        return -1
    elif a_quantized > b_quantized:
        return 1
    else:
        return 0


def money_add(a: Union[Decimal, float, str], 
              b: Union[Decimal, float, str], 
              currency: str) -> Decimal:
    """
    Add two monetary values with appropriate precision.
    
    Args:
        a: First amount
        b: Second amount
        currency: Currency code
        
    Returns:
        Decimal: Sum with appropriate precision
    """
    # Convert to Decimal if needed
    a_dec = Decimal(str(a)) if not isinstance(a, Decimal) else a
    b_dec = Decimal(str(b)) if not isinstance(b, Decimal) else b
    
    # Add and quantize
    return quantize_amount(a_dec + b_dec, currency)


def money_subtract(a: Union[Decimal, float, str], 
                   b: Union[Decimal, float, str], 
                   currency: str) -> Decimal:
    """
    Subtract two monetary values with appropriate precision.
    
    Args:
        a: First amount
        b: Second amount (to subtract from a)
        currency: Currency code
        
    Returns:
        Decimal: Difference with appropriate precision
    """
    # Convert to Decimal if needed
    a_dec = Decimal(str(a)) if not isinstance(a, Decimal) else a
    b_dec = Decimal(str(b)) if not isinstance(b, Decimal) else b
    
    # Subtract and quantize
    return quantize_amount(a_dec - b_dec, currency)


def money_multiply(amount: Union[Decimal, float, str], 
                   factor: Union[Decimal, float, str], 
                   currency: str) -> Decimal:
    """
    Multiply a monetary value by a factor with appropriate precision.
    
    Args:
        amount: Monetary amount
        factor: Multiplication factor
        currency: Currency code
        
    Returns:
        Decimal: Product with appropriate precision
    """
    # Convert to Decimal if needed
    amount_dec = Decimal(str(amount)) if not isinstance(amount, Decimal) else amount
    factor_dec = Decimal(str(factor)) if not isinstance(factor, Decimal) else factor
    
    # Multiply and quantize
    return quantize_amount(amount_dec * factor_dec, currency)


def money_divide(amount: Union[Decimal, float, str], 
                 divisor: Union[Decimal, float, str], 
                 currency: str) -> Decimal:
    """
    Divide a monetary value by a divisor with appropriate precision.
    
    Args:
        amount: Monetary amount
        divisor: Divisor
        currency: Currency code
        
    Returns:
        Decimal: Quotient with appropriate precision
    """
    # Convert to Decimal if needed
    amount_dec = Decimal(str(amount)) if not isinstance(amount, Decimal) else amount
    divisor_dec = Decimal(str(divisor)) if not isinstance(divisor, Decimal) else divisor
    
    if divisor_dec == Decimal('0'):
        raise ZeroDivisionError("Cannot divide monetary amount by zero")
    
    # Divide and quantize
    return quantize_amount(amount_dec / divisor_dec, currency)


def is_valid_amount(amount: Union[Decimal, float, str], currency: str, 
                    min_value: Optional[Decimal] = None) -> bool:
    """
    Validate if an amount is valid for a given currency.
    
    Args:
        amount: Amount to validate
        currency: Currency code
        min_value: Minimum valid value (defaults to smallest unit of currency)
        
    Returns:
        bool: True if amount is valid, False otherwise
    """
    try:
        # Convert to Decimal if needed
        amount_dec = Decimal(str(amount)) if not isinstance(amount, Decimal) else amount
        
        # Check if not negative
        if amount_dec < Decimal('0'):
            return False
        
        # Get currency precision
        precision = CURRENCY_PRECISION.get(currency, DEFAULT_PRECISION)
        
        # Set minimum value if not provided
        if min_value is None:
            min_value = Decimal('0.1') ** precision
        
        # Check minimum value
        if amount_dec < min_value:
            return False
        
        # Check if amount respects precision
        original_quantized = amount_dec.quantize(
            Decimal('0.' + '0' * precision),
            rounding=ROUND_HALF_UP
        )
        return original_quantized == amount_dec
        
    except (ValueError, TypeError, decimal.InvalidOperation):
        return False 