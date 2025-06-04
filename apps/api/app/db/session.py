"""
Database session setup and utilities.
Provides SQLModel session functionality for FastAPI.
"""
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# Create the engine
engine = create_async_engine(
    str(settings.DATABASE_URI),
    echo=settings.DEBUG,
    future=True,
    pool_size=settings.DB_POOL_SIZE,
    max_overflow=settings.DB_MAX_OVERFLOW,
    pool_pre_ping=True,
)

# Create async session factory
async_session_factory = sessionmaker(
    engine, 
    class_=AsyncSession, 
    expire_on_commit=False
)


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """
    Dependency for getting an async database session.
    Yields a session and ensures proper cleanup after use.
    """
    async with async_session_factory() as session:
        try:
            # Provide the session to the caller
            yield session
            # If no exception, commit the transaction
            await session.commit()
        except Exception:
            # Roll back on error and re-raise
            await session.rollback()
            raise
