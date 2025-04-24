from datetime import datetime
from enum import Enum
from typing import Optional, Dict, Any
from sqlmodel import Field, SQLModel, Column, String, Text, DateTime, JSON


class AuditActionType(str, Enum):
    """Types of actions that can be audited"""
    CREATE = "create"
    READ = "read"
    UPDATE = "update"
    DELETE = "delete"
    LOGIN = "login"
    LOGOUT = "logout"
    FAILED_LOGIN = "failed_login"
    PASSWORD_CHANGE = "password_change"
    EMAIL_CHANGE = "email_change"
    PERMISSION_CHANGE = "permission_change"
    ORDER = "order"
    TRANSACTION = "transaction"
    WITHDRAWAL = "withdrawal"
    DEPOSIT = "deposit"
    ADMIN_ACTION = "admin_action"
    SYSTEM = "system"


class AuditLog(SQLModel, table=True):
    """
    Model for storing audit logs for security and compliance purposes.
    Implements a hash chain pattern for tamper-evidence.
    """
    __tablename__ = "audit_logs"

    id: str = Field(primary_key=True)
    timestamp: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the audit event occurred"
    )
    user_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100), index=True),
        description="ID of the user who performed the action (if applicable)"
    )
    action: AuditActionType = Field(
        description="Type of action performed"
    )
    resource_type: str = Field(
        sa_column=Column(String(100), index=True),
        description="Type of resource that was acted upon (e.g., 'user', 'order')"
    )
    resource_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(100), index=True),
        description="ID of the resource that was acted upon"
    )
    description: str = Field(
        sa_column=Column(Text),
        description="Human-readable description of the audit event"
    )
    ip_address: Optional[str] = Field(
        default=None,
        sa_column=Column(String(45)),  # IPv6 can be up to 45 chars
        description="IP address from which the action was performed"
    )
    user_agent: Optional[str] = Field(
        default=None,
        sa_column=Column(String(255)),
        description="User agent of the client that performed the action"
    )
    event_metadata: Optional[Dict[str, Any]] = Field(
        default=None,
        sa_column=Column(JSON),
        description="Additional metadata about the action (JSON)"
    )
    previous_hash: Optional[str] = Field(
        default=None,
        sa_column=Column(String(64)),
        description="Hash of the previous audit log entry for tamper-evidence"
    )
    hash: str = Field(
        sa_column=Column(String(64), index=True),
        description="Hash of this audit log entry"
    ) 