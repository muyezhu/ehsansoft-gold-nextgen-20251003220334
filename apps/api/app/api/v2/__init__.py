"""
API v2 package for MelliGold NextGen.

This package contains the v2 API endpoints and schemas.
The v2 API maintains compatibility with v1 while allowing for future breaking changes.
"""

from fastapi import APIRouter, Depends, FastAPI, Request, Response

# Import v1 router for re-exporting endpoints
from app.api.v1 import router as v1_router
from app.core.feature_flags import FeatureFlag, is_feature_enabled

# Create v2 router
router = APIRouter()


def is_v2_enabled():
    """Check if v2 API is enabled using the feature flag system."""
    return is_feature_enabled(FeatureFlag.API_V2)


def setup_v2_router(app: FastAPI) -> None:
    """
    Set up the v2 API router.
    
    Initially, this re-exports the v1 API endpoints, but it will allow for
    future breaking changes while maintaining backward compatibility.
    
    Args:
        app: FastAPI application instance
    """
    # Check if v2 API is enabled via feature flag
    if not is_v2_enabled():
        # Add a placeholder endpoint that returns a message that v2 is not yet available
        @app.get("/api/v2", include_in_schema=False)
        async def v2_not_available():
            return {
                "message": "API v2 is not yet available",
                "version": "v1",
                "status": "Use /api/v1 endpoints instead"
            }
        return
    
    # Include v1 endpoints with v2 prefix
    app.include_router(v1_router, prefix="/api/v2")
    
    # Add v2-specific endpoints here
    app.include_router(router, prefix="/api/v2")
    
    # Add a version endpoint to confirm v2 is available
    @app.get("/api/v2/version", tags=["System"])
    async def version():
        return {
            "version": "v2",
            "status": "available",
            "compatibility": "v1"
        } 