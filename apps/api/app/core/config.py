from __future__ import annotations

from pathlib import Path
from typing import Any, Optional, Union, List

from pydantic import (
    AnyHttpUrl,
    EmailStr,
    HttpUrl,
    PostgresDsn,
    RedisDsn,
    validator,
)
from pydantic_settings import BaseSettings

try:
    from enum import StrEnum
except ImportError:
    from enum import Enum

    class StrEnum(str, Enum):
        pass


class Environment(StrEnum):
    dev = "dev"
    prod = "prod"

class Paths:
    # api
    ROOT_DIR: Path = Path(__file__).parent.parent.parent
    BASE_DIR: Path = ROOT_DIR / "app"
    EMAIL_TEMPLATES_DIR: Path = BASE_DIR / "emails"
    LOGIN_PATH: str = "/auth/login"


class Settings(BaseSettings):
    @property
    def PATHS(self) -> Paths:
        return Paths()

    ENVIRONMENT: Environment = "dev"
    VERSION: str = "0.1.0"
    DOCS_URL: Optional[str] = "/docs"
    OPENAPI_URL: Optional[str] = "/openapi.json"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "qwtqwubYA0pN1GMmKsFKHMw_WCbboJvdTAgM9Fq-UyM"  # Default for local development
    DEBUG: bool = True  # Default to true for local development
    AUTH_TOKEN_LIFETIME_SECONDS: int = 3600
    SERVER_HOST: AnyHttpUrl = "http://localhost:8000"  # type:ignore
    SENTRY_DSN: Optional[HttpUrl] = None
    PAGINATION_PER_PAGE: int = 20

    REDIS_URL: RedisDsn = "redis://localhost"  # Default for local development

    BACKEND_CORS_ORIGINS: List[AnyHttpUrl] = ["http://localhost:3000"]  # Default for local development

    @validator("BACKEND_CORS_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> Union[List[str], str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    DATABASE_URI: PostgresDsn = "postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen"  # Default for local development
    
    SES_ACCESS_KEY: Optional[str] = None
    SES_SECRET_KEY: Optional[str] = None
    SES_REGION: Optional[str] = None
    DEFAULT_FROM_EMAIL: EmailStr = "api@example.com"  # Default for local development
    DEFAULT_FROM_NAME: Optional[str] = None
    EMAILS_ENABLED: bool = False

    @validator("EMAILS_ENABLED", pre=True)
    def get_emails_enabled(cls, _: bool, values: dict[str, Any]) -> bool:
        return bool(
            values.get("SMTP_HOST")
            and values.get("SMTP_PORT")
            and values.get("DEFAULT_FROM_EMAIL")
        )

    FIRST_SUPERUSER_EMAIL: EmailStr = "admin@example.com"  # Default for local development
    FIRST_SUPERUSER_PASSWORD: str = "password"  # Default for local development

    class Config:
        env_file = ".env"


settings = Settings()
