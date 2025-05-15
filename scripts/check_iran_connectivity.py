#!/usr/bin/env python3
"""
Iranian Network Connectivity Test Script

This script tests:
1. Connectivity to the application from Iranian networks (via proxies)
2. Latency and performance of the application for Iranian users
3. Accessibility of external service dependencies from Iran
4. Checks for service blocking or filtering issues

Usage:
  python check_iran_connectivity.py --url https://melligold.com
"""

import os
import sys
import json
import time
import argparse
import logging
import asyncio
import ipaddress
from typing import Dict, List, Any, Optional, Tuple
from datetime import datetime
from urllib.parse import urlparse

try:
    import aiohttp
    import requests
    from tabulate import tabulate
except ImportError:
    print("Required packages not found. Please install them with:")
    print("pip install aiohttp requests tabulate")
    sys.exit(1)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# List of Iranian IPs/proxies to test from (these are examples, replace with actual proxies)
# Note: In a real application, you would use actual Iranian proxies
IRAN_PROXIES = [
    {"ip": "78.109.193.10", "port": 3128, "location": "Tehran", "isp": "AsiaTech"},
    {"ip": "185.235.40.40", "port": 3128, "location": "Shiraz", "isp": "Pars Online"},
    {"ip": "185.51.65.50", "port": 3128, "location": "Mashhad", "isp": "Afranet"},
    {"ip": "188.0.240.205", "port": 8080, "location": "Isfahan", "isp": "MobinNet"},
]

# External service endpoints to test (these are the services our app depends on)
EXTERNAL_SERVICES = [
    {"name": "Zarinpal Payment Gateway", "url": "https://api.zarinpal.com/healthz", "required": True},
    {"name": "SumSub API", "url": "https://api.sumsub.com/resources/status", "required": True},
    {"name": "Auth0 (if used)", "url": "https://auth0.com", "required": False},
    {"name": "CDN Resources", "url": "https://cdn.melligold.com/static/main.js", "required": True},
    {"name": "Google Analytics", "url": "https://www.google-analytics.com/analytics.js", "required": False},
    {"name": "Font Services", "url": "https://fonts.googleapis.com/css2?family=Roboto", "required": False},
]

# App endpoints to test
APP_ENDPOINTS = [
    {"name": "Homepage", "path": "/", "method": "GET"},
    {"name": "API Health", "path": "/api/health", "method": "GET"},
    {"name": "API Price", "path": "/api/prices/latest", "method": "GET"},
    {"name": "Login Page", "path": "/account/login", "method": "GET"},
    {"name": "Static Assets", "path": "/static/main.js", "method": "GET"},
]

# HTTP status codes that indicate successful access
SUCCESS_STATUS_CODES = [200, 201, 202, 203, 204, 206, 302, 304]

class ConnectivityResult:
    """Represents the result of a connectivity test."""
    
    def __init__(
        self, 
        name: str,
        url: str,
        success: bool,
        response_time: float,
        status_code: Optional[int] = None,
        error: Optional[str] = None,
        proxy: Optional[Dict] = None,
        required: bool = True
    ):
        self.name = name
        self.url = url
        self.success = success
        self.response_time = response_time
        self.status_code = status_code
        self.error = error
        self.proxy = proxy
        self.required = required
        
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary."""
        return {
            "name": self.name,
            "url": self.url,
            "success": self.success,
            "response_time_ms": round(self.response_time * 1000, 2) if self.response_time else None,
            "status_code": self.status_code,
            "error": self.error,
            "proxy": self.proxy["location"] if self.proxy else None,
            "required": self.required,
        }
        
    @property
    def is_accessible(self) -> bool:
        """Check if the endpoint is accessible from Iran."""
        return self.success and self.status_code in SUCCESS_STATUS_CODES
    
    @property
    def is_blocked(self) -> bool:
        """Check if the endpoint appears to be blocked."""
        if not self.success:
            return True
        if self.status_code in [403, 451]:  # 451 = Unavailable For Legal Reasons
            return True
        return False
    
    @property
    def latency_rating(self) -> str:
        """Get a rating for the latency."""
        if self.response_time is None:
            return "N/A"
        
        rt_ms = self.response_time * 1000
        if rt_ms < 150:
            return "Excellent"
        elif rt_ms < 300:
            return "Good"
        elif rt_ms < 600:
            return "Fair"
        elif rt_ms < 1000:
            return "Poor"
        else:
            return "Very Poor"


async def test_connectivity(
    url: str, 
    proxy: Optional[Dict] = None,
    method: str = "GET",
    timeout: int = 10,
    headers: Optional[Dict] = None
) -> Tuple[bool, Optional[int], float, Optional[str]]:
    """
    Test connectivity to a URL.
    
    Args:
        url: URL to test
        proxy: Proxy to use (optional)
        method: HTTP method to use
        timeout: Timeout in seconds
        headers: HTTP headers
        
    Returns:
        Tuple of (success, status_code, response_time, error)
    """
    if not headers:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/json,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
        }
    
    proxy_url = None
    if proxy:
        proxy_url = f"http://{proxy['ip']}:{proxy['port']}"
    
    start_time = time.time()
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.request(
                method=method,
                url=url,
                headers=headers,
                proxy=proxy_url,
                timeout=aiohttp.ClientTimeout(total=timeout),
                ssl=False  # Disable SSL verification for testing
            ) as response:
                elapsed = time.time() - start_time
                return True, response.status, elapsed, None
    except aiohttp.ClientError as e:
        elapsed = time.time() - start_time
        return False, None, elapsed, str(e)
    except asyncio.TimeoutError:
        elapsed = time.time() - start_time
        return False, None, elapsed, "Timeout"
    except Exception as e:
        elapsed = time.time() - start_time
        return False, None, elapsed, str(e)


async def test_endpoint(
    base_url: str,
    endpoint: Dict,
    proxy: Optional[Dict] = None,
    timeout: int = 10
) -> ConnectivityResult:
    """
    Test a specific endpoint.
    
    Args:
        base_url: Base URL of the application
        endpoint: Endpoint configuration
        proxy: Proxy to use
        timeout: Timeout in seconds
        
    Returns:
        ConnectivityResult
    """
    url = f"{base_url.rstrip('/')}{endpoint['path']}"
    method = endpoint.get("method", "GET")
    
    success, status_code, response_time, error = await test_connectivity(
        url=url,
        proxy=proxy,
        method=method,
        timeout=timeout
    )
    
    return ConnectivityResult(
        name=endpoint["name"],
        url=url,
        success=success,
        response_time=response_time,
        status_code=status_code,
        error=error,
        proxy=proxy,
        required=True
    )


async def test_external_service(
    service: Dict,
    proxy: Optional[Dict] = None,
    timeout: int = 10
) -> ConnectivityResult:
    """
    Test connectivity to an external service.
    
    Args:
        service: Service configuration
        proxy: Proxy to use
        timeout: Timeout in seconds
        
    Returns:
        ConnectivityResult
    """
    success, status_code, response_time, error = await test_connectivity(
        url=service["url"],
        proxy=proxy,
        timeout=timeout
    )
    
    return ConnectivityResult(
        name=service["name"],
        url=service["url"],
        success=success,
        response_time=response_time,
        status_code=status_code,
        error=error,
        proxy=proxy,
        required=service.get("required", True)
    )


async def run_tests(
    url: str,
    proxies: List[Dict],
    endpoints: List[Dict],
    services: List[Dict],
    timeout: int = 10
) -> Dict[str, Any]:
    """
    Run all connectivity tests.
    
    Args:
        url: Base URL of the application
        proxies: List of proxies to test from
        endpoints: List of endpoints to test
        services: List of external services to test
        timeout: Timeout in seconds
        
    Returns:
        Test results
    """
    results = {
        "base_url": url,
        "timestamp": datetime.now().isoformat(),
        "proxies_tested": len(proxies),
        "proxy_details": proxies,
        "app_endpoints": [],
        "external_services": [],
        "summary": {
            "app_success_rate": 0,
            "services_success_rate": 0,
            "blocked_services": [],
            "avg_latency_ms": 0,
            "overall_status": "Unknown"
        }
    }
    
    # Test app endpoints from each proxy
    for proxy in proxies:
        logger.info(f"Testing application endpoints via {proxy['location']} ({proxy['ip']})")
        
        for endpoint in endpoints:
            logger.info(f"  Testing endpoint: {endpoint['name']} ({endpoint['path']})")
            result = await test_endpoint(url, endpoint, proxy, timeout)
            results["app_endpoints"].append(result.to_dict())
            
            if result.is_accessible:
                logger.info(f"    SUCCESS: {result.status_code} in {result.response_time * 1000:.2f}ms")
            else:
                logger.warning(f"    FAILED: {result.error or f'Status: {result.status_code}'}")
    
    # Test external services from each proxy
    for proxy in proxies:
        logger.info(f"Testing external services via {proxy['location']} ({proxy['ip']})")
        
        for service in services:
            logger.info(f"  Testing service: {service['name']} ({service['url']})")
            result = await test_external_service(service, proxy, timeout)
            results["external_services"].append(result.to_dict())
            
            if result.is_accessible:
                logger.info(f"    SUCCESS: {result.status_code} in {result.response_time * 1000:.2f}ms")
            else:
                level = logging.WARNING if service.get("required", True) else logging.INFO
                logger.log(level, f"    {'FAILED' if service.get('required', True) else 'SKIPPED'}: {result.error or f'Status: {result.status_code}'}")
    
    # Calculate statistics
    app_results = results["app_endpoints"]
    service_results = results["external_services"]
    
    # App success rate
    successful_app_endpoints = [r for r in app_results if r["success"] and r["status_code"] in SUCCESS_STATUS_CODES]
    results["summary"]["app_success_rate"] = round(len(successful_app_endpoints) / len(app_results) * 100, 2) if app_results else 0
    
    # Service success rate (only count required services)
    required_services = [r for r in service_results if r["required"]]
    successful_services = [r for r in required_services if r["success"] and r["status_code"] in SUCCESS_STATUS_CODES]
    results["summary"]["services_success_rate"] = round(len(successful_services) / len(required_services) * 100, 2) if required_services else 0
    
    # List of blocked services
    blocked_services = [r["name"] for r in service_results if r["required"] and (not r["success"] or r["status_code"] not in SUCCESS_STATUS_CODES)]
    results["summary"]["blocked_services"] = blocked_services
    
    # Average latency
    successful_requests = [r for r in app_results + service_results if r["success"] and r["response_time_ms"]]
    avg_latency = sum(r["response_time_ms"] for r in successful_requests) / len(successful_requests) if successful_requests else 0
    results["summary"]["avg_latency_ms"] = round(avg_latency, 2)
    
    # Overall status
    if results["summary"]["app_success_rate"] > 90 and results["summary"]["services_success_rate"] > 90 and not blocked_services:
        results["summary"]["overall_status"] = "Excellent"
    elif results["summary"]["app_success_rate"] > 80 and results["summary"]["services_success_rate"] > 80 and len(blocked_services) <= 1:
        results["summary"]["overall_status"] = "Good"
    elif results["summary"]["app_success_rate"] > 60 and results["summary"]["services_success_rate"] > 60:
        results["summary"]["overall_status"] = "Fair"
    elif results["summary"]["app_success_rate"] > 40 and results["summary"]["services_success_rate"] > 40:
        results["summary"]["overall_status"] = "Poor"
    else:
        results["summary"]["overall_status"] = "Critical"
    
    return results


def generate_report(results: Dict[str, Any], output_file: Optional[str] = None):
    """
    Generate a readable report from the test results.
    
    Args:
        results: Test results
        output_file: Output file to write report to (optional)
    """
    # Save raw JSON data if output file specified
    if output_file:
        with open(output_file, 'w') as f:
            json.dump(results, f, indent=2)
        logger.info(f"Raw results saved to {output_file}")
    
    # Print summary
    print("\n=== Iran Connectivity Test Results ===")
    print(f"Application URL: {results['base_url']}")
    print(f"Tested from: {results['proxies_tested']} Iranian locations")
    print(f"Date: {results['timestamp']}")
    print("\nSummary:")
    print(f"  Overall Status: {results['summary']['overall_status']}")
    print(f"  Application Success Rate: {results['summary']['app_success_rate']}%")
    print(f"  External Services Success Rate: {results['summary']['services_success_rate']}%")
    print(f"  Average Latency: {results['summary']['avg_latency_ms']} ms")
    
    if results["summary"]["blocked_services"]:
        print("\nBlocked Services:")
        for service in results["summary"]["blocked_services"]:
            print(f"  - {service}")
    
    # Print application endpoints table
    print("\nApplication Endpoints:")
    app_data = []
    for result in results["app_endpoints"]:
        status = f"{result['status_code']}" if result['status_code'] else "Failed"
        if not result['success']:
            status = f"Error: {result['error']}"
        
        app_data.append([
            result['name'],
            result['proxy'],
            "✅" if result['success'] and result['status_code'] in SUCCESS_STATUS_CODES else "❌",
            status,
            f"{result['response_time_ms']} ms" if result['response_time_ms'] else "N/A"
        ])
    
    print(tabulate(app_data, headers=["Endpoint", "Location", "Access", "Status", "Latency"]))
    
    # Print external services table
    print("\nExternal Services:")
    services_data = []
    for result in results["external_services"]:
        status = f"{result['status_code']}" if result['status_code'] else "Failed"
        if not result['success']:
            status = f"Error: {result['error']}"
        
        services_data.append([
            result['name'],
            result['proxy'],
            "✅" if result['success'] and result['status_code'] in SUCCESS_STATUS_CODES else "❌",
            status,
            "Yes" if result['required'] else "No",
            f"{result['response_time_ms']} ms" if result['response_time_ms'] else "N/A"
        ])
    
    print(tabulate(services_data, headers=["Service", "Location", "Access", "Status", "Required", "Latency"]))
    
    # Print recommendations based on results
    print("\nRecommendations:")
    
    if results["summary"]["app_success_rate"] < 80:
        print("  - Application accessibility in Iran needs improvement")
        
    if results["summary"]["services_success_rate"] < 80:
        print("  - Some external services are not accessible from Iran, consider alternatives")
        
    for service in results["summary"]["blocked_services"]:
        print(f"  - Find an alternative for {service} or a fallback mechanism")
        
    if results["summary"]["avg_latency_ms"] > 500:
        print("  - Application performance in Iran is suboptimal. Consider CDN or local caching")


def parse_args():
    """Parse command-line arguments."""
    parser = argparse.ArgumentParser(description="Iran Network Connectivity Test")
    parser.add_argument(
        "--url", "-u",
        required=True,
        help="Base URL of the application to test"
    )
    parser.add_argument(
        "--output", "-o",
        help="Output file for JSON report"
    )
    parser.add_argument(
        "--timeout", "-t",
        type=int,
        default=10,
        help="Timeout in seconds for each request (default: 10)"
    )
    parser.add_argument(
        "--verbose", "-v",
        action="store_true",
        help="Enable verbose output"
    )
    return parser.parse_args()


async def main_async():
    """Async main function."""
    args = parse_args()
    
    if args.verbose:
        logger.setLevel(logging.DEBUG)
    
    # Validate URL
    try:
        parsed_url = urlparse(args.url)
        if not parsed_url.scheme or not parsed_url.netloc:
            raise ValueError("Invalid URL")
    except Exception:
        logger.error(f"Invalid URL: {args.url}")
        sys.exit(1)
    
    logger.info(f"Starting Iran connectivity test for {args.url}")
    logger.info(f"Using {len(IRAN_PROXIES)} Iranian proxies")
    
    # Run tests
    results = await run_tests(
        url=args.url,
        proxies=IRAN_PROXIES,
        endpoints=APP_ENDPOINTS,
        services=EXTERNAL_SERVICES,
        timeout=args.timeout
    )
    
    # Generate report
    generate_report(results, args.output)
    
    # Exit with error code if critical issues
    if results["summary"]["overall_status"] in ["Critical", "Poor"]:
        sys.exit(1)


def main():
    """Main function."""
    asyncio.run(main_async())


if __name__ == "__main__":
    main() 