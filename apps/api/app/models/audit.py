"""
Audit logging models.

This module defines models for tracking system events and user actions for audit purposes.
"""
from datetime import datetime
from enum import Enum
from typing import Optional, Dict, Any
from uuid import UUID, uuid4

from sqlmodel import Field, SQLModel, Column, Integer
import sqlalchemy # For JSON type
# sqlalchemy.String, sqlalchemy.DateTime, sqlalchemy.Index are not used in the new model.


class AuditActionType(str, Enum):
    """Types of actions that can be audited."""
    CREATE = "create"
    READ = "read"
    UPDATE = "update"
    DELETE = "delete"
    LOGIN = "login"
    LOGOUT = "logout"
    ADMIN = "admin"
    EXPORT = "export"
    APPROVE = "approve"
    REJECT = "reject"
    RESET = "reset"
    ADMIN_USER_STATUS_CHANGED = "admin_user_status_changed"

class AuditLog(SQLModel, table=True):
    __tablename__ = "audit_logs"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    
    user_id: Optional[Integer] = Field(
        default=None,
        foreign_key="users.id",
        nullable=True,
        index=True,
        description="ID of the user performing the action (e.g., admin)"
    )
    target_user_id: Optional[Integer] = Field(
        default=None,
        foreign_key="users.id",
        nullable=True,
        index=True,
        description="ID of the user being affected by the action"
    )
    
    action: str = Field(index=True, description="The type of action performed")
    
    entity_type: Optional[str] = Field(default=None, index=True, description="Type of the entity related to the audit log")
    entity_id: Optional[str] = Field(default=None, index=True, description="ID of the entity related to the audit log")
    
    description: Optional[str] = Field(default=None, description="Detailed description of the audit event")

    metadata: Optional[Dict[str, Any]] = Field(
        default_factory=dict,
        sa_column=Column(sqlalchemy.JSON),
        description="Additional JSON data related to the audit event"
    )
    
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        nullable=False,
        index=True,
        description="Timestamp of when the audit event occurred"
    )

    class Config:
        orm_mode = True