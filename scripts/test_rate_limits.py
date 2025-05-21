#!/usr/bin/env python
"""
Test script for rate limit configuration in the API.
This will:
1. Test regular endpoint rate limits
2. Verify the allowlist for admin IPs works
3. Confirm health check endpoints are never rate-limited

Usage:
    python scripts/test_rate_limits.py [--url https://your-api-url]
"""

import argparse
import asyncio
import time
import sys
from typing import Dict, List, Optional, Tuple
import aiohttp
import json


class Colors:
    """Terminal colors for output formatting."""
    HEADER = '\033[95m'
    OKBLUE = '\033[94m'
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'


async def test_endpoint_rate_limit(
    session: aiohttp.ClientSession,
    url: str,
    endpoint: str,
    method: str = "GET",
    request_count: int = 20,
    headers: Optional[Dict[str, str]] = None,
    data: Optional[Dict] = None
) -> Tuple[bool, List[int]]:
    """
    Test rate limiting for a specific endpoint.
    
    Args:
        session: HTTP client session
        url: Base API URL
        endpoint: API endpoint to test
        method: HTTP method to use
        request_count: Number of requests to send
        headers: Optional HTTP headers
        data: Optional request body data
        
    Returns:
        Tuple containing:
        - Whether rate limiting was triggered
        - List of status codes from all requests
    """
    full_url = f"{url}{endpoint}"
    headers = headers or {}
    status_codes = []
    
    print(f"\n{Colors.HEADER}Testing {method} {endpoint} with {request_count} requests{Colors.ENDC}")
    
    rate_limited = False
    for i in range(request_count):
        try:
            start_time = time.time()
            
            if method == "GET":
                resp = await session.get(full_url, headers=headers)
            elif method == "POST":
                resp = await session.post(full_url, headers=headers, json=data)
            else:
                print(f"{Colors.FAIL}Unsupported method: {method}{Colors.ENDC}")
                return False, []
            
            status = resp.status
            status_codes.append(status)
            
            # Check for rate limit headers
            remaining = resp.headers.get("X-RateLimit-Remaining", "N/A")
            limit = resp.headers.get("X-RateLimit-Limit", "N/A")
            
            # Check if we got rate limited
            if status == 429:
                rate_limited = True
                retry_after = resp.headers.get("Retry-After", "unknown")
                print(f"{Colors.WARNING}Request {i+1}: Rate limited (429). Retry after: {retry_after}s{Colors.ENDC}")
            else:
                elapsed = time.time() - start_time
                print(f"Request {i+1}: Status {status}, Remaining: {remaining}/{limit}, Time: {elapsed:.3f}s")
            
            # Small delay to make output readable
            await asyncio.sleep(0.1)
            
        except Exception as e:
            print(f"{Colors.FAIL}Error on request {i+1}: {str(e)}{Colors.ENDC}")
            status_codes.append(0)  # Use 0 to indicate error
    
    # Summary
    success_count = status_codes.count(200)
    rate_limit_count = status_codes.count(429)
    print(f"\n{Colors.BOLD}Summary:{Colors.ENDC}")
    print(f"  Successful requests: {success_count}/{request_count}")
    print(f"  Rate limited requests: {rate_limit_count}/{request_count}")
    
    return rate_limited, status_codes


async def test_allowlisted_ip(
    session: aiohttp.ClientSession,
    url: str,
    endpoint: str,
    allow_listed_ip: str = "10.0.0.1"
) -> bool:
    """Test if requests with an allowlisted IP bypass rate limiting."""
    headers = {
        "X-Forwarded-For": allow_listed_ip,
        "Content-Type": "application/json"
    }
    
    print(f"\n{Colors.HEADER}Testing allowlisted IP {allow_listed_ip} on {endpoint}{Colors.ENDC}")
    
    # Send a large number of requests that would normally trigger rate limiting
    _, status_codes = await test_endpoint_rate_limit(
        session=session,
        url=url,
        endpoint=endpoint,
        method="GET",
        request_count=50,  # High number to ensure we'd hit the limit
        headers=headers
    )
    
    # If we didn't get any 429 responses, the allowlist is working
    if 429 not in status_codes:
        print(f"{Colors.OKGREEN}Allowlisted IP bypassed rate limiting successfully!{Colors.ENDC}")
        return True
    else:
        print(f"{Colors.FAIL}Allowlisted IP still got rate limited!{Colors.ENDC}")
        return False


async def test_health_endpoint_exempt(
    session: aiohttp.ClientSession,
    url: str,
    health_endpoint: str = "/api/v1/health"
) -> bool:
    """Test if health check endpoint is exempt from rate limiting."""
    print(f"\n{Colors.HEADER}Testing health endpoint exemption for {health_endpoint}{Colors.ENDC}")
    
    # Send a large number of requests to the health endpoint
    _, status_codes = await test_endpoint_rate_limit(
        session=session,
        url=url,
        endpoint=health_endpoint,
        method="GET",
        request_count=50  # High number to ensure we'd hit limit if not exempt
    )
    
    # If we didn't get any 429 responses, the health endpoint is exempt
    if 429 not in status_codes:
        print(f"{Colors.OKGREEN}Health endpoint is correctly exempt from rate limiting!{Colors.ENDC}")
        return True
    else:
        print(f"{Colors.FAIL}Health endpoint is incorrectly rate limited!{Colors.ENDC}")
        return False


async def main():
    """Run the rate limit tests."""
    parser = argparse.ArgumentParser(description="Test API rate limiting")
    parser.add_argument(
        "--url", 
        type=str, 
        default="http://localhost:8000",
        help="Base URL of the API to test"
    )
    parser.add_argument(
        "--auth-token",
        type=str,
        help="Optional auth token to use for authenticated endpoints"
    )
    
    args = parser.parse_args()
    url = args.url.rstrip("/")
    
    auth_headers = {}
    if args.auth_token:
        auth_headers = {"Authorization": f"Bearer {args.auth_token}"}
    
    print(f"{Colors.BOLD}Rate Limit Test Tool{Colors.ENDC}")
    print(f"Testing against API at: {url}")
    
    # Create a shared HTTP session
    async with aiohttp.ClientSession() as session:
        # Test 1: Regular endpoint rate limiting
        triggered, _ = await test_endpoint_rate_limit(
            session=session,
            url=url,
            endpoint="/api/v1/auth/login",
            method="POST",
            request_count=15,  # Should trigger rate limit (10/5min)
            data={"email": "test@example.com", "password": "wrong_password"}
        )
        
        # Test 2: Allowlisted IP should bypass rate limiting
        bypassed = await test_allowlisted_ip(
            session=session,
            url=url,
            endpoint="/api/v1/auth/login"
        )
        
        # Test 3: Health endpoint should be exempt
        health_exempt = await test_health_endpoint_exempt(
            session=session,
            url=url
        )
        
        # Overall report
        print(f"\n{Colors.BOLD}Overall Test Report:{Colors.ENDC}")
        print(f"1. Regular Rate Limiting: {'✓' if triggered else '✗'}")
        print(f"2. IP Allowlist Bypass: {'✓' if bypassed else '✗'}")
        print(f"3. Health Endpoint Exempt: {'✓' if health_exempt else '✗'}")
        
        success = triggered and bypassed and health_exempt
        print(f"\n{Colors.OKGREEN if success else Colors.FAIL}Overall Result: {'SUCCESS' if success else 'FAILURE'}{Colors.ENDC}")
        
        return 0 if success else 1


if __name__ == "__main__":
    try:
        result = asyncio.run(main())
        sys.exit(result)
    except KeyboardInterrupt:
        print("\nTest interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n{Colors.FAIL}Error: {str(e)}{Colors.ENDC}")
        sys.exit(1) 