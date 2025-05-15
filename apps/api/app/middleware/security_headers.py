"""
Security headers middleware for FastAPI.

This middleware adds important security headers to all HTTP responses to
protect against various web vulnerabilities.
"""
from typing import Callable, Dict
from fastapi import FastAPI, Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
import logging

logger = logging.getLogger(__name__)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Middleware to add security headers to all responses.
    
    The following headers are added:
    - Content-Security-Policy (CSP)
    - X-Frame-Options
    - X-Content-Type-Options
    - Strict-Transport-Security (HSTS)
    - Referrer-Policy
    - X-XSS-Protection
    - Permissions-Policy
    """
    
    def __init__(
        self,
        app: ASGIApp,
        csp_policy: str = None,
        hsts_max_age: int = 31536000,  # 1 year
        include_subdomains: bool = True,
        preload: bool = False,
        frame_options: str = "DENY",
        content_type_options: str = "nosniff",
        referrer_policy: str = "strict-origin-when-cross-origin",
        xss_protection: str = "1; mode=block",
        permissions_policy: str = "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    ):
        """
        Initialize the middleware.
        
        Args:
            app: The ASGI app
            csp_policy: Content Security Policy (if None, a default is used)
            hsts_max_age: Max age in seconds for HSTS
            include_subdomains: Include subdomains in HSTS
            preload: Add preload directive to HSTS
            frame_options: X-Frame-Options value
            content_type_options: X-Content-Type-Options value
            referrer_policy: Referrer-Policy value
            xss_protection: X-XSS-Protection value
            permissions_policy: Permissions-Policy value
        """
        super().__init__(app)
        
        # Set default CSP if none provided
        if csp_policy is None:
            self.csp_policy = (
                "default-src 'self'; "
                "img-src 'self' data: https:; "
                "script-src 'self'; "
                "style-src 'self' 'unsafe-inline'; "
                "font-src 'self'; "
                "object-src 'none'; "
                "connect-src 'self' https://*.melligold.com; "
                "frame-ancestors 'none'; "
                "form-action 'self'; "
                "base-uri 'self'"
            )
        else:
            self.csp_policy = csp_policy
        
        # Set HSTS header value
        self.hsts_value = f"max-age={hsts_max_age}"
        if include_subdomains:
            self.hsts_value += "; includeSubDomains"
        if preload:
            self.hsts_value += "; preload"
        
        # Set other header values
        self.frame_options = frame_options
        self.content_type_options = content_type_options
        self.referrer_policy = referrer_policy
        self.xss_protection = xss_protection
        self.permissions_policy = permissions_policy
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """
        Process the request and add security headers to the response.
        
        Args:
            request: FastAPI request
            call_next: Next middleware or endpoint handler
            
        Returns:
            Response with security headers added
        """
        # Process the request through the application
        response = await call_next(request)
        
        # Add security headers to the response
        response.headers["Content-Security-Policy"] = self.csp_policy
        response.headers["X-Frame-Options"] = self.frame_options
        response.headers["X-Content-Type-Options"] = self.content_type_options
        response.headers["Strict-Transport-Security"] = self.hsts_value
        response.headers["Referrer-Policy"] = self.referrer_policy
        response.headers["X-XSS-Protection"] = self.xss_protection
        response.headers["Permissions-Policy"] = self.permissions_policy
        
        return response


def add_security_headers_middleware(app: FastAPI) -> None:
    """
    Add the security headers middleware to a FastAPI application.
    
    Args:
        app: FastAPI application instance
    """
    app.add_middleware(SecurityHeadersMiddleware)
    logger.info("Security headers middleware added")


def get_security_headers() -> Dict[str, str]:
    """
    Get a dictionary of security headers for manual use.
    
    This can be used to add security headers to specific responses
    if you don't want to use the middleware for all routes.
    
    Returns:
        Dict[str, str]: Dictionary of security headers
    """
    return {
        "Content-Security-Policy": (
            "default-src 'self'; "
            "img-src 'self' data: https:; "
            "script-src 'self'; "
            "style-src 'self' 'unsafe-inline'; "
            "font-src 'self'; "
            "object-src 'none'; "
            "connect-src 'self' https://*.melligold.com; "
            "frame-ancestors 'none'; "
            "form-action 'self'; "
            "base-uri 'self'"
        ),
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-XSS-Protection": "1; mode=block",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    } 