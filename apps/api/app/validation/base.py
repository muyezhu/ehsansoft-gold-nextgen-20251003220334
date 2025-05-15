"""
Base validation utilities for standardizing API request validation and error handling.

This module provides reusable components for validating API requests and
standardizing error responses across the application.
"""

from typing import Dict, Any, List, Type, Optional, Union, Callable
from pydantic import BaseModel, ValidationError, validator
from fastapi import HTTPException, status, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

# Standard error response formats
class APIError(BaseModel):
    """Standard error response model"""
    code: str
    message: str
    details: Optional[Dict[str, Any]] = None


class ValidationErrorItem(BaseModel):
    """Individual validation error item"""
    field: str
    message: str
    

class ValidationErrorResponse(APIError):
    """Validation error response model"""
    errors: List[ValidationErrorItem]


# Error codes
class ErrorCode:
    """Standard error codes used throughout the API"""
    # Authentication errors
    UNAUTHORIZED = "UNAUTHORIZED"
    FORBIDDEN = "FORBIDDEN"
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS"
    TOKEN_EXPIRED = "TOKEN_EXPIRED"
    
    # Validation errors
    VALIDATION_ERROR = "VALIDATION_ERROR"
    INVALID_INPUT = "INVALID_INPUT"
    MISSING_FIELD = "MISSING_FIELD"
    
    # Resource errors
    NOT_FOUND = "NOT_FOUND"
    ALREADY_EXISTS = "ALREADY_EXISTS"
    CONFLICT = "CONFLICT"
    
    # Business logic errors
    INSUFFICIENT_FUNDS = "INSUFFICIENT_FUNDS"
    LIMIT_EXCEEDED = "LIMIT_EXCEEDED"
    INVALID_STATUS = "INVALID_STATUS"
    INVALID_TRANSITION = "INVALID_TRANSITION"
    
    # Server errors
    INTERNAL_ERROR = "INTERNAL_ERROR"
    SERVICE_UNAVAILABLE = "SERVICE_UNAVAILABLE"
    DATABASE_ERROR = "DATABASE_ERROR"


# Validation utilities
def validate_request(model: Type[BaseModel], data: Dict[str, Any]) -> BaseModel:
    """
    Validate request data against a Pydantic model.
    
    Args:
        model: Pydantic model class to use for validation
        data: Dictionary containing request data
        
    Returns:
        Validated model instance
        
    Raises:
        HTTPException: If validation fails
    """
    try:
        return model(**data)
    except ValidationError as e:
        # Transform validation error into standard format
        errors = []
        for error in e.errors():
            field = ".".join(str(loc) for loc in error["loc"])
            errors.append(ValidationErrorItem(
                field=field,
                message=error["msg"]
            ))
        
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=ValidationErrorResponse(
                code=ErrorCode.VALIDATION_ERROR,
                message="Validation error",
                errors=errors
            ).dict()
        )


def validate_entity_exists(entity: Any, entity_id: Any, entity_name: str) -> None:
    """
    Validate that an entity exists.
    
    Args:
        entity: Entity instance or None
        entity_id: ID of the entity being checked
        entity_name: Human-readable name of the entity
        
    Raises:
        HTTPException: If entity does not exist
    """
    if not entity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=APIError(
                code=ErrorCode.NOT_FOUND,
                message=f"{entity_name} with ID {entity_id} not found"
            ).dict()
        )


class ValidationHandler:
    """
    Validation handler for use with FastAPI dependency injection.
    
    Example:
        @router.post("")
        async def create_item(
            request: Request,
            validated: ItemCreate = Depends(ValidationHandler(ItemCreate))
        ):
            # validated is a valid ItemCreate instance
            ...
    """
    def __init__(self, model: Type[BaseModel]):
        self.model = model
    
    async def __call__(self, request: Request) -> BaseModel:
        """Validate request body against model"""
        try:
            body = await request.json()
            return self.model(**body)
        except ValidationError as e:
            # Transform validation error into standard format
            errors = []
            for error in e.errors():
                field = ".".join(str(loc) for loc in error["loc"])
                errors.append(ValidationErrorItem(
                    field=field,
                    message=error["msg"]
                ))
            
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=ValidationErrorResponse(
                    code=ErrorCode.VALIDATION_ERROR,
                    message="Validation error",
                    errors=errors
                ).dict()
            )


# Exception handlers for FastAPI app
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """
    Handle FastAPI request validation errors.
    
    Transforms FastAPI validation errors into standardized API responses.
    
    Register with FastAPI app:
        app.add_exception_handler(RequestValidationError, validation_exception_handler)
    """
    errors = []
    for error in exc.errors():
        field = ".".join(str(loc) for loc in error["loc"] if loc != "body")
        errors.append(ValidationErrorItem(
            field=field,
            message=error["msg"]
        ))
    
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=ValidationErrorResponse(
            code=ErrorCode.VALIDATION_ERROR,
            message="Validation error",
            errors=errors
        ).dict()
    )


async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """
    Handle HTTP exceptions.
    
    Transforms HTTPException into standardized API responses.
    
    Register with FastAPI app:
        app.add_exception_handler(HTTPException, http_exception_handler)
    """
    if isinstance(exc.detail, dict) and "code" in exc.detail:
        # Already formatted as APIError
        return JSONResponse(
            status_code=exc.status_code,
            content=exc.detail
        )
    
    # Standard HTTP error codes mapping
    error_code_map = {
        400: ErrorCode.INVALID_INPUT,
        401: ErrorCode.UNAUTHORIZED,
        403: ErrorCode.FORBIDDEN,
        404: ErrorCode.NOT_FOUND,
        409: ErrorCode.CONFLICT,
        422: ErrorCode.VALIDATION_ERROR,
        500: ErrorCode.INTERNAL_ERROR,
        503: ErrorCode.SERVICE_UNAVAILABLE
    }
    
    code = error_code_map.get(exc.status_code, f"HTTP_{exc.status_code}")
    
    return JSONResponse(
        status_code=exc.status_code,
        content=APIError(
            code=code,
            message=str(exc.detail)
        ).dict()
    )


async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """
    Handle generic exceptions.
    
    Catches any unhandled exceptions and returns a standardized error response.
    
    Register with FastAPI app:
        app.add_exception_handler(Exception, generic_exception_handler)
    """
    # Log the exception here
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=APIError(
            code=ErrorCode.INTERNAL_ERROR,
            message="Internal server error",
            details={"type": type(exc).__name__}
        ).dict()
    )


# Helper functions for common validation patterns
def validate_id_format(value: Any, field_name: str) -> None:
    """
    Validate ID format to prevent SQL injection and invalid IDs.
    
    Args:
        value: ID value to validate
        field_name: Name of the field being validated
        
    Raises:
        HTTPException: If ID format is invalid
    """
    if not isinstance(value, (int, str)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APIError(
                code=ErrorCode.INVALID_INPUT,
                message=f"Invalid {field_name} format",
                details={"expected": "integer or string"}
            ).dict()
        )
    
    if isinstance(value, str):
        # Additional string validation for IDs
        if not value.isalnum():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=APIError(
                    code=ErrorCode.INVALID_INPUT,
                    message=f"Invalid {field_name} format",
                    details={"expected": "alphanumeric string"}
                ).dict()
            )


def register_exception_handlers(app) -> None:
    """
    Register all exception handlers with a FastAPI app.
    
    Args:
        app: FastAPI application instance
    """
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(HTTPException, http_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler) 