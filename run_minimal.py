#!/usr/bin/env python3
import sys
import os
import subprocess
import time
import signal
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

# Set required environment variables
os.environ["ENVIRONMENT"] = "dev"
os.environ["DATABASE_URL"] = "postgresql://postgres:102030@localhost:5432/gold-nextgen"

# Define the command to run
def run_server():
    logger.info("Starting the Minimal API server...")
    
    try:
        # Run the server directly using Python interpreter
        process = subprocess.Popen(
            [sys.executable, "minimal_app.py"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            universal_newlines=True,
            bufsize=1
        )
        
        logger.info(f"Server started with PID: {process.pid}")
        logger.info(f"Server should be available at http://localhost:8001")
        
        # Stream output in real-time
        while True:
            stdout_line = process.stdout.readline()
            if stdout_line:
                print(stdout_line.strip())
            
            stderr_line = process.stderr.readline()
            if stderr_line:
                print(f"ERROR: {stderr_line.strip()}", file=sys.stderr)
            
            # Check if process has exited
            if process.poll() is not None:
                logger.warning(f"Server exited with return code: {process.returncode}")
                # Get any remaining output
                for line in process.stdout.readlines():
                    print(line.strip())
                for line in process.stderr.readlines():
                    print(f"ERROR: {line.strip()}", file=sys.stderr)
                break
            
            time.sleep(0.1)
        
        return process.returncode
        
    except KeyboardInterrupt:
        logger.info("Received keyboard interrupt. Stopping server...")
        return 0
    except Exception as e:
        logger.error(f"Error running server: {e}")
        return 1

if __name__ == "__main__":
    # Handle Ctrl+C gracefully
    signal.signal(signal.SIGINT, lambda sig, frame: sys.exit(0))
    
    logger.info("=== Minimal API Runner ===")
    
    exit_code = run_server()
    sys.exit(exit_code)
