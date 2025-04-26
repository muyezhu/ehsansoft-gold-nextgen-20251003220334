"""
KYC (Know Your Customer) database models.

This module contains models for KYC verification information.
"""
from datetime import datetime
from enum import Enum
from typing import Optional, List, Dict, Any

from sqlalchemy import Column, String, DateTime, Boolean, ForeignKey, Text, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.db.base_class import Base
from app.services.kyc import KYCVerificationStatus, SumSubLevelName


class KYCDocument(Base):
    """Model to store KYC document information."""
    __tablename__ = "kyc_documents"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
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

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, unique=True, index=True)
    applicant_id = Column(String, nullable=True)
    status = Column(SQLEnum(KYCVerificationStatus), default=KYCVerificationStatus.NOT_SUBMITTED, nullable=False)
    level_name = Column(SQLEnum(SumSubLevelName), default=SumSubLevelName.BASIC_KYC, nullable=True)
    rejection_reason = Column(Text, nullable=True)
    metadata = Column(JSONB, nullable=True)
    expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="kyc_verification")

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