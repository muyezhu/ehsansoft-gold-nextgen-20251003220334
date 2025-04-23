from saq import Queue
from pydantic.utils import import_string
from tortoise import Tortoise
import os
import asyncio
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List, Optional, Set

from .core.config import settings
from .db.config import TORTOISE_ORM



BACKGROUND_FUNCTIONS = [
    "app.users.tasks.log_user_email",
    "app.services.email.send_email_task",
]
FUNCTIONS = [import_string(bg_func) for bg_func in BACKGROUND_FUNCTIONS]


async def startup(_: dict):
    """
    Binds a connection set to the db object.
    """
    await Tortoise.init(config=TORTOISE_ORM)
    
    

async def shutdown(_: dict):
    """
    Pops the bind on the db object.
    """
    await Tortoise.close_connections()


# Create a FakeQueue for development when Redis is not available
class FakeQueue:
    """A fake queue that doesn't actually enqueue tasks but prints them."""
    
    @classmethod
    def from_url(cls, url: str) -> "FakeQueue":
        return cls()
    
    async def enqueue(self, function_path: str, *args: Any, **kwargs: Any) -> None:
        print(f"[FakeQueue] Would enqueue {function_path} with args={args} kwargs={kwargs}")
        # For development, you can run the function directly if needed
        # func = import_string(function_path)
        # await func(*args, **kwargs)
        return None


# Use FakeQueue for development since Redis is not available
print("Using FakeQueue for development (Redis not available)")
queue = FakeQueue()

settings = {
    "queue": queue,
    "functions": FUNCTIONS,
    "concurrency": 10,
    "startup": startup,
    "shutdown": shutdown,
}

