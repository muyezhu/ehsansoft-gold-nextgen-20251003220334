"""
Base class for SQLAlchemy models.

This module defines a declarative base class for all SQLAlchemy models.
"""
from typing import Any

from sqlalchemy.ext.declarative import as_declarative, declared_attr


@as_declarative()
class Base:
    """
    Base class for all database models.
    
    Provides common functionality like automatic table naming and equality comparison.
    """
    # Generate __tablename__ automatically based on class name
    @declared_attr
    def __tablename__(cls) -> str:
        """Generate table name automatically from class name."""
        return cls.__name__.lower()
    
    # Common columns can be defined here
    id: Any
    
    def __eq__(self, other: Any) -> bool:
        """Compare models by id."""
        if isinstance(other, Base):
            return self.id == other.id
        return False
        
    def __hash__(self) -> int:
        """Hash models by id."""
        return hash(self.id) 