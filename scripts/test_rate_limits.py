#!/usr/bin/env python
"""
Rate Limit Testing Utility

This script tests the rate limiting functionality of an API by sending multiple
requests to a specified endpoint and analyzing the responses.

Usage:
    python test_rate_limits.py --url https://api.example.com/endpoint --requests 150 --delay 0.05 --token your_bearer_token
"""

import asyncio
import argparse
import sys
import time
from datetime import datetime
from typing import Dict, List, Any, Optional, Tuple
from collections import Counter
import aiohttp
from tqdm import tqdm
from tabulate import tabulate


async def test_endpoint(
    url: str,
    num_requests: int,
    delay: float = 0.1,
    token: Optional[str] = None,
    progress_bar: Optional[tqdm] = None
) -> List[Dict[str, Any]]:
    """
    Send multiple requests to an endpoint and collect the responses.
    
    Args:
        url: The URL to test
        num_requests: Number of requests to send
        delay: Delay between requests in seconds
        token: Optional bearer token for authentication
        progress_bar: Optional progress bar to update
        
    Returns:
        List of response data containing status code, headers, and timing information
    """
    headers = {}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    results = []
    
    async with aiohttp.ClientSession() as session:
        for i in range(num_requests):
            start_time = time.time()
            try:
                async with session.get(url, headers=headers) as response:
                    response_data = {
                        "status": response.status,
                        "headers": dict(response.headers),
                        "request_time": time.time() - start_time,
                        "timestamp": datetime.now().isoformat(),
                    }
                    
                    # If response is JSON, include it
                    try:
                        response_data["body"] = await response.json()
                    except:
                        response_data["body"] = await response.text()
            except Exception as e:
                response_data = {
                    "status": "error",
                    "error": str(e),
                    "request_time": time.time() - start_time,
                    "timestamp": datetime.now().isoformat(),
                }
            
            results.append(response_data)
            
            if progress_bar:
                progress_bar.update(1)
                
            if i < num_requests - 1:  # Don't delay after the last request
                await asyncio.sleep(delay)
    
    return results


def analyze_results(results: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Analyze the results of the rate limit test.
    
    Args:
        results: List of response data from test_endpoint
        
    Returns:
        Dictionary with analysis of the results
    """
    # Count status codes
    status_counts = Counter([r["status"] for r in results])
    
    # Calculate timing statistics
    request_times = [r["request_time"] for r in results if "request_time" in r]
    avg_time = sum(request_times) / len(request_times) if request_times else 0
    max_time = max(request_times) if request_times else 0
    min_time = min(request_times) if request_times else 0
    
    # Find examples of responses with rate limit headers
    rate_limited_response = None
    for r in results:
        if r["status"] == 429:
            rate_limited_response = r
            break
    
    # Find a successful response
    successful_response = None
    for r in results:
        if r["status"] == 200:
            successful_response = r
            break
    
    return {
        "status_counts": status_counts,
        "timing": {
            "avg_ms": avg_time * 1000,
            "min_ms": min_time * 1000,
            "max_ms": max_time * 1000,
        },
        "rate_limited_response": rate_limited_response,
        "successful_response": successful_response,
    }


def print_rate_limit_headers(headers: Dict[str, str]) -> None:
    """Print rate limit related headers in a readable format."""
    rate_limit_headers = {
        k: v for k, v in headers.items() 
        if k.lower().startswith(("x-ratelimit", "retry-after"))
    }
    
    if rate_limit_headers:
        print("\nRate Limit Headers:")
        for header, value in rate_limit_headers.items():
            print(f"  {header}: {value}")
    else:
        print("\nNo rate limit headers found.")


def main():
    """Main entry point for the script."""
    parser = argparse.ArgumentParser(description="Test API rate limiting")
    parser.add_argument("--url", required=True, help="URL to test")
    parser.add_argument("--requests", type=int, default=100, help="Number of requests to send")
    parser.add_argument("--delay", type=float, default=0.1, help="Delay between requests in seconds")
    parser.add_argument("--token", help="Bearer token for authentication")
    
    args = parser.parse_args()
    
    print(f"Testing rate limits on {args.url}")
    print(f"Sending {args.requests} requests with {args.delay}s delay between each request")
    
    # Progress bar
    with tqdm(total=args.requests, desc="Sending requests") as progress_bar:
        # Run the test
        results = asyncio.run(test_endpoint(
            args.url, 
            args.requests, 
            args.delay, 
            args.token,
            progress_bar
        ))
    
    # Analyze results
    analysis = analyze_results(results)
    
    # Print status code summary
    status_counts = analysis["status_counts"]
    total_requests = sum(status_counts.values())
    
    status_table = []
    for status, count in sorted(status_counts.items()):
        percentage = (count / total_requests) * 100
        status_table.append([status, count, f"{percentage:.1f}%"])
    
    print("\nResponse Status Summary:")
    print(tabulate(status_table, headers=["Status", "Count", "Percentage"], tablefmt="grid"))
    
    # Print timing information
    timing = analysis["timing"]
    print(f"\nRequest Timing:")
    print(f"  Average: {timing['avg_ms']:.2f}ms")
    print(f"  Minimum: {timing['min_ms']:.2f}ms")
    print(f"  Maximum: {timing['max_ms']:.2f}ms")
    
    # Print example of a successful response headers
    successful_response = analysis["successful_response"]
    if successful_response:
        print("\n== Example of a Successful Response ==")
        print(f"Status: {successful_response['status']}")
        print_rate_limit_headers(successful_response["headers"])
    
    # Print example of a rate limited response
    rate_limited_response = analysis["rate_limited_response"]
    if rate_limited_response:
        print("\n== Example of a Rate Limited Response ==")
        print(f"Status: {rate_limited_response['status']}")
        print_rate_limit_headers(rate_limited_response["headers"])
        if "body" in rate_limited_response:
            print("\nResponse Body:")
            print(rate_limited_response["body"])
    
    # Summary
    success_count = status_counts.get(200, 0)
    rate_limited_count = status_counts.get(429, 0)
    
    print("\nSummary:")
    print(f"  Total Requests: {total_requests}")
    print(f"  Successful: {success_count} ({(success_count/total_requests)*100:.1f}%)")
    print(f"  Rate Limited: {rate_limited_count} ({(rate_limited_count/total_requests)*100:.1f}%)")
    

if __name__ == "__main__":
    main() 