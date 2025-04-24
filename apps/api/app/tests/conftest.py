"""
Pytest configuration and fixtures for API testing.
"""

import os
import asyncio
import pytest
from typing import AsyncGenerator, Dict, Any, Generator
from fastapi import FastAPI
from httpx import AsyncClient
from tortoise.contrib.test import finalizer, initializer

from app.main import get_application
from app.core.config import settings


# Overriding settings for test environment
settings.ENVIRONMENT = "test"
settings.TESTING = True
settings.DATABASE_URL = "sqlite://:memory:"
settings.DEBUG = True

# Initialize in-memory database for testing
models_modules = ["app.models"]


@pytest.fixture(scope="session")
def event_loop() -> Generator:
    """
    Create an event loop for pytest-asyncio.
    """
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="function", autouse=True)
async def initialize_db() -> AsyncGenerator:
    """
    Initialize a fresh database for each test, then tear it down after.
    """
    initializer(models_modules, db_url=settings.DATABASE_URL, app_label="app")
    yield
    await asyncio.sleep(0.1)  # Allow pending DB operations to complete
    finalizer()


@pytest.fixture(scope="function")
async def app() -> FastAPI:
    """
    Create a FastAPI application for testing.
    """
    app = get_application()
    return app


@pytest.fixture(scope="function")
async def client(app: FastAPI) -> AsyncGenerator:
    """
    Create an async test client for the FastAPI application.
    """
    async with AsyncClient(app=app, base_url="http://test") as client:
        yield client


@pytest.fixture(scope="function")
async def auth_headers() -> Dict[str, str]:
    """
    Create authentication headers with a JWT token for testing secured endpoints.
    This uses a mocked token for testing purposes.
    """
    # In a real test environment, you might have a test Auth0 tenant
    # or mock the token validation. For simplicity, we'll use a simple approach.
    return {"Authorization": f"Bearer mock_token_for_testing"}


@pytest.fixture(scope="function")
def mock_user_id() -> str:
    """
    Return a mock user ID for testing.
    """
    return "00000000-0000-0000-0000-000000000000"


@pytest.fixture(scope="function")
async def mock_auth0_token(client: AsyncClient) -> Dict[str, Any]:
    """
    Create a mock Auth0 token response.
    """
    return {
        "access_token": "mock_access_token",
        "id_token": "mock_id_token",
        "token_type": "Bearer",
        "expires_in": 86400,
        "refresh_token": "mock_refresh_token"
    }


@pytest.fixture(scope="function")
def mock_auth0_payload() -> Dict[str, Any]:
    """
    Mock JWT payload for Auth0 token.
    """
    return {
        "iss": f"https://{settings.AUTH0_DOMAIN}/",
        "sub": "auth0|123456789",
        "aud": settings.AUTH0_API_AUDIENCE,
        "iat": 1623456789,
        "exp": 9999999999,  # Far future
        "azp": settings.AUTH0_CLIENT_ID,
        "scope": "openid profile email",
        "email": "test@example.com",
        "name": "Test User",
        "email_verified": True
    }


# Mocking Auth0 dependency for testing secured endpoints
@pytest.fixture(scope="function")
async def mock_auth_dependency(mock_user_id: str) -> Dict[str, Any]:
    """
    Mock the Auth0 dependency to return a user without calling Auth0.
    """
    return {
        "id": mock_user_id,
        "email": "test@example.com",
        "name": "Test User",
        "is_active": True,
        "is_verified": True,
        "permissions": ["openid", "profile", "email"]
    } 