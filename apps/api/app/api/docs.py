"""
API documentation endpoints.

This module provides endpoints for accessing API documentation,
including the Postman collection and developer resources.
"""
import json
from pathlib import Path
from typing import Dict, Any

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import JSONResponse, FileResponse, RedirectResponse

from app.core.config import settings

# Create router
router = APIRouter(
    prefix="/docs",
    tags=["Documentation"],
)


@router.get("/postman", summary="Get Postman Collection")
async def get_postman_collection() -> FileResponse:
    """
    Get the Postman collection for the API.
    
    Returns:
        FileResponse with the Postman collection JSON file
    """
    # Path to Postman collection
    collection_path = Path(__file__).parent.parent / "docs" / f"melligold_api_v{settings.VERSION}_postman_collection.json"
    
    # Check if file exists
    if not collection_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Postman collection not found. Please run the generation script first."
        )
    
    # Return file for download
    return FileResponse(
        path=str(collection_path),
        filename=f"melligold_api_v{settings.VERSION}_postman_collection.json",
        media_type="application/json"
    )


@router.get("/postman/environment/{env}", summary="Get Postman Environment")
async def get_postman_environment(env: str) -> FileResponse:
    """
    Get a Postman environment configuration.
    
    Args:
        env: Environment name (development, staging, production)
        
    Returns:
        FileResponse with the Postman environment JSON file
    """
    # Validate environment
    if env not in ["development", "staging", "production"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid environment: {env}. Must be one of: development, staging, production"
        )
    
    # Path to environment file
    env_path = Path(__file__).parent.parent / "docs" / f"melligold_api_{env}_environment.json"
    
    # Check if file exists
    if not env_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Postman environment for {env} not found. Please run the generation script first."
        )
    
    # Return file for download
    return FileResponse(
        path=str(env_path),
        filename=f"melligold_api_{env}_environment.json",
        media_type="application/json"
    )


@router.get("/guide", summary="API Developer Guide")
async def get_developer_guide() -> RedirectResponse:
    """
    Redirect to the API developer guide.
    
    Returns:
        RedirectResponse to the ReDoc documentation
    """
    return RedirectResponse(url="/api/redoc")


@router.get("/openapi.json", summary="OpenAPI Specification")
async def get_openapi_spec() -> RedirectResponse:
    """
    Redirect to the OpenAPI specification.
    
    Returns:
        RedirectResponse to the OpenAPI JSON
    """
    return RedirectResponse(url="/api/openapi.json") 