from fastapi import APIRouter
from .search import router as search_router
from .kyc import router as kyc_router

router = APIRouter()
router.include_router(search_router)
router.include_router(kyc_router) 