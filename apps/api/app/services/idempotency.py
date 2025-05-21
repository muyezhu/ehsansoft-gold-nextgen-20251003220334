"""
Idempotency service for API requests.

This module provides functionality to ensure idempotent processing of API requests,
particularly for financial operations like deposits and withdrawals.
"""
import hashlib
import json
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, TypeVar, Callable, Awaitable, Union

from fastapi import HTTPException, Request, Response, Depends
from sqlmodel import Session

from app.core.database import db_session
from app.core.redis import get_redis
from app.core.config import settings


# TTL for idempotency keys (in seconds)
IDEMPOTENCY_KEY_TTL = int(settings.IDEMPOTENCY_KEY_TTL or 86400)  # Default 24 hours

# Type variable for generic return type
T = TypeVar('T')


class IdempotencyKey:
    """
    Idempotency key storage and retrieval.
    
    Provides functionality to store and retrieve idempotency keys and their
    associated responses, using Redis for storage.
    """
    
    @staticmethod
    async def generate_key(request: Request, user_id: int) -> str:
        """
        Generate a unique idempotency key from request and user ID.
        
        Args:
            request: FastAPI request object
            user_id: User ID from the authenticated user
            
        Returns:
            str: Generated idempotency key
        """
        # Get body as bytes and convert to string
        body = await request.body()
        body_str = body.decode('utf-8') if body else ""
        
        # Combine request method, path, body, and user_id
        request_data = f"{request.method}-{request.url.path}-{body_str}-{user_id}"
        
        # Create hash
        return hashlib.sha256(request_data.encode()).hexdigest()
    
    @staticmethod
    async def get_key_from_header(request: Request) -> Optional[str]:
        """
        Extract idempotency key from request header.
        
        Args:
            request: FastAPI request object
            
        Returns:
            Optional[str]: Idempotency key if present, None otherwise
        """
        return request.headers.get("X-Idempotency-Key")
    
    @staticmethod
    async def store_response(key: str, response_data: Dict[str, Any], status_code: int = 200) -> None:
        """
        Store response for an idempotency key.
        
        Args:
            key: Idempotency key
            response_data: Response data to store
            status_code: HTTP status code
        """
        redis = await get_redis()
        
        # Store response with metadata
        storage_data = {
            "response": response_data,
            "status_code": status_code,
            "timestamp": datetime.utcnow().isoformat()
        }
        
        # Store in Redis with TTL
        await redis.set(
            f"idempotency:{key}", 
            json.dumps(storage_data),
            ex=IDEMPOTENCY_KEY_TTL
        )
    
    @staticmethod
    async def get_stored_response(key: str) -> Optional[Dict[str, Any]]:
        """
        Retrieve stored response for an idempotency key.
        
        Args:
            key: Idempotency key
            
        Returns:
            Optional[Dict[str, Any]]: Stored response if found, None otherwise
        """
        redis = await get_redis()
        
        # Get from Redis
        data = await redis.get(f"idempotency:{key}")
        if not data:
            return None
            
        # Parse JSON response
        try:
            return json.loads(data)
        except json.JSONDecodeError:
            return None
    
    @staticmethod
    async def is_in_progress(key: str) -> bool:
        """
        Check if a request with the given idempotency key is currently being processed.
        
        Args:
            key: Idempotency key
            
        Returns:
            bool: True if request is in progress, False otherwise
        """
        redis = await get_redis()
        
        # Check if in-progress key exists
        in_progress = await redis.get(f"idempotency:in_progress:{key}")
        return in_progress is not None
    
    @staticmethod
    async def mark_in_progress(key: str) -> None:
        """
        Mark a request as being in progress.
        
        Args:
            key: Idempotency key
        """
        redis = await get_redis()
        
        # Set in-progress flag with a TTL
        await redis.set(
            f"idempotency:in_progress:{key}",
            "1",
            ex=300  # 5 minutes TTL for in-progress marker
        )
    
    @staticmethod
    async def mark_complete(key: str) -> None:
        """
        Mark a request as complete (remove in-progress flag).
        
        Args:
            key: Idempotency key
        """
        redis = await get_redis()
        
        # Remove in-progress flag
        await redis.delete(f"idempotency:in_progress:{key}")


async def idempotent_request(
    request: Request,
    db: Session = Depends(db_session),
    handler: Callable[[Request, Session], Awaitable[T]] = None
) -> Union[Response, T]:
    """
    Handle idempotent request processing.
    
    Args:
        request: FastAPI request object
        db: Database session
        handler: Request handler function
        
    Returns:
        T: Handler result or cached response
        
    Raises:
        HTTPException: For concurrent requests or missing idempotency key
    """
    # Extract idempotency key from header
    key = await IdempotencyKey.get_key_from_header(request)
    
    if not key:
        # No idempotency key, just process the request
        if handler:
            return await handler(request, db)
        return None
    
    # Check if this request is already in progress
    if await IdempotencyKey.is_in_progress(key):
        raise HTTPException(
            status_code=409,
            detail="A request with this idempotency key is already in progress."
        )
    
    # Check if we have a stored response for this key
    stored_response = await IdempotencyKey.get_stored_response(key)
    if stored_response:
        # Return the stored response
        return Response(
            content=json.dumps(stored_response["response"]),
            status_code=stored_response["status_code"],
            media_type="application/json"
        )
    
    # Mark request as in progress
    await IdempotencyKey.mark_in_progress(key)
    
    try:
        # Process the request
        if handler:
            result = await handler(request, db)
            
            # Store the response
            if isinstance(result, Response):
                # If Response object, extract data
                response_data = json.loads(result.body.decode())
                await IdempotencyKey.store_response(key, response_data, result.status_code)
            else:
                # If regular return value, store directly
                await IdempotencyKey.store_response(key, result)
            
            return result
        return None
    finally:
        # Mark request as complete
        await IdempotencyKey.mark_complete(key)


def idempotency_key_required(request: Request):
    """
    Dependency to ensure idempotency key is present in the request headers.
    
    Args:
        request: FastAPI request object
        
    Raises:
        HTTPException: If idempotency key is missing
    """
    key = request.headers.get("X-Idempotency-Key")
    if not key:
        raise HTTPException(
            status_code=400,
            detail="Idempotency key is required for this operation. Use X-Idempotency-Key header."
        )
    
    # Validate key format (UUID or hex string)
    if not (
        (len(key) == 32 and all(c in "0123456789abcdefABCDEF" for c in key)) or
        (len(key) == 36 and all(c in "0123456789abcdef-ABCDEF" for c in key))
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid idempotency key format. Use a UUID or a 32-character hex string."
        )
    
    return key


async def with_idempotency(
    request: Request,
    handler_func: Callable,
    *args,
    **kwargs
) -> Any:
    """
    Execute a function with idempotency control.
    
    Args:
        request: FastAPI request object
        handler_func: Function to execute idempotently
        *args: Additional positional arguments for the handler
        **kwargs: Additional keyword arguments for the handler
        
    Returns:
        Any: Result of the handler function or cached response
    """
    # Extract idempotency key from header
    key = request.headers.get("X-Idempotency-Key")
    
    if not key:
        # No idempotency key, just execute the function
        return await handler_func(*args, **kwargs)
    
    # Check if this request is already in progress
    if await IdempotencyKey.is_in_progress(key):
        raise HTTPException(
            status_code=409,
            detail="A request with this idempotency key is already in progress."
        )
    
    # Check if we have a stored response for this key
    stored_response = await IdempotencyKey.get_stored_response(key)
    if stored_response:
        # Return the stored response
        return Response(
            content=json.dumps(stored_response["response"]),
            status_code=stored_response["status_code"],
            media_type="application/json"
        )
    
    # Mark request as in progress
    await IdempotencyKey.mark_in_progress(key)
    
    try:
        # Execute the function
        result = await handler_func(*args, **kwargs)
        
        # Store the result
        if isinstance(result, dict) or isinstance(result, list):
            await IdempotencyKey.store_response(key, result)
        elif hasattr(result, "dict"):
            # Handle Pydantic models
            await IdempotencyKey.store_response(key, result.dict())
        
        return result
    finally:
        # Mark request as complete
        await IdempotencyKey.mark_complete(key) 