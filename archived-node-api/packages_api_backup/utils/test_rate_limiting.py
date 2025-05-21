#!/usr/bin/env python
"""
Rate Limiting Test Demo

This script demonstrates how to use the rate limiting test server and client together.
It sets up a Flask server with Redis-based rate limiting and then makes requests
using the client to show rate limiting in action.

Usage:
    python test_rate_limiting.py

Requirements:
    - Redis server running (default: localhost:6379)
    - Flask, requests, redis-py packages installed
"""

import os
import subprocess
import sys
import time
from pathlib import Path

# Ensure we have the necessary dependencies
try:
    import flask
    import redis
    import requests
except ImportError:
    print("Installing required packages...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "flask", "redis", "requests"])
    import flask
    import redis
    import requests

# Get the current directory
current_dir = Path(__file__).parent


def check_redis_availability():
    """Check if Redis is available."""
    try:
        r = redis.Redis(host='localhost', port=6379, db=0, socket_connect_timeout=1)
        r.ping()
        print("✅ Redis is available")
        return True
    except (redis.ConnectionError, redis.TimeoutError):
        print("❌ Redis is not available. Please ensure Redis is running on localhost:6379")
        print("   You can start Redis with Docker: docker run -p 6379:6379 redis:alpine")
        return False


def start_server():
    """Start the rate limiting test server in a separate process."""
    server_path = current_dir / "test_rate_limit_server.py"
    
    if not server_path.exists():
        print(f"❌ Server script not found at {server_path}")
        return None
    
    # Make the server script executable
    os.chmod(server_path, 0o755)
    
    print(f"Starting server from {server_path}")
    server_process = subprocess.Popen(
        [sys.executable, str(server_path), "--host", "127.0.0.1", "--port", "5000", "--debug"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    
    # Wait for server to start
    time.sleep(2)
    
    # Check if server is running
    try:
        response = requests.get("http://127.0.0.1:5000/api/status")
        if response.status_code == 200:
            print("✅ Server started successfully")
            return server_process
        else:
            print(f"❌ Server returned status code {response.status_code}")
            server_process.terminate()
            return None
    except requests.RequestException as e:
        print(f"❌ Failed to connect to server: {e}")
        server_process.terminate()
        return None


def run_test_client(endpoint, requests=20, parallel=1, delay=0.1):
    """Run the test client with the specified parameters."""
    client_path = current_dir / "test_rate_limit_client.py"
    
    if not client_path.exists():
        print(f"❌ Client script not found at {client_path}")
        return False
    
    # Make the client script executable
    os.chmod(client_path, 0o755)
    
    print(f"\nRunning client test against endpoint: {endpoint}")
    print(f"Requests: {requests}, Parallel: {parallel}, Delay: {delay}s")
    print("-" * 80)
    
    client_process = subprocess.Popen(
        [
            sys.executable, 
            str(client_path),
            "--url", "http://127.0.0.1:5000",
            "--endpoint", endpoint,
            "--requests", str(requests),
            "--parallel", str(parallel),
            "--delay", str(delay),
            "--verbose",
            "--show-headers"
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,  # Line buffered
    )
    
    # Stream output from the client
    for line in client_process.stdout:
        print(line, end="")
    
    client_process.wait()
    return client_process.returncode == 0


def run_demo():
    """Run the rate limiting demonstration."""
    print("=" * 80)
    print("RATE LIMITING TEST DEMONSTRATION")
    print("=" * 80)
    
    # Check Redis availability
    if not check_redis_availability():
        return 1
    
    # Start the server
    server_process = start_server()
    if not server_process:
        return 1
    
    try:
        # Test different endpoints
        endpoints = [
            # Test standard rate limit (10 per minute)
            {"endpoint": "/api/standard", "requests": 15, "parallel": 1, "delay": 0.5},
            
            # Test strict rate limit (5 per minute)
            {"endpoint": "/api/strict", "requests": 10, "parallel": 1, "delay": 0.5},
            
            # Test very strict rate limit (3 per minute)
            {"endpoint": "/api/very-strict", "requests": 6, "parallel": 1, "delay": 0.5},
            
            # Test lenient rate limit (20 per minute)
            {"endpoint": "/api/lenient", "requests": 25, "parallel": 1, "delay": 0.2},
            
            # Test public endpoint (no rate limit)
            {"endpoint": "/api/public", "requests": 30, "parallel": 5, "delay": 0.1},
            
            # Test parallel requests to trigger rate limiting faster
            {"endpoint": "/api/standard", "requests": 20, "parallel": 10, "delay": 0.05},
        ]
        
        for i, params in enumerate(endpoints):
            if i > 0:
                # Wait between tests to allow rate limits to reset
                print("\nWaiting for rate limits to reset (10 seconds)...")
                time.sleep(10)
            
            # Run the test client
            run_test_client(**params)
        
        # Check metrics endpoint
        print("\nChecking server metrics...")
        try:
            response = requests.get("http://127.0.0.1:5000/metrics")
            if response.status_code == 200:
                print("\nServer Metrics:")
                metrics = response.json()
                for endpoint, stats in metrics.items():
                    print(f"  {endpoint}:")
                    for key, value in stats.items():
                        print(f"    {key}: {value}")
            else:
                print(f"❌ Failed to get metrics: {response.status_code}")
        except requests.RequestException as e:
            print(f"❌ Failed to connect to metrics endpoint: {e}")
        
        print("\n" + "=" * 80)
        print("DEMONSTRATION COMPLETED SUCCESSFULLY")
        print("=" * 80)
        return 0
        
    finally:
        # Terminate the server
        print("\nStopping server...")
        server_process.terminate()
        server_process.wait(timeout=5)


if __name__ == "__main__":
    sys.exit(run_demo()) 