from datetime import datetime
from enum import Enum, auto
from typing import Optional
from sqlmodel import Field, SQLModel, Column, String, Text, Boolean, DateTime, ForeignKey


class NotificationType(str, Enum):
    """Types of notifications that can be sent to users"""
    SYSTEM = "system"
    ORDER = "order"
    TRANSACTION = "transaction"
    SECURITY = "security"
    ACCOUNT = "account"
    MARKETING = "marketing"


class Notification(SQLModel, table=True):
    """
    Model representing a notification sent to a user.
    These can be viewed in the notifications center and delivered via different channels.
    """
    __tablename__ = "notifications"

    id: str = Field(primary_key=True)
    user_id: str = Field(
        sa_column=Column(String(100), ForeignKey("users.id"), index=True),
        description="ID of the user this notification is for"
    )
    title: str = Field(
        sa_column=Column(String(255)),
        description="Short notification title"
    )
    content: str = Field(
        sa_column=Column(Text),
        description="Main content of the notification"
    )
    type: NotificationType = Field(
        default=NotificationType.SYSTEM,
        description="Type of notification"
    )
    reference_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100), index=True),
        description="Optional reference ID to other entities (e.g., order_id)"
    )
    reference_type: Optional[str] = Field(
        default=None,
        sa_column=Column(String(50)),
        description="Type of referenced entity (e.g., 'order', 'transaction')"
    )
    is_read: bool = Field(
        default=False,
        description="Whether the notification has been read by the user"
    )
    is_delivered: bool = Field(
        default=False,
        description="Whether the notification has been delivered via out-of-app channels"
    )
    email_delivered: bool = Field(
        default=False,
        description="Whether the notification has been delivered via email"
    )
    sms_delivered: bool = Field(
        default=False,
        description="Whether the notification has been delivered via SMS"
    )
    push_delivered: bool = Field(
        default=False,
        description="Whether the notification has been delivered via push notification"
    )
    action_url: Optional[str] = Field(
        default=None,
        sa_column=Column(String(255)),
        description="Optional URL for action button"
    )
    action_text: Optional[str] = Field(
        default=None,
        sa_column=Column(String(50)),
        description="Text for the action button"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the notification was created"
    )
    read_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime, nullable=True),
        description="When the notification was read by the user"
    ) 