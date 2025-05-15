#!/usr/bin/env python3
"""
WebSocket health check script for monitoring service availability.

This script checks the WebSocket endpoints to ensure they are functioning correctly
and sends alerts if there are any issues.
"""

import asyncio
import json
import logging
import sys
import time
import argparse
from typing import Dict, List, Optional, Tuple

import aiohttp
import websockets

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('websocket_health.log')
    ]
)
logger = logging.getLogger('websocket_health')

# Default URLs
DEFAULT_BASE_URL = "http://localhost:8000/api"
DEFAULT_WS_BASE_URL = "ws://localhost:8000/api/ws"

# Endpoints to test
WS_ENDPOINTS = {
    "prices": "/prices/stream",
    "notifications": "/user/notifications",
    "orders": "/user/orders"
}

# REST fallback endpoints
REST_ENDPOINTS = {
    "prices": "/prices",
    "notifications": "/user/notifications",
    "orders": "/user/orders"
}

# Health check results
class HealthStatus:
    OK = "OK"
    WARNING = "WARNING"
    ERROR = "ERROR"
    UNREACHABLE = "UNREACHABLE"

class WebSocketHealthCheck:
    """Health check utility for WebSocket services."""
    
    def __init__(
        self, 
        base_url: str = DEFAULT_BASE_URL,
        ws_base_url: str = DEFAULT_WS_BASE_URL,
        token: Optional[str] = None,
        timeout: int = 10,
        max_reconnect_attempts: int = 3,
        alert_thresholds: Optional[Dict[str, int]] = None
    ):
        """Initialize the health check utility.
        
        Args:
            base_url: Base URL for REST API
            ws_base_url: Base URL for WebSocket endpoints
            token: Authentication token for protected endpoints
            timeout: Connection timeout in seconds
            max_reconnect_attempts: Maximum number of reconnection attempts
            alert_thresholds: Thresholds for alerts (e.g. {"latency_ms": 500})
        """
        self.base_url = base_url
        self.ws_base_url = ws_base_url
        self.token = token
        self.timeout = timeout
        self.max_reconnect_attempts = max_reconnect_attempts
        self.alert_thresholds = alert_thresholds or {
            "latency_ms": 500,
            "message_timeout_ms": 5000
        }
        # Track endpoint health over time
        self.endpoint_history: Dict[str, List[Tuple[float, str]]] = {
            endpoint: [] for endpoint in WS_ENDPOINTS
        }
        # Track if we have sent alerts already to avoid alert fatigue
        self.alerts_sent: Dict[str, bool] = {
            endpoint: False for endpoint in WS_ENDPOINTS
        }
    
    async def check_endpoint(self, endpoint_name: str, endpoint_path: str) -> Dict:
        """Check a specific WebSocket endpoint for health.
        
        Args:
            endpoint_name: Name of the endpoint
            endpoint_path: Path to the endpoint
            
        Returns:
            Dictionary with health check results
        """
        ws_url = f"{self.ws_base_url}{endpoint_path}"
        
        # Add token for authenticated endpoints if needed
        if self.token and endpoint_name != "prices":
            ws_url += f"?token={self.token}"
            
        logger.info(f"Checking WebSocket endpoint: {endpoint_name} ({ws_url})")
        
        start_time = time.time()
        status = HealthStatus.UNREACHABLE
        message_received = False
        error_message = None
        attempts = 0
        
        # Try to connect with retry
        while attempts < self.max_reconnect_attempts:
            attempts += 1
            
            try:
                # Connect to the WebSocket endpoint
                async with websockets.connect(ws_url, timeout=self.timeout) as websocket:
                    logger.info(f"Connected to {endpoint_name}")
                    status = HealthStatus.OK
                    
                    # Try to receive a message to ensure everything is working
                    try:
                        # Wait for a message with timeout
                        message_start = time.time()
                        message = await asyncio.wait_for(
                            websocket.recv(), 
                            timeout=self.timeout
                        )
                        message_end = time.time()
                        message_latency_ms = (message_end - message_start) * 1000
                        
                        # Parse message if possible
                        try:
                            data = json.loads(message)
                            if data and isinstance(data, dict):
                                message_received = True
                                logger.info(f"Received message from {endpoint_name}: {data.get('type', 'unknown')}")
                        except json.JSONDecodeError:
                            logger.warning(f"Received non-JSON message from {endpoint_name}")
                            status = HealthStatus.WARNING
                        
                        # Check message latency
                        if message_latency_ms > self.alert_thresholds["message_timeout_ms"]:
                            logger.warning(f"High message latency for {endpoint_name}: {message_latency_ms:.2f}ms")
                            status = HealthStatus.WARNING
                            
                    except asyncio.TimeoutError:
                        logger.warning(f"Timeout waiting for message from {endpoint_name}")
                        status = HealthStatus.WARNING
                        
                    # Successfully connected and received (or not) a message
                    break
                    
            except (websockets.exceptions.ConnectionClosed, 
                    websockets.exceptions.InvalidStatusCode) as e:
                error_message = str(e)
                logger.error(f"Connection error for {endpoint_name}: {error_message}")
                status = HealthStatus.ERROR
                
                # If unauthorized, don't retry
                if getattr(e, 'status_code', 0) == 401:
                    logger.error(f"Authentication failed for {endpoint_name}, not retrying")
                    break
                
                # Wait before retrying
                if attempts < self.max_reconnect_attempts:
                    await asyncio.sleep(1)
                    
            except Exception as e:
                error_message = str(e)
                logger.error(f"Unexpected error for {endpoint_name}: {error_message}")
                status = HealthStatus.ERROR
                
                # Wait before retrying
                if attempts < self.max_reconnect_attempts:
                    await asyncio.sleep(1)
        
        end_time = time.time()
        connection_latency_ms = (end_time - start_time) * 1000
        
        # Check if latency is too high
        if status == HealthStatus.OK and connection_latency_ms > self.alert_thresholds["latency_ms"]:
            logger.warning(f"High connection latency for {endpoint_name}: {connection_latency_ms:.2f}ms")
            status = HealthStatus.WARNING
            
        # Record status in history
        self.endpoint_history[endpoint_name].append((time.time(), status))
        
        # Trim history to last 100 entries
        if len(self.endpoint_history[endpoint_name]) > 100:
            self.endpoint_history[endpoint_name] = self.endpoint_history[endpoint_name][-100:]
            
        # Check if we need to send alerts
        self.check_alert_conditions(endpoint_name, status)
        
        return {
            "endpoint": endpoint_name,
            "url": ws_url,
            "status": status,
            "connection_latency_ms": round(connection_latency_ms, 2),
            "message_received": message_received,
            "error": error_message,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
            "attempts": attempts
        }
    
    async def check_rest_fallback(self, endpoint_name: str) -> Dict:
        """Check the REST fallback endpoint.
        
        Args:
            endpoint_name: Name of the endpoint
            
        Returns:
            Dictionary with health check results
        """
        rest_path = REST_ENDPOINTS.get(endpoint_name)
        if not rest_path:
            return {
                "endpoint": f"{endpoint_name}_rest",
                "status": HealthStatus.ERROR,
                "error": "No REST fallback endpoint defined",
                "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
            }
            
        rest_url = f"{self.base_url}{rest_path}"
        
        # Add headers if needed
        headers = {}
        if self.token and endpoint_name != "prices":
            headers["Authorization"] = f"Bearer {self.token}"
            
        logger.info(f"Checking REST fallback endpoint: {endpoint_name} ({rest_url})")
        
        start_time = time.time()
        status = HealthStatus.UNREACHABLE
        error_message = None
        data_received = False
        
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(rest_url, headers=headers, timeout=self.timeout) as response:
                    end_time = time.time()
                    latency_ms = (end_time - start_time) * 1000
                    
                    if response.status == 200:
                        status = HealthStatus.OK
                        try:
                            data = await response.json()
                            data_received = bool(data)
                        except Exception as e:
                            error_message = f"Failed to parse JSON: {str(e)}"
                            status = HealthStatus.WARNING
                    else:
                        status = HealthStatus.ERROR
                        error_message = f"HTTP {response.status}: {response.reason}"
        except aiohttp.ClientError as e:
            error_message = str(e)
            status = HealthStatus.ERROR
        except Exception as e:
            error_message = str(e)
            status = HealthStatus.ERROR
            
        return {
            "endpoint": f"{endpoint_name}_rest",
            "url": rest_url,
            "status": status,
            "latency_ms": round(latency_ms, 2) if 'latency_ms' in locals() else None,
            "data_received": data_received,
            "error": error_message,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        
    def check_alert_conditions(self, endpoint_name: str, status: str) -> None:
        """Check if we need to send alerts based on the endpoint status history.
        
        Args:
            endpoint_name: Name of the endpoint to check
            status: Current status of the endpoint
        """
        # If already in error status, don't send another alert
        if self.alerts_sent[endpoint_name] and status in (HealthStatus.ERROR, HealthStatus.UNREACHABLE):
            return
            
        # Count errors in recent history
        recent_history = self.endpoint_history[endpoint_name][-5:]
        error_count = sum(1 for _, s in recent_history if s in (HealthStatus.ERROR, HealthStatus.UNREACHABLE))
        
        # Alert conditions
        if status in (HealthStatus.ERROR, HealthStatus.UNREACHABLE) or error_count >= 3:
            logger.error(f"⚠️ ALERT: {endpoint_name} WebSocket endpoint is unhealthy ({status})")
            # Set alert flag to avoid sending multiple alerts for the same issue
            self.alerts_sent[endpoint_name] = True
            
            # Here you would send the actual alert (e.g. email, Slack, etc.)
            # For now, we just log it
        elif status == HealthStatus.OK and self.alerts_sent[endpoint_name]:
            # Recovery message
            logger.info(f"✅ RECOVERY: {endpoint_name} WebSocket endpoint is now healthy")
            self.alerts_sent[endpoint_name] = False
    
    async def check_all_endpoints(self) -> Dict:
        """Check all WebSocket endpoints.
        
        Returns:
            Dictionary with health check results for all endpoints
        """
        results = {}
        overall_status = HealthStatus.OK
        
        # Check each WebSocket endpoint
        for endpoint_name, endpoint_path in WS_ENDPOINTS.items():
            ws_result = await self.check_endpoint(endpoint_name, endpoint_path)
            results[endpoint_name] = ws_result
            
            # Check REST fallback if WebSocket is not OK
            if ws_result["status"] != HealthStatus.OK:
                rest_result = await self.check_rest_fallback(endpoint_name)
                results[f"{endpoint_name}_rest"] = rest_result
                
                # If both WebSocket and REST fallback are down, that's a serious issue
                if rest_result["status"] != HealthStatus.OK:
                    overall_status = HealthStatus.ERROR
                else:
                    # REST fallback works, so it's just a warning
                    overall_status = HealthStatus.WARNING
            
            # Update overall status
            if ws_result["status"] == HealthStatus.ERROR and overall_status != HealthStatus.ERROR:
                overall_status = HealthStatus.ERROR
            elif ws_result["status"] == HealthStatus.WARNING and overall_status == HealthStatus.OK:
                overall_status = HealthStatus.WARNING
        
        # Add summary
        results["_summary"] = {
            "status": overall_status,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        
        return results


async def main():
    """Run the WebSocket health check."""
    parser = argparse.ArgumentParser(description="WebSocket Health Check Utility")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="Base URL for REST API")
    parser.add_argument("--ws-base-url", default=DEFAULT_WS_BASE_URL, help="Base URL for WebSocket endpoints")
    parser.add_argument("--token", help="Authentication token for protected endpoints")
    parser.add_argument("--timeout", type=int, default=10, help="Connection timeout in seconds")
    parser.add_argument("--json", action="store_true", help="Output results as JSON")
    parser.add_argument("--continuous", action="store_true", help="Run continuously with interval")
    parser.add_argument("--interval", type=int, default=60, help="Interval in seconds for continuous mode")
    
    args = parser.parse_args()
    
    health_check = WebSocketHealthCheck(
        base_url=args.base_url,
        ws_base_url=args.ws_base_url,
        token=args.token,
        timeout=args.timeout
    )
    
    if args.continuous:
        logger.info(f"Running continuous health checks every {args.interval} seconds")
        while True:
            try:
                results = await health_check.check_all_endpoints()
                
                if args.json:
                    print(json.dumps(results, indent=2))
                else:
                    print("\n=== WebSocket Health Check Results ===")
                    print(f"Time: {results['_summary']['timestamp']}")
                    print(f"Overall Status: {results['_summary']['status']}")
                    
                    for endpoint, result in results.items():
                        if endpoint.startswith('_'):
                            continue
                            
                        status_emoji = "✅" if result["status"] == HealthStatus.OK else "⚠️" if result["status"] == HealthStatus.WARNING else "❌"
                        print(f"\n{status_emoji} Endpoint: {endpoint}")
                        print(f"  Status: {result['status']}")
                        
                        if "connection_latency_ms" in result:
                            print(f"  Connection Latency: {result['connection_latency_ms']}ms")
                            
                        if "latency_ms" in result and result["latency_ms"]:
                            print(f"  Latency: {result['latency_ms']}ms")
                            
                        if "message_received" in result:
                            print(f"  Message Received: {result['message_received']}")
                            
                        if "data_received" in result:
                            print(f"  Data Received: {result['data_received']}")
                            
                        if result.get("error"):
                            print(f"  Error: {result['error']}")
                
                # Wait for the next interval
                await asyncio.sleep(args.interval)
                
            except Exception as e:
                logger.error(f"Error in health check: {str(e)}")
                await asyncio.sleep(args.interval)
    else:
        # Run once
        results = await health_check.check_all_endpoints()
        
        if args.json:
            print(json.dumps(results, indent=2))
        else:
            print("\n=== WebSocket Health Check Results ===")
            print(f"Time: {results['_summary']['timestamp']}")
            print(f"Overall Status: {results['_summary']['status']}")
            
            for endpoint, result in results.items():
                if endpoint.startswith('_'):
                    continue
                    
                status_emoji = "✅" if result["status"] == HealthStatus.OK else "⚠️" if result["status"] == HealthStatus.WARNING else "❌"
                print(f"\n{status_emoji} Endpoint: {endpoint}")
                print(f"  Status: {result['status']}")
                
                if "connection_latency_ms" in result:
                    print(f"  Connection Latency: {result['connection_latency_ms']}ms")
                    
                if "latency_ms" in result and result["latency_ms"]:
                    print(f"  Latency: {result['latency_ms']}ms")
                    
                if "message_received" in result:
                    print(f"  Message Received: {result['message_received']}")
                    
                if "data_received" in result:
                    print(f"  Data Received: {result['data_received']}")
                    
                if result.get("error"):
                    print(f"  Error: {result['error']}")
        
        # Exit with appropriate status code
        if results["_summary"]["status"] == HealthStatus.ERROR:
            sys.exit(2)
        elif results["_summary"]["status"] == HealthStatus.WARNING:
            sys.exit(1)
        else:
            sys.exit(0)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nExiting due to user interrupt")
    except Exception as e:
        logger.error(f"Unhandled error: {str(e)}")
        sys.exit(1) 