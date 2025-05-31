"""
KYC (Know Your Customer) database models.

This module contains models for KYC verification information.
"""
from datetime import datetime
from enum import Enum
from typing import Optional, List, Dict, Any

from sqlalchemy import Column, String, DateTime, Boolean, ForeignKey, Text, Enum as SQLEnum, Integer # Added Integer
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from typing import TYPE_CHECKING # Added TYPE_CHECKING

from app.db.base_class import Base
from app.services.kyc import KYCVerificationStatus, SumSubLevelName # Assuming these enums are correctly importable

if TYPE_CHECKING:
    from app.models.user import User # For relationship typing


class KYCDocument(Base):
    """Model to store KYC document information."""
    __tablename__ = "kyc_documents"

    id = Column(String, primary_key=True, index=True) # Keep as String if this ID is from an external system like SumSub doc ID
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True) # Changed to Integer
    type = Column(String, nullable=False)
    status = Column(SQLEnum(KYCVerificationStatus), default=KYCVerificationStatus.PENDING, nullable=False)
    file_url = Column(String, nullable=True)
    rejection_reason = Column(Text, nullable=True)
    metadata = Column(JSONB, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="kyc_documents")

    @classmethod
    async def get(cls, db, id: str) -> Optional["KYCDocument"]:
        """Get a document by ID."""
        return await db.get(cls, id)

    @classmethod
    async def get_by_user_id(cls, db, user_id: str) -> List["KYCDocument"]:
        """Get all documents for a user."""
        query = db.query(cls).filter(cls.user_id == user_id)
        return await query.all()

    @classmethod
    async def get_by_user_and_type(cls, db, user_id: str, doc_type: str) -> Optional["KYCDocument"]:
        """Get a document by user ID and document type."""
        query = db.query(cls).filter(cls.user_id == user_id, cls.type == doc_type)
        return await query.first()

    async def save(self, db) -> "KYCDocument":
        """Save the document to the database."""
        self.updated_at = datetime.utcnow()
        db.add(self)
        await db.commit()
        await db.refresh(self)
        return self


class KYCVerification(Base):
    """Model to store KYC verification information."""
    __tablename__ = "kyc_verifications"

    id = Column(String, primary_key=True, index=True) # This ID can be external (e.g. SumSub applicant ID or our own UUID string)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True, index=True) # Changed to Integer
    applicant_id = Column(String, nullable=True, index=True) # External applicant ID from KYC provider
    status = Column(SQLEnum(KYCVerificationStatus), default=KYCVerificationStatus.NOT_SUBMITTED, nullable=False)
    level_name = Column(SQLEnum(SumSubLevelName), default=SumSubLevelName.BASIC_KYC, nullable=True)
    rejection_reason = Column(Text, nullable=True)

    # Fields for storing document paths
    document_front_path: Optional[str] = Column(String(1024), nullable=True)
    document_back_path: Optional[str] = Column(String(1024), nullable=True)
    selfie_path: Optional[str] = Column(String(1024), nullable=True)
    # Alternative: submitted_documents: Optional[Dict[str, str]] = Column(JSONB, nullable=True)

    metadata = Column(JSONB, nullable=True)
    expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    # Corrected: user_id in KYCDocument is Integer, back_populates should match User model
    # user: "User" = relationship("User", back_populates="kyc_documents")
    # This relationship is for KYCDocument. The one below is for KYCVerification.
    user: "User" = relationship("User", back_populates="kyc_verification") # Correct: Only one relationship needed here

    @classmethod
    async def get(cls, db, id: str) -> Optional["KYCVerification"]:
        """Get a verification by ID."""
        return await db.get(cls, id)

    @classmethod
    async def get_by_user_id(cls, db, user_id: str) -> Optional["KYCVerification"]:
        """Get a verification by user ID."""
        query = db.query(cls).filter(cls.user_id == user_id)
        return await query.first()

    @classmethod
    async def get_by_applicant_id(cls, db, applicant_id: str) -> Optional["KYCVerification"]:
        """Get a verification by applicant ID."""
        query = db.query(cls).filter(cls.applicant_id == applicant_id)
        return await query.first()

    async def save(self, db) -> "KYCVerification":
        """Save the verification to the database."""
        self.updated_at = datetime.utcnow()
        db.add(self)
        await db.commit()
        await db.refresh(self)
        return self

    def dict(self) -> Dict[str, Any]:
        """Convert the verification to a dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "applicant_id": self.applicant_id,
            "status": self.status,
            "level_name": self.level_name,
            "rejection_reason": self.rejection_reason,
            "metadata": self.metadata,
            "expires_at": self.expires_at.isoformat() if self.expires_at else None,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        } 