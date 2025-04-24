from fastapi import FastAPI
from tortoise.contrib.fastapi import register_tortoise

from app.core.config import settings


# Convert SQLAlchemy URL format to Tortoise format
DB_URL = str(settings.DATABASE_URI).replace('postgresql+psycopg', 'postgres')

TORTOISE_ORM = {
    "connections": {"default": DB_URL},
    "apps": {
        "models": {
            "models": ["app.users.models", "app.models", "aerich.models"],
            "default_connection": "default",
        },
    },
}


def register_db(app: FastAPI) -> None:
    register_tortoise(
        app,
        config=TORTOISE_ORM,
        generate_schemas=False,
        add_exception_handlers=True,
    )
