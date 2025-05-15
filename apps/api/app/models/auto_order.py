"""
Auto Order Model

This module defines the database model for auto (recurring) orders.
"""

from sqlalchemy import Column, String, Float, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
import enum
from datetime import datetime

from app.db.base_class import Base
from app.models.wallet import CurrencyType

class RecurrenceType(str, enum.Enum):
    """Recurrence type for auto orders."""
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"

class AutoOrderStatus(str, enum.Enum):
    """Status for auto orders."""
    ACTIVE = "active"
    PAUSED = "paused"
    CANCELLED = "cancelled"
    COMPLETED = "completed"
    FAILED = "failed"

class AutoOrder(Base):
    """Model for scheduled recurring orders."""
    __tablename__ = "auto_orders"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    asset = Column(String, nullable=False, index=True)
    amount = Column(Float, nullable=False)
    currency = Column(Enum(CurrencyType), nullable=False, default=CurrencyType.IRT)
    recurrence_type = Column(Enum(RecurrenceType), nullable=False, index=True)
    status = Column(Enum(AutoOrderStatus), nullable=False, default=AutoOrderStatus.ACTIVE, index=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    next_execution_date = Column(DateTime, nullable=False, index=True)
    last_execution_date = Column(DateTime, nullable=True)
    
    # Define relationships
    user = relationship("User", back_populates="auto_orders")
    
    def __repr__(self):
        return f"<AutoOrder(id={self.id}, user_id={self.user_id}, asset={self.asset}, amount={self.amount})>" 