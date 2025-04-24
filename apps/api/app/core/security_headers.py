"""
Security headers middleware for the MelliGold API.

This module adds security headers to all responses to improve
the application's security posture against common web attacks.
"""
from fastapi import FastAPI
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.core.config import settings


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Middleware that adds security headers to responses.
    
    Headers include:
    - Strict-Transport-Security (HSTS)
    - Content-Security-Policy (CSP)
    - X-Content-Type-Options
    - X-Frame-Options
    - Referrer-Policy
    - Permissions-Policy
    - Expect-CT
    """
    
    async def dispatch(self, request: Request, call_next):
        """
        Add security headers to the response.
        
        Args:
            request: The incoming request
            call_next: The next middleware or endpoint handler
            
        Returns:
            Response: The response with security headers added
        """
        response = await call_next(request)
        
        # Only add headers in production environment
        if settings.ENVIRONMENT == "production":
            # HSTS: Force HTTPS
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
            
            # CSP: Control resource loading to prevent XSS
            csp_directives = [
                "default-src 'self'",
                "script-src 'self' https://cdn.melligold.com",
                "style-src 'self' https://cdn.melligold.com",
                "img-src 'self' https://cdn.melligold.com data:",
                "font-src 'self' https://cdn.melligold.com",
                "connect-src 'self' https://api.melligold.com wss://api.melligold.com",
                "frame-ancestors 'none'",
                "base-uri 'self'",
                "form-action 'self'",
                "upgrade-insecure-requests",
            ]
            response.headers["Content-Security-Policy"] = "; ".join(csp_directives)
            
            # Prevent MIME type sniffing
            response.headers["X-Content-Type-Options"] = "nosniff"
            
            # Prevent clickjacking
            response.headers["X-Frame-Options"] = "DENY"
            
            # Control referrer information
            response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
            
            # Restrict browser features
            permissions_policy = [
                "accelerometer=()",
                "camera=()",
                "geolocation=()",
                "gyroscope=()",
                "magnetometer=()",
                "microphone=()",
                "payment=()",
                "usb=()"
            ]
            response.headers["Permissions-Policy"] = ", ".join(permissions_policy)
            
            # Expect-CT: Enforce Certificate Transparency
            response.headers["Expect-CT"] = "enforce, max-age=86400"
        
        return response


def add_security_headers(app: FastAPI):
    """
    Add the security headers middleware to the FastAPI app.
    
    Args:
        app: FastAPI application instance
    """
    app.add_middleware(SecurityHeadersMiddleware) 