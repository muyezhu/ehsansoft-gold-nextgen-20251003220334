import logging
import json
import sys
import uuid
from datetime import datetime
from typing import Any, Dict, Optional

from rich.logging import RichHandler
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings

# Configure root logger
root_logger = logging.getLogger()
root_logger.setLevel(logging.INFO)

# Configure application logger
logger = logging.getLogger("melligold")
logger.setLevel(logging.DEBUG if settings.DEBUG else logging.INFO)

# Clear existing handlers to avoid duplication
for handler in logger.handlers[:]:
    logger.removeHandler(handler)

# Console handler with Rich formatting (for development)
if settings.ENVIRONMENT == "dev":
    console_handler = RichHandler(rich_tracebacks=True, tracebacks_show_locals=True)
    console_handler.setLevel(logging.DEBUG if settings.DEBUG else logging.INFO)
    console_handler.setFormatter(logging.Formatter("%(message)s"))
    logger.addHandler(console_handler)

# JSON handler for structured logging (for production)
class JsonLogFormatter(logging.Formatter):
    """Format logs as JSON for better processing."""
    
    def format(self, record: logging.LogRecord) -> str:
        log_record = {
            "timestamp": datetime.fromtimestamp(record.created).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno,
            "process": record.process,
        }
        
        # Add exception info if available
        if record.exc_info:
            log_record["exception"] = {
                "type": record.exc_info[0].__name__,
                "message": str(record.exc_info[1]),
                "traceback": self.formatException(record.exc_info),
            }
            
        # Add extra fields from record attributes
        for key, value in record.__dict__.items():
            if key not in log_record and not key.startswith("_") and isinstance(value, (str, int, float, bool, type(None))):
                log_record[key] = value
                
        return json.dumps(log_record)

# Add JSON file handler in production
if settings.ENVIRONMENT == "prod":
    file_handler = logging.FileHandler("app.log")
    file_handler.setLevel(logging.INFO)
    file_handler.setFormatter(JsonLogFormatter())
    logger.addHandler(file_handler)
    
    # Also add JSON console output for container logs
    json_console = logging.StreamHandler(sys.stdout)
    json_console.setLevel(logging.INFO)
    json_console.setFormatter(JsonLogFormatter())
    logger.addHandler(json_console)

# Context logger for request tracing
class ContextLogger:
    """Logger that includes contextual information like request ID."""
    
    def __init__(self, logger_instance: logging.Logger):
        self._logger = logger_instance
        self._request_id = None
        self._context = {}
        
    def set_request_id(self, request_id: str) -> None:
        """Set the request ID for this logger instance."""
        self._request_id = request_id
        
    def set_context(self, **kwargs) -> None:
        """Set additional context for logging."""
        self._context.update(kwargs)
        
    def _add_context(self, extra: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Add context to the extra dict passed to logger."""
        extra_with_context = extra.copy() if extra else {}
        
        if self._request_id:
            extra_with_context["request_id"] = self._request_id
            
        extra_with_context.update(self._context)
        return extra_with_context
    
    def debug(self, msg: str, *args, **kwargs) -> None:
        """Log a debug message with context."""
        extra = kwargs.pop("extra", {})
        self._logger.debug(msg, *args, extra=self._add_context(extra), **kwargs)
        
    def info(self, msg: str, *args, **kwargs) -> None:
        """Log an info message with context."""
        extra = kwargs.pop("extra", {})
        self._logger.info(msg, *args, extra=self._add_context(extra), **kwargs)
        
    def warning(self, msg: str, *args, **kwargs) -> None:
        """Log a warning message with context."""
        extra = kwargs.pop("extra", {})
        self._logger.warning(msg, *args, extra=self._add_context(extra), **kwargs)
        
    def error(self, msg: str, *args, **kwargs) -> None:
        """Log an error message with context."""
        extra = kwargs.pop("extra", {})
        self._logger.error(msg, *args, extra=self._add_context(extra), **kwargs)
        
    def exception(self, msg: str, *args, **kwargs) -> None:
        """Log an exception message with context."""
        extra = kwargs.pop("extra", {})
        self._logger.exception(msg, *args, extra=self._add_context(extra), **kwargs)
        
    def critical(self, msg: str, *args, **kwargs) -> None:
        """Log a critical message with context."""
        extra = kwargs.pop("extra", {})
        self._logger.critical(msg, *args, extra=self._add_context(extra), **kwargs)

# Create the context logger instance
context_logger = ContextLogger(logger)

# Middleware for request logging and tracing
class LoggingMiddleware(BaseHTTPMiddleware):
    """Middleware to log requests and responses with request IDs."""
    
    async def dispatch(self, request: Request, call_next) -> Response:
        # Generate a unique request ID
        request_id = str(uuid.uuid4())
        
        # Add request ID to request state for use in route handlers
        request.state.request_id = request_id
        
        # Set request ID in context logger
        context_logger.set_request_id(request_id)
        
        # Log the request
        context_logger.info(
            f"Request {request.method} {request.url.path}",
            extra={
                "method": request.method,
                "path": request.url.path,
                "client_ip": request.client.host if request.client else None,
                "query_params": str(request.query_params),
            }
        )
        
        # Set the request start time
        start_time = datetime.now()
        
        try:
            # Process the request
            response = await call_next(request)
            
            # Calculate request duration
            duration = (datetime.now() - start_time).total_seconds()
            
            # Log the response
            context_logger.info(
                f"Response {response.status_code} {request.method} {request.url.path}",
                extra={
                    "status_code": response.status_code,
                    "duration_seconds": duration,
                }
            )
            
            # Add request ID to response headers
            response.headers["X-Request-ID"] = request_id
            
            return response
            
        except Exception as e:
            # Log exceptions
            duration = (datetime.now() - start_time).total_seconds()
            context_logger.exception(
                f"Error processing request {request.method} {request.url.path}",
                extra={
                    "duration_seconds": duration,
                    "error": str(e),
                }
            )
            raise

# Export the context logger for use throughout the app
# This should be imported as: from app.core.logger import logger
logger = context_logger
