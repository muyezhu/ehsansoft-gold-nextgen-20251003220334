"""
Encryption service for handling sensitive data encryption/decryption.
Uses pgcrypto for column-level encryption in the database.
"""
import os
import logging
from typing import Dict, Any, Optional, Union, TypeVar, Generic
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import Depends, HTTPException

from app.database import get_session
from app.core.config import settings

# Configure logger
logger = logging.getLogger(__name__)

# Get encryption key from environment variable
ENCRYPTION_KEY = os.environ.get("ENCRYPTION_KEY", settings.ENCRYPTION_KEY)
if not ENCRYPTION_KEY:
    raise ValueError("ENCRYPTION_KEY is not set in environment variables")

# Type variable for generic model transformations
T = TypeVar('T')


class EncryptionService:
    """Service for handling data encryption and decryption with pgcrypto"""
    
    def __init__(self, session: AsyncSession = Depends(get_session)):
        self.session = session
        self.encryption_key = ENCRYPTION_KEY
    
    async def encrypt_value(self, value: str) -> str:
        """
        Encrypt a string value using pgcrypto.
        
        Args:
            value: The plaintext value to encrypt
            
        Returns:
            Encrypted value as a string
        """
        if not value:
            return None
            
        try:
            query = text("SELECT encrypt_value(:value, :key) AS encrypted")
            result = await self.session.execute(query, {"value": value, "key": self.encryption_key})
            encrypted = result.scalar_one()
            return encrypted
        except Exception as e:
            logger.error(f"Error encrypting value: {str(e)}")
            raise HTTPException(status_code=500, detail="Encryption error")
    
    async def decrypt_value(self, encrypted_value: str) -> Optional[str]:
        """
        Decrypt an encrypted string value using pgcrypto.
        
        Args:
            encrypted_value: The encrypted value to decrypt
            
        Returns:
            Decrypted plaintext or None if decryption fails
        """
        if not encrypted_value:
            return None
            
        try:
            query = text("SELECT decrypt_value(:encrypted, :key) AS decrypted")
            result = await self.session.execute(
                query, {"encrypted": encrypted_value, "key": self.encryption_key}
            )
            decrypted = result.scalar_one()
            return decrypted
        except Exception as e:
            logger.error(f"Error decrypting value: {str(e)}")
            return None
    
    async def encrypt_model(self, model: BaseModel, field_mapping: Dict[str, str]) -> Dict[str, Any]:
        """
        Encrypt fields in a model based on a field mapping.
        
        Args:
            model: Pydantic model with plaintext values
            field_mapping: Dictionary mapping plaintext fields to encrypted field names
            
        Returns:
            Dictionary with encrypted values
        """
        encrypted_data = {}
        
        for plaintext_field, encrypted_field in field_mapping.items():
            value = getattr(model, plaintext_field, None)
            if value:
                encrypted_data[encrypted_field] = await self.encrypt_value(value)
        
        return encrypted_data
    
    async def decrypt_model(self, data: Dict[str, Any], field_mapping: Dict[str, str]) -> Dict[str, Any]:
        """
        Decrypt fields in a dictionary based on a field mapping.
        
        Args:
            data: Dictionary with encrypted values
            field_mapping: Dictionary mapping plaintext fields to encrypted field names
            
        Returns:
            Dictionary with decrypted values
        """
        decrypted_data = {}
        
        for plaintext_field, encrypted_field in field_mapping.items():
            encrypted_value = data.get(encrypted_field)
            if encrypted_value:
                decrypted_data[plaintext_field] = await self.decrypt_value(encrypted_value)
        
        return decrypted_data
    
    @staticmethod
    def get_sensitive_data_mapping() -> Dict[str, str]:
        """
        Get field mapping for sensitive user data.
        
        Returns:
            Dictionary mapping plaintext fields to encrypted field names
        """
        return {
            "full_address": "encrypted_full_address",
            "phone_number": "encrypted_phone_number",
            "card_number": "encrypted_card_number",
            "bank_account": "encrypted_bank_account",
            "national_id": "encrypted_national_id",
            "tax_id": "encrypted_tax_id",
        } 