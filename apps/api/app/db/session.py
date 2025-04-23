"""
Database connection session
"""
from sqlmodel import Session, create_engine
import logging
from typing import Callable, Iterator

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Database connection URL
DATABASE_URL = "postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen"

# Create SQLAlchemy engine
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    connect_args={"connect_timeout": 10}
)

def get_session() -> Iterator[Session]:
    """
    Get a database session.
    
    Returns:
        Iterator[Session]: Database session
    """
    with Session(engine) as session:
        try:
            yield session
        except Exception as e:
            logger.error(f"Database session error: {str(e)}")
            session.rollback()
            raise
        finally:
            session.close()

# Dependency to use in FastAPI endpoints
def db_session_dependency() -> Callable:
    """
    Return the get_session function as a dependency.
    
    Returns:
        Callable: Function to get a database session
    """
    return get_session 