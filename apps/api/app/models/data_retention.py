"""
Models for data retention policies and retention-tracked data.
"""
from datetime import datetime, timedelta
from enum import Enum
from typing import Optional, Dict, Any, List
from sqlmodel import Field, SQLModel, Column, String, Text, DateTime, JSON
from uuid import UUID, uuid4


class RetentionPeriod(str, Enum):
    """Standard retention periods for data"""
    ONE_MONTH = "1_month"
    THREE_MONTHS = "3_months"
    SIX_MONTHS = "6_months"
    ONE_YEAR = "1_year"
    TWO_YEARS = "2_years"
    THREE_YEARS = "3_years"
    FIVE_YEARS = "5_years"
    SEVEN_YEARS = "7_years"
    TEN_YEARS = "10_years"
    INDEFINITE = "indefinite"


class RetentionType(str, Enum):
    """Types of retention policies"""
    STANDARD = "standard"  # Regular deletion
    SECURE = "secure"      # Secure overwrite
    LEGAL_HOLD = "legal_hold"  # No deletion until legal hold lifted


class EntityType(str, Enum):
    """Types of entities that can have retention policies"""
    USER_DATA = "user_data"
    TRANSACTION = "transaction"
    KYC_DOCUMENT = "kyc_document"
    AUDIT_LOG = "audit_log"
    SESSION_DATA = "session_data"
    COMMUNICATION = "communication"
    ANALYTICS = "analytics"
    LOG = "log"
    BACKUP = "backup"


class DataRetentionPolicy(SQLModel, table=True):
    """
    Model for data retention policies that define how long data should be kept
    and how it should be purged.
    """
    __tablename__ = "data_retention_policies"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    name: str = Field(sa_column=Column(String(100), unique=True))
    description: str = Field(sa_column=Column(Text), default="")
    entity_type: EntityType = Field(description="Type of entity this policy applies to")
    retention_period: RetentionPeriod = Field(description="How long to keep the data")
    keep_days: int = Field(description="Number of days to keep data")
    retention_type: RetentionType = Field(
        default=RetentionType.STANDARD, 
        description="How to handle data deletion"
    )
    is_active: bool = Field(default=True, description="Whether this policy is active")
    requires_approval: bool = Field(
        default=False, 
        description="Whether deletion requires manual approval"
    )
    legal_basis: Optional[str] = Field(
        default=None, 
        sa_column=Column(String(100)),
        description="Legal basis for this retention policy (e.g., GDPR, regulatory requirement)"
    )
    policy_metadata: Optional[Dict[str, Any]] = Field(
        default=None, 
        sa_column=Column(JSON),
        description="Additional configuration for this policy"
    )
    applies_to_tables: List[str] = Field(
        default=[],
        sa_column=Column(JSON),
        description="Database tables this policy applies to"
    )
    applies_to_columns: Optional[Dict[str, List[str]]] = Field(
        default=None,
        sa_column=Column(JSON),
        description="Specific columns in tables this policy applies to"
    )
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    created_by: Optional[str] = Field(default=None, sa_column=Column(String(100)))


class RetentionStatus(str, Enum):
    """Status of data subject to retention policies"""
    ACTIVE = "active"
    SCHEDULED_FOR_DELETION = "scheduled_for_deletion"
    DELETION_APPROVED = "deletion_approved"
    DELETED = "deleted"
    LEGAL_HOLD = "legal_hold"


class DataRetentionTracking(SQLModel, table=True):
    """
    Model for tracking data that is subject to retention policies,
    particularly data that has been marked for deletion.
    """
    __tablename__ = "data_retention_tracking"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    policy_id: UUID = Field(foreign_key="data_retention_policies.id")
    entity_type: EntityType = Field(description="Type of entity")
    entity_id: str = Field(sa_column=Column(String(100)), description="ID of the entity")
    entity_table: str = Field(sa_column=Column(String(100)), description="Database table of the entity")
    status: RetentionStatus = Field(default=RetentionStatus.ACTIVE)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_activity_date: Optional[datetime] = Field(
        default=None,
        description="Date of last activity for this entity"
    )
    scheduled_deletion_date: Optional[datetime] = Field(
        default=None,
        description="When this entity is scheduled to be deleted"
    )
    deletion_date: Optional[datetime] = Field(
        default=None,
        description="When this entity was actually deleted"
    )
    approval_required: bool = Field(default=False)
    approved_by: Optional[str] = Field(default=None)
    approval_date: Optional[datetime] = Field(default=None)
    legal_hold_reason: Optional[str] = Field(default=None, sa_column=Column(Text))
    tracking_metadata: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))


class DataDeletionLog(SQLModel, table=True):
    """
    Model for logging data deletion events for audit purposes.
    """
    __tablename__ = "data_deletion_logs"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    policy_id: UUID = Field(foreign_key="data_retention_policies.id")
    tracking_id: Optional[UUID] = Field(
        default=None, 
        foreign_key="data_retention_tracking.id"
    )
    entity_type: EntityType = Field(description="Type of entity")
    entity_id: str = Field(sa_column=Column(String(100)), description="ID of the entity")
    entity_table: str = Field(sa_column=Column(String(100)), description="Database table of the entity")
    deletion_date: datetime = Field(default_factory=datetime.utcnow)
    deletion_method: RetentionType = Field(description="How the data was deleted")
    performed_by: str = Field(
        default="system", 
        sa_column=Column(String(100)),
        description="User or system that performed the deletion"
    )
    deletion_reason: Optional[str] = Field(default=None, sa_column=Column(Text))
    success: bool = Field(default=True)
    error_message: Optional[str] = Field(default=None, sa_column=Column(Text))
    log_metadata: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))


# Helper functions
def get_deletion_date(retention_period: RetentionPeriod, from_date: datetime = None) -> datetime:
    """
    Calculate deletion date based on retention period and reference date.
    
    Args:
        retention_period: How long to keep the data
        from_date: Reference date (defaults to current datetime)
        
    Returns:
        Date when data should be deleted
    """
    if from_date is None:
        from_date = datetime.utcnow()
    
    if retention_period == RetentionPeriod.INDEFINITE:
        # Use a far future date for indefinite retention
        return from_date + timedelta(days=36500)  # ~100 years
    
    period_days = {
        RetentionPeriod.ONE_MONTH: 30,
        RetentionPeriod.THREE_MONTHS: 90,
        RetentionPeriod.SIX_MONTHS: 180,
        RetentionPeriod.ONE_YEAR: 365,
        RetentionPeriod.TWO_YEARS: 730,
        RetentionPeriod.THREE_YEARS: 1095,
        RetentionPeriod.FIVE_YEARS: 1825,
        RetentionPeriod.SEVEN_YEARS: 2555,
        RetentionPeriod.TEN_YEARS: 3650,
    }
    
    days = period_days.get(retention_period, 365)  # Default to 1 year
    return from_date + timedelta(days=days) 