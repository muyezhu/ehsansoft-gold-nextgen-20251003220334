"""
Configuration settings for the MelliGold NextGen API.
Loads settings from environment variables with sensible defaults.
"""
import os
from typing import List, Union, Optional
from pydantic import BaseSettings, AnyHttpUrl, validator, Field


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # API settings
    API_V1_PREFIX: str = "/api/v1"
    PROJECT_NAME: str = "MelliGold NextGen API"
    DEBUG: bool = False
    VERSION: str = "0.1.0"
    
    # CORS settings
    BACKEND_CORS_ORIGINS: List[AnyHttpUrl] = []
    
    @validator("BACKEND_CORS_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> Union[List[str], str]:
        """Parse CORS origins from environment variable."""
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)
    
    # Database settings
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/melligold"
    
    # JWT settings
    JWT_SECRET: str = "secret-key-for-jwt-please-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Redis settings
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: Optional[str] = None
    REDIS_MAX_CONNECTIONS: int = 10
    
    # Rate limiting settings
    RATE_LIMIT_PER_MINUTE: int = Field(60, env="RATE_LIMIT_PER_MINUTE")
    RATE_LIMIT_PER_HOUR: int = Field(1000, env="RATE_LIMIT_PER_HOUR")
    RATE_LIMIT_PER_DAY: int = Field(10000, env="RATE_LIMIT_PER_DAY")
    RATE_LIMIT_BURST: int = Field(10, env="RATE_LIMIT_BURST")
    RATE_LIMIT_TRUSTED_IPS: List[str] = []
    
    @validator("RATE_LIMIT_TRUSTED_IPS", pre=True)
    def assemble_trusted_ips(cls, v: Union[str, List[str]]) -> List[str]:
        """Parse trusted IPs from environment variable."""
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, list):
            return v
        return []
    
    # Security settings
    ALLOW_CREDENTIALS: bool = True
    ALLOW_METHODS: List[str] = ["*"]
    ALLOW_HEADERS: List[str] = ["*"]
    
    # Integration settings
    ENABLE_SWAGGER: bool = True
    ENABLE_METRICS: bool = True
    
    class Config:
        """Pydantic configuration."""
        case_sensitive = True
        env_file = ".env"


# Create global settings instance
settings = Settings()


# ==============================================================================
# API Key Management for External Services
# ==============================================================================
# API keys for external services (like financial data providers, payment gateways, etc.)
# should be defined here as environment variables.
# Example:
# FINANCIAL_DATA_API_KEY: str = os.getenv("FINANCIAL_DATA_API_KEY", "your_default_key_if_any")
#
# These keys would then be imported and used by the respective service clients,
# for example, in app.ext_services.price_feed.PriceFeedClient.
# Ensure that sensitive keys are not hardcoded and are managed securely,
# preferably through environment variables or a secrets management system.