"""
Notification models for the MelliGold application.

This module defines models for user notifications and preferences.
"""
from datetime import datetime
from enum import Enum
from typing import Dict, Any, Optional, TYPE_CHECKING # Added TYPE_CHECKING
from sqlmodel import Field, SQLModel, Column, Relationship # Added Relationship
from sqlalchemy import String, Text, Boolean, DateTime, JSON, Integer

if TYPE_CHECKING:
    from .user import User # Import User for type hinting


class NotificationType(str, Enum):
    """Types of notifications in the system."""
    SYSTEM = "system"
    TRANSACTION = "transaction"
    SECURITY = "security"
    MARKETING = "marketing"
    KYC = "kyc"
    PRICE_ALERT = "price_alert"
    ADMIN = "admin"
    NEWS = "news"


class NotificationPriority(str, Enum):
    """Priority levels for notifications."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class Notification(SQLModel, table=True):
    """
    Notification model for storing user notifications.
    
    Each notification represents a message to be displayed to a user.
    """
    __tablename__ = "notifications"
    
    id: int = Field(primary_key=True)
    user_id: int = Field(
        sa_column=Column(Integer, nullable=False, index=True),
        description="ID of the notification recipient"
    )
    title: str = Field(
        sa_column=Column(String(255), nullable=False),
        description="Notification title/heading"
    )
    content: str = Field(
        sa_column=Column(Text, nullable=False),
        description="Notification body content"
    )
    type: NotificationType = Field(
        sa_column=Column(String(50), nullable=False, index=True),
        description="Type of notification"
    )
    priority: NotificationPriority = Field(
        default=NotificationPriority.MEDIUM,
        sa_column=Column(String(20), nullable=False),
        description="Priority level of the notification"
    )
    reference_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100), index=True),
        description="Optional reference ID to related entity"
    )
    reference_type: Optional[str] = Field(
        default=None,
        sa_column=Column(String(50)),
        description="Type of referenced entity"
    )
    is_read: bool = Field(
        default=False,
        sa_column=Column(Boolean, index=True),
        description="Whether notification has been read"
    )
    is_archived: bool = Field(
        default=False,
        sa_column=Column(Boolean, index=True),
        description="Whether notification has been archived"
    )
    metadata: Optional[Dict[str, Any]] = Field(
        default=None,
        sa_column=Column(JSON),
        description="Additional data related to the notification"
    )
    expire_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime, index=True),
        description="When the notification expires (optional)"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the notification was created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the notification was last updated"
    )
    
    # Relationship to User model
    # This assumes user_id is correctly defined as a foreign key implicitly by SQLModel or explicitly if needed
    # The foreign_key constraint is typically on user_id field itself.
    # user: Optional["User"] = Relationship(back_populates="notifications")
    # For SQLModel, if `user_id` Field has `foreign_key="users.id"`, the relationship can be simpler:
    user: Optional["User"] = Relationship(back_populates="notifications")


    def __repr__(self):
        """Return string representation of Notification."""
        return f"<Notification {self.id}: {self.type} for user {self.user_id}>"
    
    @property
    def as_dict(self) -> Dict[str, Any]:
        """Convert notification to dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "title": self.title,
            "content": self.content,
            "type": self.type,
            "priority": self.priority,
            "reference_id": self.reference_id,
            "reference_type": self.reference_type,
            "is_read": self.is_read,
            "is_archived": self.is_archived,
            "metadata": self.metadata,
            "expire_at": self.expire_at.isoformat() if self.expire_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        } 