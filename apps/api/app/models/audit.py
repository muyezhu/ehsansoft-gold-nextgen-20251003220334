"""
Audit logging models.

This module defines models for tracking system events and user actions for audit purposes.
"""
from datetime import datetime
from enum import Enum
from typing import Dict, Optional, Any
from sqlmodel import Field, SQLModel, Column
from sqlalchemy import String, DateTime, JSON, Integer, Index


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


class AuditLog(SQLModel, table=True):
    """
    Audit log model for tracking user actions and system events.
    
    Records details about who performed what action on which resource
    to provide an audit trail for compliance and security purposes.
    """
    __tablename__ = "audit_logs"
    
    id: int = Field(primary_key=True)
    user_id: Optional[int] = Field(
        default=None,
        sa_column=Column(Integer, index=True),
        description="ID of the user who performed the action (null for system actions)"
    )
    action: str = Field(
        sa_column=Column(String(50), index=True),
        description="Type of action performed (create, update, delete, etc.)"
    )
    resource_type: str = Field(
        sa_column=Column(String(50), index=True),
        description="Type of resource affected (user, order, wallet, etc.)"
    )
    resource_id: str = Field(
        sa_column=Column(String(100), index=True),
        description="ID of the resource affected"
    )
    description: str = Field(
        sa_column=Column(String(255)),
        description="Human-readable description of the action"
    )
    ip_address: Optional[str] = Field(
        default=None,
        sa_column=Column(String(45)),
        description="IP address from which the action was performed"
    )
    user_agent: Optional[str] = Field(
        default=None,
        sa_column=Column(String(255)),
        description="User agent of the client"
    )
    metadata: Optional[Dict[str, Any]] = Field(
        default=None,
        sa_column=Column(JSON),
        description="Additional metadata about the action"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the action occurred"
    )
    
    # Define a table argument for an index on multiple columns
    # This will be applied in a migration
    __table_args__ = (
        Index("ix_audit_logs_user_created", "user_id", "created_at"),
        Index("ix_audit_logs_resource_action", "resource_type", "action"),
    )
    
    @property
    def as_dict(self) -> Dict[str, Any]:
        """Convert audit log to dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "action": self.action,
            "resource_type": self.resource_type,
            "resource_id": self.resource_id,
            "description": self.description,
            "ip_address": self.ip_address,
            "user_agent": self.user_agent,
            "metadata": self.metadata,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


# Helper functions for creating audit logs
def create_audit_log(
    db,
    user_id: Optional[int],
    action: AuditActionType,
    resource_type: str,
    resource_id: str,
    description: str,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None
) -> AuditLog:
    """
    Create and save a new audit log entry.
    
    Args:
        db: Database session
        user_id: ID of the user who performed the action
        action: Type of action performed
        resource_type: Type of resource affected
        resource_id: ID of the resource affected
        description: Human-readable description of the action
        ip_address: IP address from which the action was performed
        user_agent: User agent of the client
        metadata: Additional metadata about the action
        
    Returns:
        AuditLog: The created audit log entry
    """
    audit_log = AuditLog(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        description=description,
        ip_address=ip_address,
        user_agent=user_agent,
        metadata=metadata
    )
    
    db.add(audit_log)
    return audit_log 