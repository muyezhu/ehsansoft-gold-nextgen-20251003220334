"""
API v1 package for MelliGold NextGen.

This package contains the v1 API endpoints and schemas.
"""

from fastapi import APIRouter
from .search import router as search_router
from .kyc import router as kyc_router

# Create v1 router
router = APIRouter()
router.include_router(search_router)
router.include_router(kyc_router) 