"""
Order models for the MelliGold application.

This module defines classes related to user orders for buying and selling assets.
"""
from datetime import datetime
from enum import Enum
from typing import Dict, Optional
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Numeric, Boolean
from sqlalchemy.orm import relationship

from app.db.base_class import Base


class OrderType(str, Enum):
    """Type of order"""
    BUY = "buy"
    SELL = "sell"


class OrderStatus(str, Enum):
    """Status of an order"""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    CANCELED = "canceled"
    FAILED = "failed"
    REJECTED = "rejected"


class FrequencyType(str, Enum):
    """Frequency type for automated orders"""
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"


class Order(Base):
    """
    Order model for buy/sell operations.
    
    Represents a user's request to buy or sell an asset.
    """
    __tablename__ = "orders"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    order_type = Column(String(10), nullable=False, index=True)  # buy, sell
    asset = Column(String(10), nullable=False, index=True)  # XAU, XAG
    quantity = Column(Numeric(precision=18, scale=6), nullable=False)
    price = Column(Numeric(precision=18, scale=2), nullable=False)
    total_amount = Column(Numeric(precision=18, scale=2), nullable=False)
    status = Column(String(20), nullable=False, index=True, default="pending")
    completed_at = Column(DateTime, nullable=True)
    transaction_id = Column(String(255), nullable=True)
    payment_method_id = Column(String, ForeignKey("payment_methods.id"), nullable=True)
    wallet_address = Column(String(255), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="orders")
    payment_method = relationship("PaymentMethod", back_populates="orders")
    transactions = relationship("Transaction", back_populates="order")
    
    def __repr__(self):
        return f"<Order {self.id}: {self.order_type} {self.quantity} {self.asset}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert order to dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "order_type": self.order_type,
            "asset": self.asset,
            "quantity": str(self.quantity) if self.quantity is not None else None,
            "price": str(self.price) if self.price is not None else None,
            "total_amount": str(self.total_amount) if self.total_amount is not None else None,
            "status": self.status,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "transaction_id": self.transaction_id,
            "payment_method_id": self.payment_method_id,
            "wallet_address": self.wallet_address,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }


class AutoOrder(Base):
    """
    Model for automated recurring orders.
    
    Enables users to setup scheduled buys at regular intervals.
    """
    __tablename__ = "auto_orders"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    asset = Column(String(10), nullable=False, index=True)  # XAU, XAG
    frequency = Column(String(10), nullable=False)  # daily, weekly, monthly
    amount = Column(Numeric(precision=18, scale=2), nullable=False)
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=True)
    active = Column(Boolean, default=True)
    next_execution = Column(DateTime, nullable=False, index=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="auto_orders")
    
    def __repr__(self):
        return f"<AutoOrder {self.id}: {self.frequency} buy {self.asset}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert auto order to dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "asset": self.asset,
            "frequency": self.frequency,
            "amount": str(self.amount) if self.amount is not None else None,
            "start_date": self.start_date.isoformat(),
            "end_date": self.end_date.isoformat() if self.end_date else None,
            "active": self.active,
            "next_execution": self.next_execution.isoformat(),
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        } 