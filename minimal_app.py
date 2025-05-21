#!/usr/bin/env python3
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
import logging
import sys
import time
import uvicorn
import os
import signal

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="Minimal API", 
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Custom exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal Server Error: {str(exc)}"}
    )

# Routes
@app.get("/")
def read_root():
    logger.info("Root endpoint called")
    return {"message": "Welcome to Minimal API", "status": "running"}

@app.get("/health")
def health_check():
    logger.info("Health check endpoint called")
    return {"status": "healthy"}

@app.get("/env")
def get_environment():
    """Return environment variables (without sensitive data)"""
    env_vars = {}
    for key, value in os.environ.items():
        # Skip sensitive keys
        if not any(sensitive in key.lower() for sensitive in ['password', 'secret', 'key', 'token']):
            env_vars[key] = value
    return {"environment": env_vars}

@app.get("/database-info")
def database_info():
    """Return information about the database connection"""
    db_url = os.getenv("DATABASE_URL", "Not set")
    # Mask password if present
    if "://" in db_url:
        parts = db_url.split("://")
        if "@" in parts[1]:
            user_pass, rest = parts[1].split("@", 1)
            if ":" in user_pass:
                user, _ = user_pass.split(":", 1)
                masked_url = f"{parts[0]}://{user}:******@{rest}"
            else:
                masked_url = db_url
        else:
            masked_url = db_url
    else:
        masked_url = db_url
        
    return {
        "database_url": masked_url,
        "database_uri": os.getenv("DATABASE_URI", "Not set").split("://")[0] + "://****" if os.getenv("DATABASE_URI") else "Not set"
    }

# Prevent auto-shutdown by setting a signal handler
def handle_sigint(sig, frame):
    logger.info("Received SIGINT, not shutting down due to debugging mode")
    
# Run the server with special handling
if __name__ == "__main__":
    logger.info("Starting server...")
    # Set signal handler to ignore SIGINT in development mode
    if os.getenv("ENVIRONMENT") == "dev":
        signal.signal(signal.SIGINT, handle_sigint)
        
    # Run the server
    try:
        uvicorn.run(
            app, 
            host="0.0.0.0", 
            port=8001,
            log_level="info",
            reload=False
        )
    except KeyboardInterrupt:
        logger.info("Server stopped by keyboard interrupt")
    except Exception as e:
        logger.error(f"Error running server: {e}") 