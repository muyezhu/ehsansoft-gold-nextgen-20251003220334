"""
Utilities for field-level encryption of sensitive data.
Uses AES-256-GCM for strong encryption.
"""
import os
import base64
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.backends import default_backend
from app.core.config import settings

# Get encryption key from environment variable, or generate a secure one during first app run
ENCRYPTION_KEY = os.environ.get("ENCRYPTION_KEY", "").encode()
if not ENCRYPTION_KEY:
    raise ValueError("ENCRYPTION_KEY environment variable not set")

# Fixed salt (can be stored in settings)
SALT = os.environ.get("ENCRYPTION_SALT", "").encode()
if not SALT:
    raise ValueError("ENCRYPTION_SALT environment variable not set")

def derive_key(key: bytes, salt: bytes) -> bytes:
    """Derive a key using PBKDF2."""
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,  # 256 bits for AES-256
        salt=salt,
        iterations=100000,
        backend=default_backend()
    )
    return kdf.derive(key)

def encrypt(plaintext: str) -> str:
    """
    Encrypt a string value using AES-256-GCM.
    
    Args:
        plaintext: The string to encrypt
        
    Returns:
        str: Base64-encoded encrypted data (nonce + ciphertext + tag)
    """
    if not plaintext:
        return plaintext
        
    # Convert string to bytes
    data = plaintext.encode()
    
    # Derive the key
    key = derive_key(ENCRYPTION_KEY, SALT)
    
    # Generate a random 96-bit nonce
    nonce = os.urandom(12)
    
    # Create an AESGCM instance
    aesgcm = AESGCM(key)
    
    # Encrypt the data
    ciphertext = aesgcm.encrypt(nonce, data, None)
    
    # Combine nonce and ciphertext for storage
    encrypted = nonce + ciphertext
    
    # Convert to base64 for storage
    return base64.b64encode(encrypted).decode('utf-8')

def decrypt(encrypted_text: str) -> str:
    """
    Decrypt an encrypted string value.
    
    Args:
        encrypted_text: Base64-encoded encrypted data
        
    Returns:
        str: Decrypted plaintext
    """
    if not encrypted_text:
        return encrypted_text
        
    try:
        # Decode base64
        encrypted = base64.b64decode(encrypted_text)
        
        # Derive the key
        key = derive_key(ENCRYPTION_KEY, SALT)
        
        # Extract nonce (first 12 bytes)
        nonce = encrypted[:12]
        
        # Extract ciphertext (everything after nonce)
        ciphertext = encrypted[12:]
        
        # Create an AESGCM instance
        aesgcm = AESGCM(key)
        
        # Decrypt the ciphertext
        plaintext = aesgcm.decrypt(nonce, ciphertext, None)
        
        return plaintext.decode('utf-8')
    except Exception as e:
        # Log the error
        print(f"Error decrypting: {e}")
        return "**DECRYPTION_ERROR**"

class EncryptedField:
    """
    A descriptor for encrypted fields in Tortoise ORM models.
    
    Usage:
        class User(Model):
            id = fields.UUIDField(pk=True)
            name = fields.CharField(max_length=255)
            ssn = fields.CharField(max_length=255)
            _ssn = EncryptedField('ssn')  # Encrypts/decrypts the ssn field
    """
    
    def __init__(self, field_name):
        self.field_name = field_name
        
    def __get__(self, instance, owner):
        if instance is None:
            return self
        value = getattr(instance, self.field_name)
        if value:
            return decrypt(value)
        return value
        
    def __set__(self, instance, value):
        if value:
            encrypted_value = encrypt(value)
            setattr(instance, self.field_name, encrypted_value)
        else:
            setattr(instance, self.field_name, value) 