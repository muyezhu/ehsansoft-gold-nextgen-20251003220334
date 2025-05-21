"""
Webhook log model for external service webhooks.

This module defines models for storing and tracking webhook events
from external services.
"""
from datetime import datetime
from typing import Dict, Any, Optional, List
from sqlmodel import Field, SQLModel, Column, JSON
from sqlalchemy import DateTime, String, Boolean, Integer, Index, Text


class WebhookLog(SQLModel, table=True):
    """
    WebhookLog model for tracking webhook events.
    
    Stores information about webhook events received from external services,
    their validation status, and processing results.
    """
    __tablename__ = "webhook_logs"
    
    id: int = Field(primary_key=True)
    service: str = Field(
        sa_column=Column(String(50), nullable=False, index=True),
        description="Name of the service sending the webhook (e.g., sumsub, zarinpal)"
    )
    event_type: str = Field(
        sa_column=Column(String(100), nullable=False, index=True),
        description="Type of event (e.g., payment.success, applicant.reviewed)"
    )
    payload: Dict[str, Any] = Field(
        sa_column=Column(JSON, nullable=True),
        description="Webhook payload"
    )
    raw_payload: Optional[str] = Field(
        default=None,
        sa_column=Column(Text, nullable=True),
        description="Raw webhook payload for non-JSON payloads"
    )
    signature_valid: bool = Field(
        default=False,
        sa_column=Column(Boolean, nullable=False, index=True),
        description="Whether the signature was valid"
    )
    processed: bool = Field(
        default=False,
        sa_column=Column(Boolean, nullable=False, index=True),
        description="Whether the webhook has been processed"
    )
    success: Optional[bool] = Field(
        default=None,
        sa_column=Column(Boolean, nullable=True, index=True),
        description="Whether processing was successful (if processed)"
    )
    result: Optional[Dict[str, Any]] = Field(
        default=None,
        sa_column=Column(JSON, nullable=True),
        description="Result of processing"
    )
    error_message: Optional[str] = Field(
        default=None,
        sa_column=Column(String(1000), nullable=True),
        description="Error message (if processing failed)"
    )
    received_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the webhook was received"
    )
    processed_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime, nullable=True, index=True),
        description="When the webhook was processed"
    )
    
    # Define a table argument for indexes
    __table_args__ = (
        Index("ix_webhook_logs_service_event_type", "service", "event_type"),
        Index("ix_webhook_logs_processed_success", "processed", "success"),
        Index("ix_webhook_logs_received_at_processed", "received_at", "processed"),
    )
    
    def __repr__(self):
        """Return string representation of the WebhookLog."""
        return f"<WebhookLog {self.id}: {self.service} {self.event_type} (processed: {self.processed})>" 