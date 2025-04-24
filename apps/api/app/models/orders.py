"""
Order models for the MelliGold application.

This module defines the Order and AutoOrder models for persisting trade order data.
"""
from enum import Enum
from datetime import datetime
from typing import Optional, List, Dict
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship

from app.db.base_class import Base


class OrderType(str, Enum):
    """Type of order: buy or sell."""
    BUY = "buy"
    SELL = "sell"


class OrderStatus(str, Enum):
    """Status of an order in its lifecycle."""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    CANCELED = "canceled"
    FAILED = "failed"


class Order(Base):
    """
    Order model for buy/sell operations.
    
    Each order represents a single transaction where a user buys or sells an asset.
    """
    __tablename__ = "orders"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    order_type = Column(String(10), nullable=False, index=True)  # buy or sell
    asset = Column(String(10), nullable=False, index=True)  # e.g., "GOLD"
    quantity = Column(Float, nullable=False)
    price = Column(Float, nullable=False)  # Price per unit at time of order
    total_amount = Column(Float, nullable=False)  # Total in currency (quantity * price)
    status = Column(String(20), nullable=False, index=True, default="pending")
    completed_at = Column(DateTime, nullable=True)
    transaction_id = Column(String(100), nullable=True)  # Reference to payment processor
    payment_method_id = Column(Integer, ForeignKey("payment_methods.id"), nullable=True)
    wallet_address = Column(String(255), nullable=True)  # For crypto withdrawals
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="orders")
    payment_method = relationship("PaymentMethod", back_populates="orders")
    transactions = relationship("Transaction", back_populates="order")
    
    def __repr__(self):
        return f"<Order {self.id}: {self.order_type} {self.quantity} {self.asset} at {self.price}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert order to dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "order_type": self.order_type,
            "asset": self.asset,
            "quantity": self.quantity,
            "price": self.price,
            "total_amount": self.total_amount,
            "status": self.status,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "transaction_id": self.transaction_id,
            "payment_method_id": self.payment_method_id,
            "wallet_address": self.wallet_address,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        }


class FrequencyType(str, Enum):
    """Frequency for automated orders."""
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"


class AutoOrder(Base):
    """
    Automated Order model for recurring purchases.
    
    Allows users to set up recurring buy orders at specified intervals.
    """
    __tablename__ = "auto_orders"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    asset = Column(String(10), nullable=False, index=True)  # e.g., "GOLD"
    frequency = Column(String(20), nullable=False)  # daily, weekly, monthly
    amount = Column(Float, nullable=False)  # Fixed amount in currency, not quantity
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=True)  # null for indefinite
    active = Column(Boolean, nullable=False, default=True)
    next_execution = Column(DateTime, nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="auto_orders")
    
    def __repr__(self):
        return f"<AutoOrder {self.id}: {self.frequency} {self.amount} for {self.asset}>"
    
    @property
    def as_dict(self) -> Dict:
        """Convert auto order to dictionary."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "asset": self.asset,
            "frequency": self.frequency,
            "amount": self.amount,
            "start_date": self.start_date.isoformat(),
            "end_date": self.end_date.isoformat() if self.end_date else None,
            "active": self.active,
            "next_execution": self.next_execution.isoformat(),
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat()
        } 