from sqlalchemy.ext.asyncio import AsyncSession
from app.models.notification import Notification, NotificationType

async def create_notification(
    db: AsyncSession,
    user_id: str,
    title: str,
    content: str,
    type: NotificationType,
) -> Notification:
    """
    Creates and saves a user notification.

    Args:
        db: The SQLAlchemy async session.
        user_id: The ID of the user to notify.
        title: The title of the notification.
        content: The content of the notification.
        type: The type of the notification.

    Returns:
        The created notification object.
    """
    notification = Notification(
        user_id=user_id,
        title=title,
        content=content,
        type=type,
    )
    db.add(notification)
    await db.commit()
    await db.refresh(notification)
    return notification