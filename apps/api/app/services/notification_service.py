"""Notification service helpers backed by the SQLAlchemy models."""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Dict, Optional, Union

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_factory
from app.models.notification import Notification, NotificationPriority, NotificationType

logger = logging.getLogger(__name__)

_TYPE_ALIASES = {
    "info": NotificationType.SYSTEM,
    "system": NotificationType.SYSTEM,
    "notification": NotificationType.SYSTEM,
    "security": NotificationType.SECURITY,
    "kyc": NotificationType.KYC,
    "kyc_status": NotificationType.KYC,
    "transaction": NotificationType.TRANSACTION,
    "order": NotificationType.TRANSACTION,
    "marketing": NotificationType.MARKETING,
    "admin": NotificationType.ADMIN,
    "news": NotificationType.NEWS,
    "price": NotificationType.PRICE_ALERT,
    "price_alert": NotificationType.PRICE_ALERT,
}

_PRIORITY_ALIASES = {
    "low": NotificationPriority.LOW,
    "normal": NotificationPriority.MEDIUM,
    "medium": NotificationPriority.MEDIUM,
    "high": NotificationPriority.HIGH,
    "urgent": NotificationPriority.URGENT,
}


def _coerce_notification_type(value: Union[str, NotificationType, None]) -> NotificationType:
    if isinstance(value, NotificationType):
        return value
    if isinstance(value, str):
        key = value.strip().lower()
        if key in _TYPE_ALIASES:
            return _TYPE_ALIASES[key]
        try:
            return NotificationType(key)
        except ValueError:
            logger.warning("Unknown notification type '%s', defaulting to system", value)
    return NotificationType.SYSTEM


def _coerce_notification_priority(value: Union[str, NotificationPriority, None]) -> NotificationPriority:
    if isinstance(value, NotificationPriority):
        return value
    if isinstance(value, str):
        key = value.strip().lower()
        if key in _PRIORITY_ALIASES:
            return _PRIORITY_ALIASES[key]
        try:
            return NotificationPriority(key)
        except ValueError:
            logger.warning("Unknown notification priority '%s', defaulting to medium", value)
    return NotificationPriority.MEDIUM


def _coerce_user_id(user_id: Union[int, str]) -> int:
    if isinstance(user_id, int):
        return user_id
    if isinstance(user_id, str):
        try:
            return int(user_id)
        except ValueError as exc:
            raise ValueError("user_id must be an integer") from exc
    raise TypeError("user_id must be an integer or string representation of an integer")


async def _persist_notification(
    session: AsyncSession,
    *,
    user_id: Union[int, str],
    title: str,
    message: str,
    type_: Union[str, NotificationType, None],
    priority: Union[str, NotificationPriority, None],
    reference_id: Optional[str],
    reference_type: Optional[str],
    metadata: Optional[Dict[str, Any]],
    expire_at: Optional[datetime],
    commit: bool,
) -> Notification:
    notification = Notification(
        user_id=_coerce_user_id(user_id),
        title=title,
        content=message,
        type=_coerce_notification_type(type_),
        priority=_coerce_notification_priority(priority),
        reference_id=reference_id,
        reference_type=reference_type,
        metadata=metadata,
        expire_at=expire_at,
    )

    session.add(notification)
    await session.flush()
    await session.refresh(notification)

    if commit:
        await session.commit()

    return notification


async def create_notification(
    *,
    user_id: Union[int, str],
    title: str,
    message: str,
    type: Union[str, NotificationType, None] = NotificationType.SYSTEM,
    priority: Union[str, NotificationPriority, None] = NotificationPriority.MEDIUM,
    reference_id: Optional[str] = None,
    reference_type: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None,
    expire_at: Optional[datetime] = None,
    db: Optional[AsyncSession] = None,
    commit: bool = True,
) -> Notification:
    """Create and persist a notification record."""
    owns_session = db is None

    if owns_session:
        async with async_session_factory() as session:
            try:
                notification = await _persist_notification(
                    session,
                    user_id=user_id,
                    title=title,
                    message=message,
                    type_=type,
                    priority=priority,
                    reference_id=reference_id,
                    reference_type=reference_type,
                    metadata=metadata,
                    expire_at=expire_at,
                    commit=True,
                )
            except Exception:
                await session.rollback()
                logger.exception("Failed to create notification for user %s", user_id)
                raise
            return notification

    notification = await _persist_notification(
        db,
        user_id=user_id,
        title=title,
        message=message,
        type_=type,
        priority=priority,
        reference_id=reference_id,
        reference_type=reference_type,
        metadata=metadata,
        expire_at=expire_at,
        commit=commit,
    )

    return notification
