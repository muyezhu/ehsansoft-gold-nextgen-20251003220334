from __future__ import annotations

from pathlib import Path
from typing import Any, Optional, Union, List
import os
import sys

from pydantic import (
    AnyHttpUrl,
    EmailStr,
    HttpUrl,
    PostgresDsn,
    RedisDsn,
    validator,
    Field,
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
    SECRET_KEY: str = (
        "qwtqwubYA0pN1GMmKsFKHMw_WCbboJvdTAgM9Fq-UyM"  # Default for local development
    )
    DEBUG: bool = True  # Default to true for local development
    AUTH_TOKEN_LIFETIME_SECONDS: int = 3600
    SERVER_HOST: AnyHttpUrl = "http://localhost:8000"  # type:ignore
    SENTRY_DSN: Optional[HttpUrl] = None
    PAGINATION_PER_PAGE: int = 20

    # Redis configuration
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: Optional[str] = None
    REDIS_URL: RedisDsn = "redis://localhost"  # Default for local development

    # Database configuration
    DATABASE_URI: PostgresDsn = (
        "postgresql+psycopg://postgres:102030@localhost:5432/gold-nextgen"  # Default for local development
    )
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    DB_ECHO: bool = False
    DB_SSL_MODE: Optional[str] = None

    # JWT configuration for token authentication
    JWT_SECRET_KEY: str = (
        "09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7"  # Default for local development
    )
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # Price feed configuration
    PRIMARY_PRICE_API_URL: Optional[str] = "https://api.metals.dev/v1/spot"
    PRIMARY_PRICE_API_KEY: Optional[str] = os.environ.get("PRIMARY_PRICE_API_KEY", "")
    SECONDARY_PRICE_API_URL: Optional[str] = "https://api.goldapi.io/api/XAU/USD"
    SECONDARY_PRICE_API_KEY: Optional[str] = os.environ.get(
        "SECONDARY_PRICE_API_KEY", ""
    )
    TERTIARY_PRICE_API_URL: Optional[str] = "https://api.metalpriceapi.com/v1/latest"
    TERTIARY_PRICE_API_KEY: Optional[str] = os.environ.get("TERTIARY_PRICE_API_KEY", "")

    # Banking API configuration for real transfers
    BANK_TRANSFER_API_URL: Optional[str] = os.environ.get("BANK_TRANSFER_API_URL", "")
    BANK_TRANSFER_API_KEY: Optional[str] = os.environ.get("BANK_TRANSFER_API_KEY", "")

    BACKEND_CORS_ORIGINS: List[AnyHttpUrl] = [
        "http://localhost:3000"
    ]  # Default for local development

    @validator("BACKEND_CORS_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> Union[List[str], str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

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

    FIRST_SUPERUSER_EMAIL: EmailStr = (
        "admin@example.com"  # Default for local development
    )
    FIRST_SUPERUSER_PASSWORD: str = "password"  # Default for local development

    # Auth0 settings
    AUTH0_DOMAIN: str = Field(env="AUTH0_DOMAIN", default="melligold-dev.auth0.com")
    AUTH0_API_AUDIENCE: str = Field(
        env="AUTH0_API_AUDIENCE", default="https://api.melligold.com"
    )
    AUTH0_CLIENT_ID: str = Field(env="AUTH0_CLIENT_ID")
    AUTH0_CLIENT_SECRET: str = Field(env="AUTH0_CLIENT_SECRET")
    FRONTEND_URL: str = Field(env="FRONTEND_URL", default="http://localhost:3000")

    # SumSub KYC integration
    SUMSUB_API_URL: str = os.getenv("SUMSUB_API_URL", "https://api.sumsub.com")
    SUMSUB_APP_TOKEN: str = os.getenv("SUMSUB_APP_TOKEN", "")
    SUMSUB_SECRET_KEY: str = os.getenv("SUMSUB_SECRET_KEY", "")
    SUMSUB_WEBHOOK_SECRET: str = os.getenv("SUMSUB_WEBHOOK_SECRET", "")
    SUMSUB_TIMEOUT: int = int(os.getenv("SUMSUB_TIMEOUT", "30"))  # Added SumSub timeout

    # Add encryption settings
    ENCRYPTION_KEY = os.environ.get(
        "ENCRYPTION_KEY", "default-dev-key-please-change-in-production"
    )
    if not ENCRYPTION_KEY and ENVIRONMENT == "production":
        raise ValueError(
            "ENCRYPTION_KEY environment variable must be set in production"
        )

    # Encryption settings
    ENCRYPTION_KEY: str = ENCRYPTION_KEY
    ENCRYPTION_KEY_ROTATION_DAYS: int = int(
        os.environ.get("ENCRYPTION_KEY_ROTATION_DAYS", "90")
    )

    # KYC document upload directory
    KYC_UPLOAD_DIR: str = "temp_kyc_uploads"  # Default local directory
    # S3 settings
    AWS_ACCESS_KEY_ID: Optional[str] = None
    AWS_SECRET_ACCESS_KEY: Optional[str] = None
    AWS_S3_BUCKET_NAME: Optional[str] = None
    AWS_S3_REGION: Optional[str] = None
    S3_KYC_DOCUMENTS_PREFIX: str = "kyc-documents/"

    class Config:
        env_file = ".env"
        case_sensitive = True

    def validate_production_secrets(self) -> None:
        """
        Validate that no default/placeholder secrets are used in production.
        Will abort the application startup if any secret equals its default value.
        """
        if self.ENVIRONMENT != Environment.prod:
            return

        default_secrets = {
            "SECRET_KEY": "qwtqwubYA0pN1GMmKsFKHMw_WCbboJvdTAgM9Fq-UyM",
            "JWT_SECRET_KEY": "09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7",
            "ENCRYPTION_KEY": "default-dev-key-please-change-in-production",
            "AUTH0_CLIENT_ID": "YOUR_CLIENT_ID",
            "AUTH0_CLIENT_SECRET": "YOUR_CLIENT_SECRET",
            "REDIS_PASSWORD": None,  # Should not be None in production
            "PRIMARY_PRICE_API_KEY": "",
            "SECONDARY_PRICE_API_KEY": "",
            "TERTIARY_PRICE_API_KEY": "",
            "SUMSUB_APP_TOKEN": "",
            "SUMSUB_SECRET_KEY": "",
            "SUMSUB_WEBHOOK_SECRET": "",
            "AWS_ACCESS_KEY_ID": None,
            "AWS_SECRET_ACCESS_KEY": None,
            "AWS_S3_BUCKET_NAME": None,
            "AWS_S3_REGION": None,
            # SUMSUB_TIMEOUT is not a secret, has a default, so not included in critical secret check.
        }

        errors = []
        for key, default_value in default_secrets.items():
            current_value = getattr(self, key)
            if current_value == default_value:
                errors.append(f"Production environment using default value for {key}")

        if errors:
            error_message = "CRITICAL SECURITY ERROR: Cannot start in production mode with default secrets\n"
            error_message += "\n".join(f"- {err}" for err in errors)
            error_message += "\nPlease configure secure values for these settings in your environment variables or .env file."
            print(error_message, file=sys.stderr)
            sys.exit(1)


settings = Settings()

# Validate production secrets on application startup
settings.validate_production_secrets()
