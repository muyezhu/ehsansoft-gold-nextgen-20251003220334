import hmac
import hashlib
import json
from typing import Dict, Any
import os

def get_hmac_signature(data: Dict[str, Any]) -> str:
    """
    Generate an HMAC signature for transaction security.
    
    This helps protect transaction data from tampering by signing
    the transaction details with a secret key.
    
    Args:
        data: Dictionary containing transaction data
        
    Returns:
        str: HMAC signature as hexadecimal string
    """
    # Get secret key from environment
    secret_key = os.getenv("TRANSACTION_HMAC_SECRET", "default-secret-change-in-production")
    
    # Convert data to sorted JSON string to ensure consistent ordering
    message = json.dumps(data, sort_keys=True).encode('utf-8')
    
    # Create signature using SHA-256
    signature = hmac.new(
        key=secret_key.encode('utf-8'),
        msg=message,
        digestmod=hashlib.sha256
    ).hexdigest()
    
    return signature


def verify_hmac_signature(data: Dict[str, Any], signature: str) -> bool:
    """
    Verify an HMAC signature for transaction security.
    
    Args:
        data: Dictionary containing transaction data
        signature: HMAC signature to verify
        
    Returns:
        bool: True if signature is valid, False otherwise
    """
    expected_signature = get_hmac_signature(data)
    
    # Use constant-time comparison to prevent timing attacks
    return hmac.compare_digest(expected_signature, signature) 