from datetime import datetime
from enum import Enum
from typing import Optional, List
from sqlmodel import Field, SQLModel, Column, String, Text, Boolean, DateTime, JSON, ForeignKey, Relationship
from uuid import UUID, uuid4


class ContentType(str, Enum):
    """Types of content that can be moderated"""
    COMMENT = "comment"
    POST = "post"
    PROFILE = "profile"
    MESSAGE = "message"
    REVIEW = "review"


class PriorityLevel(str, Enum):
    """Priority levels for moderation"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class ModerationStatus(str, Enum):
    """Moderation status values"""
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    FLAGGED = "flagged"
    UNDER_REVIEW = "under_review"


class ModerationReason(str, Enum):
    """Reasons for flagging or rejecting content"""
    SPAM = "spam"
    HARASSMENT = "harassment"
    HATE_SPEECH = "hate_speech"
    VIOLENCE = "violence"
    ADULT_CONTENT = "adult_content"
    SCAM = "scam"
    MISINFORMATION = "misinformation"
    OTHER = "other"


class ContentModerationItem(SQLModel, table=True):
    """
    Model representing a content item that needs moderation.
    """
    __tablename__ = "content_moderation_items"

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    
    # Content information
    content_type: ContentType = Field(
        sa_column=Column(String(50), index=True),
        description="Type of content being moderated"
    )
    content_id: str = Field(
        sa_column=Column(String(100), index=True),
        description="ID of the original content"
    )
    content_text: str = Field(
        sa_column=Column(Text),
        description="Text content to moderate"
    )
    content_metadata: Optional[dict] = Field(
        default=None,
        sa_column=Column(JSON),
        description="Additional metadata about the content"
    )
    
    # User information
    user_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100), index=True),
        description="ID of the user who created the content"
    )
    
    # Moderation status
    status: ModerationStatus = Field(
        default=ModerationStatus.PENDING,
        sa_column=Column(String(50), index=True),
        description="Current moderation status"
    )
    priority: PriorityLevel = Field(
        default=PriorityLevel.MEDIUM,
        sa_column=Column(String(50), index=True),
        description="Priority level for moderation"
    )
    
    # AI analysis
    ai_confidence: Optional[float] = Field(
        default=None,
        description="AI confidence score (0-100)"
    )
    ai_suggestion: Optional[str] = Field(
        default=None,
        sa_column=Column(String(255)),
        description="AI suggested action"
    )
    
    # Timestamps
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the content was submitted for moderation"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the moderation status was last updated"
    )
    moderated_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime, index=True),
        description="When the content was moderated"
    )
    
    # Moderation information
    moderator_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100)),
        description="ID of the admin who moderated the content"
    )
    moderation_reason: Optional[ModerationReason] = Field(
        default=None,
        sa_column=Column(String(50)),
        description="Reason for rejection or flagging"
    )
    moderation_notes: Optional[str] = Field(
        default=None,
        sa_column=Column(Text),
        description="Additional notes from moderator"
    )
    
    # History of moderation actions
    moderation_history: Optional[List[dict]] = Field(
        default=None,
        sa_column=Column(JSON),
        description="History of moderation actions and status changes"
    )


class ContentReport(SQLModel, table=True):
    """
    Model representing a user report for inappropriate content.
    """
    __tablename__ = "content_reports"

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    
    # Content information
    content_type: ContentType = Field(
        sa_column=Column(String(50), index=True),
        description="Type of content being reported"
    )
    content_id: str = Field(
        sa_column=Column(String(100), index=True),
        description="ID of the reported content"
    )
    
    # Reporter information
    reporter_id: str = Field(
        sa_column=Column(String(100), index=True),
        description="ID of the user who reported the content"
    )
    
    # Report details
    reason: ModerationReason = Field(
        sa_column=Column(String(50)),
        description="Reason for reporting"
    )
    additional_info: Optional[str] = Field(
        default=None,
        sa_column=Column(Text),
        description="Additional information provided by the reporter"
    )
    
    # Status
    status: ModerationStatus = Field(
        default=ModerationStatus.PENDING,
        sa_column=Column(String(50), index=True),
        description="Current status of the report"
    )
    
    # Related moderation item
    moderation_item_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String, ForeignKey("content_moderation_items.id")),
        description="ID of the related moderation item"
    )
    
    # Timestamps
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the report was submitted"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the report status was last updated"
    )
    resolved_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime),
        description="When the report was resolved"
    )
    
    # Resolver information
    resolver_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100)),
        description="ID of the admin who resolved the report"
    )
    resolution_notes: Optional[str] = Field(
        default=None,
        sa_column=Column(Text),
        description="Notes about how the report was resolved"
    ) 