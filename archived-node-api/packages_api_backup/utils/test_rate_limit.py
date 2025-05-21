#!/usr/bin/env python3
"""
Utility script to test rate limiting middleware.

This script sends a configurable number of requests to a specified endpoint
to test rate limiting behavior.
"""

import asyncio
import argparse
import time
import json
from datetime import datetime
from typing import Dict, List, Any, Optional, Tuple
import aiohttp
from rich.console import Console
from rich.table import Table

console = Console()

async def make_request(
    session: aiohttp.ClientSession, 
    url: str, 
    headers: Optional[Dict[str, str]] = None
) -> Tuple[Dict[str, Any], Dict[str, str], float]:
    """Make a request and return response data, headers and time taken."""
    start_time = time.time()
    
    try:
        async with session.get(url, headers=headers) as response:
            elapsed = time.time() - start_time
            
            # Get response headers
            headers = {k.lower(): v for k, v in response.headers.items()}
            
            # Get response data
            try:
                data = await response.json()
            except:
                data = {"status": response.status, "text": await response.text()}
                
            return data, headers, elapsed
    except Exception as e:
        elapsed = time.time() - start_time
        return {"error": str(e)}, {}, elapsed

def get_rate_info(headers: Dict[str, str]) -> Dict[str, Any]:
    """Extract rate limit information from response headers."""
    return {
        "limit": headers.get("x-ratelimit-limit"),
        "remaining": headers.get("x-ratelimit-remaining"),
        "reset": headers.get("x-ratelimit-reset"),
        "retry_after": headers.get("retry-after")
    }

def format_timestamp(timestamp: Optional[str]) -> str:
    """Format a Unix timestamp into a human-readable format."""
    if not timestamp:
        return "N/A"
    
    try:
        ts = int(timestamp)
        dt = datetime.fromtimestamp(ts)
        return dt.strftime("%H:%M:%S")
    except:
        return timestamp

def print_summary(results: List[Dict[str, Any]]) -> None:
    """Print a summary of the rate limit test results."""
    table = Table(title="Rate Limit Test Results")
    
    table.add_column("Request #", justify="right", style="cyan")
    table.add_column("Status", justify="center")
    table.add_column("Time (ms)", justify="right")
    table.add_column("Limit", justify="center")
    table.add_column("Remaining", justify="center")
    table.add_column("Reset At", justify="center")
    table.add_column("Retry After", justify="center")
    
    for i, result in enumerate(results, 1):
        status = result["status"]
        time_ms = f"{result['time'] * 1000:.1f}"
        
        # Format status with color
        status_str = str(status)
        if 200 <= status < 300:
            status_style = "green"
        elif status == 429:
            status_style = "red"
        else:
            status_style = "yellow"
        
        status_formatted = f"[{status_style}]{status_str}[/{status_style}]"
        
        table.add_row(
            str(i),
            status_formatted,
            time_ms,
            result.get("limit", "N/A"),
            result.get("remaining", "N/A"),
            result.get("reset", "N/A"),
            result.get("retry_after", "N/A")
        )
    
    console.print(table)
    
    # Print rate limit hit statistics
    total = len(results)
    successes = sum(1 for r in results if 200 <= r["status"] < 300)
    rate_limited = sum(1 for r in results if r["status"] == 429)
    
    console.print(f"\nTotal Requests: {total}")
    console.print(f"Successful: {successes} ({successes/total*100:.1f}%)")
    console.print(f"Rate Limited: {rate_limited} ({rate_limited/total*100:.1f}%)")

async def main():
    parser = argparse.ArgumentParser(description="Test rate limiting against an API endpoint.")
    parser.add_argument("url", help="URL to test against")
    parser.add_argument("-n", "--num-requests", type=int, default=100, help="Number of requests to send")
    parser.add_argument("-c", "--concurrency", type=int, default=5, help="Number of concurrent requests")
    parser.add_argument("-d", "--delay", type=float, default=0.01, help="Delay between batches of requests (seconds)")
    parser.add_argument("-H", "--header", action="append", help="Additional headers in format 'key:value'", default=[])
    
    args = parser.parse_args()
    
    # Process headers
    headers = {}
    for header in args.header:
        if ":" in header:
            key, value = header.split(":", 1)
            headers[key.strip()] = value.strip()
    
    console.print(f"[bold]Rate Limit Test[/bold]")
    console.print(f"Target URL: {args.url}")
    console.print(f"Requests: {args.num_requests}")
    console.print(f"Concurrency: {args.concurrency}")
    console.print(f"Delay between batches: {args.delay} seconds")
    console.print()
    
    # Start test
    results = []
    
    async with aiohttp.ClientSession() as session:
        for i in range(0, args.num_requests, args.concurrency):
            # Create batch of requests
            batch_size = min(args.concurrency, args.num_requests - i)
            batch = [make_request(session, args.url, headers) for _ in range(batch_size)]
            
            # Execute batch
            batch_results = await asyncio.gather(*batch)
            
            # Process results
            for data, response_headers, elapsed in batch_results:
                status = data.get("status", 200) if isinstance(data, dict) else 200
                
                # Extract rate limit info
                rate_info = get_rate_info(response_headers)
                
                results.append({
                    "status": status,
                    "time": elapsed,
                    "limit": rate_info["limit"],
                    "remaining": rate_info["remaining"],
                    "reset": format_timestamp(rate_info["reset"]),
                    "retry_after": rate_info["retry_after"]
                })
                
                # Print progress
                if len(results) % 10 == 0:
                    console.print(f"Completed {len(results)}/{args.num_requests} requests...")
            
            # Add delay between batches
            if args.delay > 0 and i + batch_size < args.num_requests:
                await asyncio.sleep(args.delay)
    
    # Print results
    print_summary(results)

if __name__ == "__main__":
    asyncio.run(main()) 