"""
Logger configuration for MelliGold NextGen API.
Provides structured logging with JSON formatting for production.
"""
import logging
import sys
from typing import Optional, Dict, Any

import json
from pydantic import BaseModel


class LogConfig(BaseModel):
    """Logging configuration."""
    
    LOGGER_NAME: str = "melligold"
    LOG_FORMAT: str = "%(levelprefix)s | %(asctime)s | %(message)s"
    LOG_LEVEL: str = "INFO"
    
    # JSON logging for production
    JSON_LOGS: bool = False
    
    # Logger configuration
    version: int = 1
    disable_existing_loggers: bool = False
    formatters: Dict[str, Dict[str, str]] = {
        "default": {
            "format": LOG_FORMAT,
            "datefmt": "%Y-%m-%d %H:%M:%S",
        },
        "json": {
            "()": "core.logger.JSONFormatter",
        },
    }
    handlers: Dict[str, Dict[str, Any]] = {
        "default": {
            "formatter": "default" if not JSON_LOGS else "json",
            "class": "logging.StreamHandler",
            "stream": "ext://sys.stdout",
        },
    }
    loggers: Dict[str, Dict[str, Any]] = {
        LOGGER_NAME: {
            "handlers": ["default"],
            "level": LOG_LEVEL,
            "propagate": False
        },
    }


class JSONFormatter(logging.Formatter):
    """
    Formatter that outputs JSON strings after parsing the log record.
    
    Usage:
        formatter = JSONFormatter()
        handler.setFormatter(formatter)
    """
    
    def format(self, record: logging.LogRecord) -> str:
        """Format log record as JSON."""
        log_object = {
            "timestamp": self.formatTime(record, datefmt="%Y-%m-%d %H:%M:%S"),
            "level": record.levelname,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno,
        }
        
        # Add exception info if present
        if record.exc_info:
            log_object["exception"] = self.formatException(record.exc_info)
        
        # Add custom fields from record
        for key, value in record.__dict__.items():
            if key not in ("args", "asctime", "created", "exc_info", "exc_text", 
                          "filename", "funcName", "id", "levelname", "levelno",
                          "lineno", "module", "msecs", "message", "msg", 
                          "name", "pathname", "process", "processName", 
                          "relativeCreated", "stack_info", "thread", "threadName"):
                log_object[key] = value
        
        return json.dumps(log_object)


# Initialize logging config
logging_config = LogConfig()

# Configure logging
logging.config.dictConfig(logging_config.dict())


def get_logger(name: Optional[str] = None) -> logging.Logger:
    """Get logger instance with the given name."""
    logger_name = name if name else logging_config.LOGGER_NAME
    return logging.getLogger(logger_name) 