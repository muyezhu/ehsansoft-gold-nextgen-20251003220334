from typing import List, Optional, Tuple

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

# Assuming these are the correct paths to your models
from apps.api.app.models.user import User
from apps.api.app.models.user_profile import UserProfile
from apps.api.app.models.wallet import Wallet
from apps.api.app.models.kyc import KYCVerification
from apps.api.app.schemas.admin_user import UserListFilterParams


async def get_users(
    db: AsyncSession, limit: int, offset: int, filter_params: UserListFilterParams
) -> Tuple[List[User], int]:
    """
    Fetches a paginated list of users based on filter parameters.
    """
    query = select(User)
    count_query = select(func.count()).select_from(User)

    if filter_params.email:
        query = query.where(User.email.ilike(f"%{filter_params.email}%"))
        count_query = count_query.where(User.email.ilike(f"%{filter_params.email}%"))

    if filter_params.is_active is not None:
        query = query.where(User.is_active == filter_params.is_active)
        count_query = count_query.where(User.is_active == filter_params.is_active)

    total_count_result = await db.execute(count_query)
    total = total_count_result.scalar_one_or_none() or 0

    query = query.limit(limit).offset(offset).order_by(User.id)
    users_result = await db.execute(query)
    users = list(users_result.scalars().all())

    return users, total


async def get_user_details(db: AsyncSession, user_id: int) -> Optional[User]:
    """
    Fetches a single user by ID with related profile, wallets, and KYC information.
    """
    query = (
        select(User)
        .where(User.id == user_id)
        .options(
            selectinload(User.profile),
            selectinload(User.wallets),
            selectinload(User.kyc_verification),
        )
    )
    result = await db.execute(query)
    return result.scalars().one_or_none()


async def update_user_status(
    db: AsyncSession, user_id: int, is_active: bool
) -> Optional[User]:
    """
    Updates the status of a user.
    """
    user = await db.get(User, user_id)
    if user:
        user.is_active = is_active
        await db.commit()
        await db.refresh(user)
        return user
    return None
