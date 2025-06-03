import math
from typing import List, Optional
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field as PydanticField
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.user import User
from app.services.auth import require_admin # Use existing admin dependency
from app.database.session import get_db

# Pydantic Models for API responses
class AdminUserListItemResponse(BaseModel):
    id: int
    email: Optional[str] = None
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    is_active: bool
    is_verified: bool
    has_completed_kyc: bool
    kyc_level: int
    is_superuser: bool
    created_at: datetime
    last_login: Optional[datetime] = None

    class Config:
        orm_mode = True
        json_encoders = {
            # Ensure datetimes are ISO format strings
            datetime: lambda dt: dt.replace(tzinfo=timezone.utc).isoformat() if dt and dt.tzinfo is None else dt.isoformat() if dt else None
        }

class AdminUserListResponse(BaseModel):
    users: List[AdminUserListItemResponse]
    total_count: int
    current_page: int
    page_size: int
    total_pages: int

router = APIRouter(
    prefix="/admin/users", # Full prefix defined here
    tags=["Admin - User Management"],
    dependencies=[Depends(require_admin)]
)

@router.get("", response_model=AdminUserListResponse)
async def list_all_users(
    db: AsyncSession = Depends(get_db),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Users per page"),
    email: Optional[str] = Query(None, description="Filter by email (case-insensitive contains)"),
    phone_number: Optional[str] = Query(None, description="Filter by phone number (case-insensitive contains)"),
    full_name: Optional[str] = Query(None, description="Filter by full name (case-insensitive contains)"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    is_verified: Optional[bool] = Query(None, description="Filter by verification status (general)"),
    has_completed_kyc: Optional[bool] = Query(None, description="Filter by KYC completion status")
    # admin_user: User = Depends(require_admin) # Router-level dependency
):
    """
    Retrieve a paginated list of all users with optional filters.
    Accessible only by administrators.
    """

    select_stmt = select(User)
    count_stmt = select(func.count(User.id)) # Count over the primary key

    # Apply filters
    if email:
        select_stmt = select_stmt.where(User.email.ilike(f"%{email}%"))
        count_stmt = count_stmt.where(User.email.ilike(f"%{email}%"))
    if phone_number:
        select_stmt = select_stmt.where(User.phone_number.ilike(f"%{phone_number}%"))
        count_stmt = count_stmt.where(User.phone_number.ilike(f"%{phone_number}%"))
    if full_name:
        select_stmt = select_stmt.where(User.full_name.ilike(f"%{full_name}%"))
        count_stmt = count_stmt.where(User.full_name.ilike(f"%{full_name}%"))
    if is_active is not None:
        select_stmt = select_stmt.where(User.is_active == is_active)
        count_stmt = count_stmt.where(User.is_active == is_active)
    if is_verified is not None: # User.is_verified refers to general verification (e.g. email/phone)
        select_stmt = select_stmt.where(User.is_verified == is_verified)
        count_stmt = count_stmt.where(User.is_verified == is_verified)
    if has_completed_kyc is not None: # User.has_completed_kyc
        select_stmt = select_stmt.where(User.has_completed_kyc == has_completed_kyc)
        count_stmt = count_stmt.where(User.has_completed_kyc == has_completed_kyc)

    # Get total count
    total_count_result = await db.execute(count_stmt)
    total_count = total_count_result.scalar_one_or(0)

    # Apply ordering and pagination to the select statement
    select_stmt = select_stmt.order_by(User.created_at.desc())
    offset = (page - 1) * page_size
    select_stmt = select_stmt.offset(offset).limit(page_size)

    result = await db.execute(select_stmt)
    db_users = result.scalars().all()

    # Map to Pydantic response model (no need to map one-by-one if model fields match)
    # Pydantic's orm_mode will handle it.
    # users_response = [AdminUserListItemResponse.from_orm(user) for user in db_users]

    total_pages = math.ceil(total_count / page_size) if total_count > 0 else 0

    return AdminUserListResponse(
        users=[AdminUserListItemResponse.from_orm(user) for user in db_users], # Direct mapping
        total_count=total_count,
        current_page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
 main
