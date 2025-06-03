"""
Admin router package initialization.
"""
from fastapi import APIRouter, Depends
# Assuming 'app' here refers to 'apps.api.app' based on other file paths
# Assuming admin_required is available at this path, similar to main.py
from apps.api.app.core.admin_protection import admin_required
from apps.api.app.routers.admin.data_retention import router as data_retention_router
from apps.api.app.routers.admin.roles import router as roles_router
from apps.api.app.routers.admin.permissions import router as permissions_router
from apps.api.app.routers.admin.kyc import router as kyc_router
from apps.api.app.routers.admin.audit import router as audit_router
from apps.api.app.routers.admin.moderation import router as moderation_router
from apps.api.app.routers.admin.users import router as users_router

# Create admin router
admin_router = APIRouter(
    prefix="/admin",
    dependencies=[Depends(admin_required)] # Apply admin_required to all routes in this router
)

# Include sub-routers
admin_router.include_router(data_retention_router)
admin_router.include_router(roles_router)
admin_router.include_router(permissions_router)
admin_router.include_router(kyc_router)
admin_router.include_router(audit_router)
admin_router.include_router(moderation_router)
admin_router.include_router(users_router) # Include the new users router

__all__ = ["admin_router"] 