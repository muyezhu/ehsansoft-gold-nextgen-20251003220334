"""
Order models for the MelliGold application.

This module defines classes related to user orders for buying and selling assets.
"""
from datetime import datetime
from enum import Enum
from typing import Dict, Optional, List, TYPE_CHECKING
from sqlmodel import Field, SQLModel, Column, String, DateTime, Numeric, Boolean, Relationship

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.payment import PaymentMethod
    from app.models.transaction import Transaction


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


class Order(SQLModel, table=True):
    """
    Order model for buy/sell operations.
    
    Represents a user's request to buy or sell an asset.
    """
    __tablename__ = "orders"
    
    id: str = Field(primary_key=True, index=True)
    user_id: str = Field(
        sa_column=Column(String, foreign_key="users.id", nullable=False, index=True),
        description="ID of the user who placed the order"
    )
    order_type: str = Field(
        sa_column=Column(String(10), nullable=False, index=True),
        description="Type of order (buy, sell)"
    )
    asset: str = Field(
        sa_column=Column(String(10), nullable=False, index=True),
        description="Asset code (XAU, XAG)"
    )
    quantity: float = Field(
        sa_column=Column(Numeric(precision=18, scale=6), nullable=False),
        description="Quantity of the asset"
    )
    price: float = Field(
        sa_column=Column(Numeric(precision=18, scale=2), nullable=False),
        description="Price per unit of the asset"
    )
    total_amount: float = Field(
        sa_column=Column(Numeric(precision=18, scale=2), nullable=False),
        description="Total transaction amount (quantity * price)"
    )
    status: str = Field(
        default="pending",
        sa_column=Column(String(20), nullable=False, index=True),
        description="Current status of the order"
    )
    completed_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime, nullable=True),
        description="When the order was completed"
    )
    transaction_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String(255), nullable=True),
        description="ID of associated transaction"
    )
    payment_method_id: Optional[str] = Field(
        default=None,
        sa_column=Column(String, foreign_key="payment_methods.id", nullable=True),
        description="ID of the payment method used"
    )
    wallet_address: Optional[str] = Field(
        default=None,
        sa_column=Column(String(255), nullable=True),
        description="Wallet address for crypto transactions"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, index=True),
        description="When the order was created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the order was last updated"
    )
    
    # SQLModel relationships
    if not TYPE_CHECKING:
        user: "User" = Relationship(back_populates="orders")
        payment_method: Optional["PaymentMethod"] = Relationship(back_populates="orders")
        transactions: List["Transaction"] = Relationship(back_populates="order")
    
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


class AutoOrder(SQLModel, table=True):
    """
    Model for automated recurring orders.
    
    Enables users to setup scheduled buys at regular intervals.
    """
    __tablename__ = "auto_orders"
    
    id: str = Field(primary_key=True, index=True)
    user_id: str = Field(
        sa_column=Column(String, foreign_key="users.id", nullable=False, index=True),
        description="ID of the user who created this auto order"
    )
    asset: str = Field(
        sa_column=Column(String(10), nullable=False, index=True),
        description="Asset code (XAU, XAG)"
    )
    frequency: str = Field(
        sa_column=Column(String(10), nullable=False),
        description="Order frequency (daily, weekly, monthly)"
    )
    amount: float = Field(
        sa_column=Column(Numeric(precision=18, scale=2), nullable=False),
        description="Amount to invest each period"
    )
    start_date: datetime = Field(
        sa_column=Column(DateTime, nullable=False),
        description="When to start the recurring orders"
    )
    end_date: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime, nullable=True),
        description="When to end the recurring orders (optional)"
    )
    active: bool = Field(
        default=True,
        description="Whether the auto order is currently active"
    )
    next_execution: datetime = Field(
        sa_column=Column(DateTime, nullable=False, index=True),
        description="Date and time of next scheduled execution"
    )
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False),
        description="When the auto order was created"
    )
    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        sa_column=Column(DateTime, nullable=False, onupdate=datetime.utcnow),
        description="When the auto order was last updated"
    )
    
    # SQLModel relationships
    if not TYPE_CHECKING:
        user: "User" = Relationship(back_populates="auto_orders")
    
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