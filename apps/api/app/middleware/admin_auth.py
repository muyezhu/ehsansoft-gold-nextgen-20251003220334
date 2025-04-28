"""
Middleware for enforcing admin authentication on admin routes.

This middleware ensures that all routes under the /admin/ path prefix
require admin authentication, even if the route handler forgot to include
the admin dependency.
"""
from typing import Callable, Optional
from fastapi import Request, Response, HTTPException, status
from fastapi.responses import JSONResponse
from app.auth.auth0 import verify_token
from app.services.permissions import PermissionService
import re


class AdminAuthMiddleware:
    """Middleware to enforce admin authentication on admin routes."""
    
    def __init__(
        self,
        app,
        admin_path_pattern: str = r"^/api/v[0-9]+/admin/.*$",
        permission_service: Optional[PermissionService] = None,
    ):
        """
        Initialize the middleware.
        
        Args:
            app: The ASGI app
            admin_path_pattern: Regex pattern to match admin routes
            permission_service: Optional service for checking permissions
        """
        self.app = app
        self.admin_path_pattern = re.compile(admin_path_pattern)
        self._permission_service = permission_service
    
    async def get_permission_service(self):
        """Get or create a permission service instance."""
        if not self._permission_service:
            self._permission_service = PermissionService()
        return self._permission_service
    
    async def __call__(self, scope, receive, send):
        """Process the request, checking admin permissions for admin routes."""
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        
        # Create a request object
        request = Request(scope=scope, receive=receive)
        
        # Check if the path matches the admin pattern
        is_admin_route = bool(self.admin_path_pattern.match(request.url.path))
        
        if not is_admin_route:
            # Not an admin route, just pass through
            await self.app(scope, receive, send)
            return
        
        # Check for authorization header
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            response = JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={"detail": "Authentication required for admin access"}
            )
            await response(scope, receive, send)
            return
        
        # Extract and verify token
        token = auth_header.split("Bearer ")[1]
        try:
            payload = await verify_token(token)
            
            # Check if user has admin role or permission
            user_id = payload.get("sub")
            
            # Get permission service
            permission_service = await self.get_permission_service()
            
            # Check admin permission
            has_admin_permission = await permission_service.has_permission(
                user_id, "admin:access"
            )
            
            if not has_admin_permission:
                # Also check for admin role directly in token
                roles = payload.get("permissions", [])
                if "admin" not in roles:
                    response = JSONResponse(
                        status_code=status.HTTP_403_FORBIDDEN,
                        content={"detail": "Admin privileges required"}
                    )
                    await response(scope, receive, send)
                    return
            
            # User is authenticated and has admin permission, proceed
            await self.app(scope, receive, send)
            return
            
        except Exception as e:
            # Token verification failed
            response = JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={"detail": f"Invalid authentication token: {str(e)}"}
            )
            await response(scope, receive, send)
            return 