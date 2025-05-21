"""
Pagination utilities for API endpoints.

This module provides standardized pagination classes and functions
for consistent pagination across all API list endpoints.
Supports both cursor-based and offset-based pagination.
"""
from __future__ import annotations

from typing import Any, Dict, Generic, List, Optional, Sequence, Type, TypeVar, Union
from datetime import datetime
import base64
import json
from dataclasses import dataclass

from fastapi import Query, Depends, Request
from pydantic import BaseModel, Field, create_model
from pydantic.generics import GenericModel
from sqlalchemy import select, func, Column, desc, asc
from sqlalchemy.orm import Query as SAQuery, DeclarativeMeta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import Select

from app.core.config import settings

# Type variables for generics
T = TypeVar("T", bound=BaseModel)
ModelType = TypeVar("ModelType")

# Constants
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100


class PaginationParams(BaseModel):
    """Base pagination parameters."""
    limit: int = Field(DEFAULT_PAGE_SIZE, ge=1, le=MAX_PAGE_SIZE, description="Number of items per page (max 100)")
    

class OffsetPaginationParams(PaginationParams):
    """Offset-based pagination parameters."""
    offset: int = Field(0, ge=0, description="Offset for pagination")
    page: Optional[int] = Field(None, ge=1, description="Page number (overrides offset if provided)")


class CursorPaginationParams(PaginationParams):
    """Cursor-based pagination parameters."""
    cursor: Optional[str] = Field(None, description="Cursor for pagination")
    direction: str = Field("next", description="Pagination direction (next or previous)")


class PaginationMeta(BaseModel):
    """Pagination metadata for response."""
    total: int
    limit: int
    has_more: bool
    

class OffsetPaginationMeta(PaginationMeta):
    """Offset-based pagination metadata."""
    offset: int
    page: int
    total_pages: int


class CursorPaginationMeta(PaginationMeta):
    """Cursor-based pagination metadata."""
    next_cursor: Optional[str] = None
    prev_cursor: Optional[str] = None


class PaginatedResponse(GenericModel, Generic[T]):
    """Generic paginated response with items and pagination metadata."""
    items: List[T]
    pagination: Union[OffsetPaginationMeta, CursorPaginationMeta]


@dataclass
class CursorData:
    """Internal cursor data structure."""
    field: str
    value: Any
    is_date: bool = False

    @classmethod
    def decode(cls, cursor: str) -> CursorData:
        """Decode a cursor string into a CursorData object."""
        try:
            decoded = base64.b64decode(cursor.encode()).decode()
            data = json.loads(decoded)
            return cls(
                field=data["field"],
                value=data["value"],
                is_date=data.get("is_date", False)
            )
        except Exception:
            # Return a default cursor if decoding fails
            return cls(field="id", value=0)

    def encode(self) -> str:
        """Encode a CursorData object into a cursor string."""
        data = {
            "field": self.field,
            "value": self.value,
            "is_date": self.is_date
        }
        encoded = json.dumps(data).encode()
        return base64.b64encode(encoded).decode()


async def paginate_with_cursor(
    db: AsyncSession,
    query: Select,
    params: CursorPaginationParams,
    model: Type[ModelType],
    cursor_field: str = "id"
) -> Dict[str, Any]:
    """
    Paginate a query using cursor-based pagination.
    
    Args:
        db: Database session
        query: SQLAlchemy select query
        params: Cursor pagination parameters
        model: SQLAlchemy model
        cursor_field: Field to use for cursor (default: "id")
        
    Returns:
        Dictionary with items and pagination metadata
    """
    limit = params.limit
    cursor = params.cursor
    direction = params.direction
    
    # Get the cursor field
    field = getattr(model, cursor_field)
    is_date = isinstance(field.type, datetime)
    
    # Apply cursor filter if provided
    if cursor:
        cursor_data = CursorData.decode(cursor)
        if cursor_data.field == cursor_field:
            value = cursor_data.value
            if cursor_data.is_date:
                value = datetime.fromisoformat(value)
                
            if direction == "next":
                query = query.where(field > value)
            else:
                query = query.where(field < value)
    
    # Apply sorting
    if direction == "next":
        query = query.order_by(asc(field))
    else:
        query = query.order_by(desc(field))
    
    # Apply limit + 1 to check if there are more items
    query = query.limit(limit + 1)
    
    # Execute query
    result = await db.execute(query)
    items = result.unique().scalars().all()
    
    # Check if there are more items
    has_more = len(items) > limit
    if has_more:
        items = items[:limit]
    
    # Create next/prev cursors
    next_cursor = None
    prev_cursor = None
    
    if items and has_more:
        # Get the last item value for the next cursor
        last_item = items[-1]
        last_value = getattr(last_item, cursor_field)
        if isinstance(last_value, datetime):
            last_value = last_value.isoformat()
        
        next_cursor = CursorData(
            field=cursor_field,
            value=last_value,
            is_date=is_date
        ).encode()
    
    if items and cursor:
        # Get the first item value for the prev cursor
        first_item = items[0]
        first_value = getattr(first_item, cursor_field)
        if isinstance(first_value, datetime):
            first_value = first_value.isoformat()
        
        prev_cursor = CursorData(
            field=cursor_field,
            value=first_value,
            is_date=is_date
        ).encode()
    
    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    count_result = await db.execute(count_query)
    total = count_result.scalar_one()
    
    # Return items and pagination data
    return {
        "items": items,
        "pagination": CursorPaginationMeta(
            total=total,
            limit=limit,
            has_more=has_more,
            next_cursor=next_cursor,
            prev_cursor=prev_cursor
        )
    }


async def paginate_with_offset(
    db: AsyncSession,
    query: Select,
    params: OffsetPaginationParams,
    count_query: Optional[Select] = None
) -> Dict[str, Any]:
    """
    Paginate a query using offset-based pagination.
    
    Args:
        db: Database session
        query: SQLAlchemy select query
        params: Offset pagination parameters
        count_query: Optional custom count query
        
    Returns:
        Dictionary with items and pagination metadata
    """
    limit = params.limit
    offset = params.offset
    page = params.page or 1
    
    # Calculate offset from page if provided
    if page > 1:
        offset = (page - 1) * limit
    
    # Get total count
    if count_query is None:
        count_query = select(func.count()).select_from(query.subquery())
    
    count_result = await db.execute(count_query)
    total = count_result.scalar_one()
    
    # Calculate total pages
    total_pages = (total + limit - 1) // limit  # Ceiling division
    
    # Apply pagination
    query = query.offset(offset).limit(limit)
    
    # Execute query
    result = await db.execute(query)
    items = result.unique().scalars().all()
    
    # Return items and pagination data
    return {
        "items": items,
        "pagination": OffsetPaginationMeta(
            total=total,
            limit=limit,
            offset=offset,
            page=page,
            total_pages=total_pages,
            has_more=(offset + limit) < total
        )
    }


def create_paginated_response_model(item_model: Type[T]) -> Type[PaginatedResponse[T]]:
    """Create a paginated response model with specific item type."""
    return create_model(
        f"Paginated{item_model.__name__}Response",
        items=(List[item_model], ...),
        pagination=(Union[OffsetPaginationMeta, CursorPaginationMeta], ...),
        __base__=PaginatedResponse[item_model]
    )


def get_pagination_params(
    limit: int = Query(DEFAULT_PAGE_SIZE, ge=1, le=MAX_PAGE_SIZE, description="Number of items per page (max 100)"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    page: Optional[int] = Query(None, ge=1, description="Page number (overrides offset if provided)")
) -> OffsetPaginationParams:
    """Dependency for getting pagination parameters."""
    return OffsetPaginationParams(limit=limit, offset=offset, page=page)


def get_cursor_pagination_params(
    limit: int = Query(DEFAULT_PAGE_SIZE, ge=1, le=MAX_PAGE_SIZE, description="Number of items per page (max 100)"),
    cursor: Optional[str] = Query(None, description="Cursor for pagination"),
    direction: str = Query("next", description="Pagination direction (next or previous)")
) -> CursorPaginationParams:
    """Dependency for getting cursor pagination parameters."""
    return CursorPaginationParams(limit=limit, cursor=cursor, direction=direction)
