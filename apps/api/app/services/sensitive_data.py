"""
Service for managing encrypted sensitive user data.
Handles CRUD operations for sensitive user data with column-level encryption.
"""
import logging
from typing import Dict, Any, Optional
from uuid import UUID
from sqlmodel import Session, select
from fastapi import Depends, HTTPException

from app.database import get_session
from app.models.sensitive_data import (
    UserSensitiveData,
    UserSensitiveDataCreate,
    UserSensitiveDataUpdate,
    UserSensitiveDataRead
)
from app.services.encryption import EncryptionService

# Configure logger
logger = logging.getLogger(__name__)


class SensitiveDataService:
    """Service for managing sensitive user data with encryption"""
    
    def __init__(
        self, 
        session: Session = Depends(get_session),
        encryption_service: EncryptionService = Depends()
    ):
        self.session = session
        self.encryption_service = encryption_service
        self.field_mapping = encryption_service.get_sensitive_data_mapping()
    
    async def create_user_sensitive_data(
        self, user_id: str, data: UserSensitiveDataCreate
    ) -> UserSensitiveDataRead:
        """
        Create sensitive data for a user with encrypted fields.
        
        Args:
            user_id: User ID to create sensitive data for
            data: Sensitive data to encrypt and store
            
        Returns:
            Created sensitive data with decrypted fields
        """
        try:
            # Encrypt sensitive fields
            encrypted_data = await self.encryption_service.encrypt_model(data, self.field_mapping)
            
            # Create database record with encrypted values
            db_sensitive_data = UserSensitiveData(
                user_id=user_id,
                **encrypted_data
            )
            
            self.session.add(db_sensitive_data)
            self.session.commit()
            self.session.refresh(db_sensitive_data)
            
            # Convert to dict and decrypt for response
            db_dict = db_sensitive_data.dict()
            decrypted_data = await self.encryption_service.decrypt_model(
                db_dict, self.field_mapping
            )
            
            # Create response model with decrypted values
            return UserSensitiveDataRead(
                id=db_sensitive_data.id,
                user_id=db_sensitive_data.user_id,
                created_at=db_sensitive_data.created_at,
                updated_at=db_sensitive_data.updated_at,
                **decrypted_data
            )
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error creating sensitive data: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to create sensitive data")
    
    async def get_user_sensitive_data(self, user_id: str) -> Optional[UserSensitiveDataRead]:
        """
        Get sensitive data for a user with decrypted fields.
        
        Args:
            user_id: User ID to get sensitive data for
            
        Returns:
            Sensitive data with decrypted fields or None if not found
        """
        try:
            result = self.session.exec(
                select(UserSensitiveData).where(UserSensitiveData.user_id == user_id)
            ).first()
            
            if not result:
                return None
            
            # Convert to dict and decrypt for response
            db_dict = result.dict()
            decrypted_data = await self.encryption_service.decrypt_model(
                db_dict, self.field_mapping
            )
            
            # Create response model with decrypted values
            return UserSensitiveDataRead(
                id=result.id,
                user_id=result.user_id,
                created_at=result.created_at,
                updated_at=result.updated_at,
                **decrypted_data
            )
        except Exception as e:
            logger.error(f"Error retrieving sensitive data: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to retrieve sensitive data")
    
    async def update_user_sensitive_data(
        self, user_id: str, data: UserSensitiveDataUpdate
    ) -> Optional[UserSensitiveDataRead]:
        """
        Update sensitive data for a user with encrypted fields.
        
        Args:
            user_id: User ID to update sensitive data for
            data: Sensitive data to update
            
        Returns:
            Updated sensitive data with decrypted fields or None if not found
        """
        try:
            db_sensitive_data = self.session.exec(
                select(UserSensitiveData).where(UserSensitiveData.user_id == user_id)
            ).first()
            
            if not db_sensitive_data:
                return None
            
            # Encrypt sensitive fields
            update_dict = data.dict(exclude_unset=True)
            encrypted_updates = {}
            
            for field, value in update_dict.items():
                if value is not None and field in self.field_mapping:
                    encrypted_field = self.field_mapping[field]
                    encrypted_value = await self.encryption_service.encrypt_value(value)
                    encrypted_updates[encrypted_field] = encrypted_value
            
            # Update only provided fields
            for field, value in encrypted_updates.items():
                setattr(db_sensitive_data, field, value)
            
            self.session.add(db_sensitive_data)
            self.session.commit()
            self.session.refresh(db_sensitive_data)
            
            # Convert to dict and decrypt for response
            db_dict = db_sensitive_data.dict()
            decrypted_data = await self.encryption_service.decrypt_model(
                db_dict, self.field_mapping
            )
            
            # Create response model with decrypted values
            return UserSensitiveDataRead(
                id=db_sensitive_data.id,
                user_id=db_sensitive_data.user_id,
                created_at=db_sensitive_data.created_at,
                updated_at=db_sensitive_data.updated_at,
                **decrypted_data
            )
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error updating sensitive data: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to update sensitive data")
    
    async def delete_user_sensitive_data(self, user_id: str) -> bool:
        """
        Delete sensitive data for a user.
        
        Args:
            user_id: User ID to delete sensitive data for
            
        Returns:
            True if deleted, False if not found
        """
        try:
            db_sensitive_data = self.session.exec(
                select(UserSensitiveData).where(UserSensitiveData.user_id == user_id)
            ).first()
            
            if not db_sensitive_data:
                return False
            
            self.session.delete(db_sensitive_data)
            self.session.commit()
            return True
        except Exception as e:
            self.session.rollback()
            logger.error(f"Error deleting sensitive data: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to delete sensitive data") 