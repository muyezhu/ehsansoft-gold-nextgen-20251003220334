#!/usr/bin/env python3
"""
Redis Rate Limiting Test Client

A client script for testing the rate limiting functionality of the API.
Makes requests to the rate-limited endpoints and reports on success/failure.

Usage:
    python test_rate_limit_client.py [options]

Examples:
    # Test the standard rate limited endpoint (10 req/min)
    python test_rate_limit_client.py --endpoint standard --count 15

    # Test the strict rate limited endpoint (5 req/min) with forced 0.5s delay
    python test_rate_limit_client.py --endpoint strict --count 10 --delay 0.5

    # Test multiple endpoints in sequence with detailed output
    python test_rate_limit_client.py --endpoints standard,strict,lenient --detailed

Options:
    --server URL      Server URL (default: http://localhost:5000)
    --endpoint TYPE   Type of endpoint to test: standard, strict, very-strict, lenient, public
    --endpoints LIST  Comma-separated list of endpoints to test
    --count N         Number of requests to make (default: 20)
    --delay SEC       Delay between requests in seconds (default: 0.1)
    --client-id ID    Custom client ID for testing (default: random UUID)
    --detailed        Show detailed output for each request
    --graph           Display a simple ASCII graph of results
    --json            Output results in JSON format
    --clear           Clear the screen before running tests
"""

import argparse
import json
import random
import sys
import time
import uuid
from datetime import datetime
from typing import Dict, List, Any, Optional, Tuple

try:
    import requests
    from requests.exceptions import RequestException
    from rich.console import Console
    from rich.progress import Progress, TextColumn, BarColumn, TimeElapsedColumn, TaskID
    from rich.table import Table
except ImportError:
    print("Required packages not found. Please install them using:")
    print("pip install requests rich")
    exit(1)
    
# Initialize console
console = Console()

def parse_args() -> argparse.Namespace:
    """Parse command line arguments."""
    parser = argparse.ArgumentParser(description="Test client for Redis-based rate limiting")
    
    # Server options
    parser.add_argument("--server", type=str, default="http://localhost:5000",
                      help="Server URL (default: http://localhost:5000)")
    
    # Endpoint options
    endpoint_group = parser.add_mutually_exclusive_group()
    endpoint_group.add_argument("--endpoint", type=str, default="standard",
                              choices=["standard", "strict", "very-strict", "lenient", "public", "status"],
                              help="Endpoint to test")
    endpoint_group.add_argument("--endpoints", type=str,
                              help="Comma-separated list of endpoints to test")
    
    # Request options
    parser.add_argument("--count", type=int, default=20,
                      help="Number of requests to make (default: 20)")
    parser.add_argument("--delay", type=float, default=0.1,
                      help="Delay between requests in seconds (default: 0.1)")
    parser.add_argument("--timeout", type=float, default=5.0,
                      help="Request timeout in seconds (default: 5.0)")
    parser.add_argument("--client-id", type=str, default=None,
                      help="Custom client ID for testing (default: random UUID)")
    
    # Output options
    parser.add_argument("--detailed", action="store_true",
                      help="Show detailed output for each request")
    parser.add_argument("--graph", action="store_true",
                      help="Display a simple ASCII graph of results")
    parser.add_argument("--json", action="store_true",
                      help="Output results in JSON format")
    parser.add_argument("--clear", action="store_true",
                      help="Clear the screen before running tests")
    
    return parser.parse_args()

def make_request(url: str, client_id: str, timeout: float) -> Tuple[requests.Response, float]:
    """Make a request to the given URL and return the response and elapsed time."""
    headers = {"X-Test-Client-ID": client_id}
    start_time = time.time()
    response = requests.get(url, headers=headers, timeout=timeout)
    elapsed = time.time() - start_time
    return response, elapsed

def get_rate_limit_info(response: requests.Response) -> Dict[str, Any]:
    """Extract rate limit information from response headers."""
    return {
        "limit": int(response.headers.get("X-RateLimit-Limit", 0)),
        "remaining": int(response.headers.get("X-RateLimit-Remaining", 0)),
        "reset": int(response.headers.get("X-RateLimit-Reset", 0)),
        "retry_after": int(response.headers.get("Retry-After", 0)) if "Retry-After" in response.headers else None
    }

def test_endpoint(
    server: str,
    endpoint: str,
    count: int,
    delay: float,
    client_id: str,
    timeout: float,
    detailed: bool,
    progress: Optional[Progress] = None,
    task_id: Optional[TaskID] = None
) -> Dict[str, Any]:
    """Test a specific endpoint with the given parameters."""
    url = f"{server}/api/{endpoint}"
    results = {
        "endpoint": endpoint,
        "url": url,
        "total_requests": count,
        "successful_requests": 0,
        "rate_limited_requests": 0,
        "failed_requests": 0,
        "avg_response_time": 0,
        "requests": []
    }
    
    total_time = 0
    
    for i in range(count):
        if progress:
            progress.update(task_id, advance=1)
            
        try:
            response, elapsed = make_request(url, client_id, timeout)
            total_time += elapsed
            
            request_result = {
                "request_num": i + 1,
                "timestamp": datetime.now().isoformat(),
                "status_code": response.status_code,
                "response_time": round(elapsed * 1000, 2),  # ms
                "rate_limit_info": get_rate_limit_info(response)
            }
            
            if response.status_code == 200:
                results["successful_requests"] += 1
                request_result["result"] = "success"
            elif response.status_code == 429:
                results["rate_limited_requests"] += 1
                request_result["result"] = "rate_limited"
                retry_after = response.headers.get("Retry-After")
                request_result["retry_after"] = retry_after
            else:
                results["failed_requests"] += 1
                request_result["result"] = "error"
                request_result["error"] = response.text
                
            if detailed:
                if request_result["result"] == "success":
                    console.print(f"[green]✓[/green] Request {i+1}/{count} - [bold]Success[/bold] - Remaining: {request_result['rate_limit_info']['remaining']}")
                elif request_result["result"] == "rate_limited":
                    console.print(f"[yellow]![/yellow] Request {i+1}/{count} - [bold]Rate Limited[/bold] - Retry after: {request_result['retry_after']}s")
                else:
                    console.print(f"[red]✗[/red] Request {i+1}/{count} - [bold]Error[/bold]: {response.status_code}")
                    
            results["requests"].append(request_result)
            
        except RequestException as e:
            results["failed_requests"] += 1
            request_result = {
                "request_num": i + 1,
                "timestamp": datetime.now().isoformat(),
                "result": "error",
                "error": str(e)
            }
            results["requests"].append(request_result)
            
            if detailed:
                console.print(f"[red]✗[/red] Request {i+1}/{count} - [bold]Connection Error[/bold]: {str(e)}")
                
        # Apply delay between requests
        if i < count - 1:
            time.sleep(delay)
    
    # Calculate average response time
    if count - results["failed_requests"] > 0:
        results["avg_response_time"] = round(total_time * 1000 / (count - results["failed_requests"]), 2)  # ms
    
    return results

def display_summary(results: Dict[str, Any]) -> None:
    """Display a summary of the test results."""
    endpoint = results["endpoint"]
    
    table = Table(title=f"Test Results for endpoint: [bold cyan]/api/{endpoint}[/bold cyan]")
    table.add_column("Metric", style="dim")
    table.add_column("Value", justify="right")
    table.add_column("Percentage", justify="right")
    
    total = results["total_requests"]
    
    table.add_row(
        "Total Requests", 
        str(total), 
        "100%"
    )
    table.add_row(
        "Successful", 
        str(results["successful_requests"]), 
        f"{results['successful_requests']/total*100:.1f}%" if total > 0 else "0%"
    )
    table.add_row(
        "Rate Limited", 
        str(results["rate_limited_requests"]), 
        f"{results['rate_limited_requests']/total*100:.1f}%" if total > 0 else "0%"
    )
    table.add_row(
        "Failed", 
        str(results["failed_requests"]), 
        f"{results['failed_requests']/total*100:.1f}%" if total > 0 else "0%"
    )
    table.add_row(
        "Avg Response Time", 
        f"{results['avg_response_time']} ms", 
        ""
    )
    
    console.print(table)
    
    if results.get("graph", False):
        display_graph(results)

def display_graph(results: Dict[str, Any]) -> None:
    """Display a simple ASCII graph of rate limiting."""
    console.print("\n[bold]Rate Limiting Visualization:[/bold]")
    
    if not results["requests"]:
        console.print("[yellow]No request data available for graph[/yellow]")
        return
    
    for req in results["requests"]:
        if req["result"] == "success":
            remaining = req["rate_limit_info"]["remaining"]
            limit = req["rate_limit_info"]["limit"]
            bar_length = 30
            filled_length = int(remaining * bar_length / limit) if limit > 0 else 0
            bar = "█" * filled_length + "░" * (bar_length - filled_length)
            console.print(f"Request {req['request_num']:2d}: {bar} {remaining}/{limit} remaining")
        elif req["result"] == "rate_limited":
            console.print(f"Request {req['request_num']:2d}: [yellow]RATE LIMITED[/yellow] (Retry after: {req.get('retry_after', 'N/A')}s)")
        else:
            console.print(f"Request {req['request_num']:2d}: [red]ERROR[/red]")

def main() -> None:
    """Main function to run the test client."""
    args = parse_args()
    
    if args.clear:
        console.clear()
    
    # Set client ID
    client_id = args.client_id if args.client_id else str(uuid.uuid4())
    
    # Determine which endpoints to test
    endpoints = []
    if args.endpoints:
        endpoints = args.endpoints.split(",")
    else:
        endpoints = [args.endpoint]
    
    console.print(f"[bold cyan]Redis Rate Limiting Test Client[/bold cyan]")
    console.print(f"Server: [bold]{args.server}[/bold]")
    console.print(f"Client ID: [dim]{client_id}[/dim]")
    console.print(f"Testing endpoints: [bold]{', '.join(['/api/' + ep for ep in endpoints])}[/bold]")
    console.print(f"Requests per endpoint: [bold]{args.count}[/bold] with {args.delay}s delay\n")
    
    all_results = []
    
    # Test server connection first
    try:
        response = requests.get(f"{args.server}/api/status", timeout=args.timeout)
        if response.status_code == 200:
            console.print(f"[green]✓[/green] Server connection successful\n")
        else:
            console.print(f"[yellow]![/yellow] Server responded with status code {response.status_code}\n")
    except RequestException as e:
        console.print(f"[red]✗[/red] Failed to connect to server: {str(e)}")
        sys.exit(1)
    
    # Run tests for each endpoint
    with Progress(
        TextColumn("[progress.description]{task.description}"),
        BarColumn(),
        TextColumn("[progress.percentage]{task.percentage:>3.0f}%"),
        TimeElapsedColumn(),
    ) as progress:
        for endpoint in endpoints:
            task_description = f"Testing /api/{endpoint}"
            task_id = progress.add_task(task_description, total=args.count)
            
            console.print(f"\n[bold]Testing endpoint:[/bold] /api/{endpoint}")
            
            results = test_endpoint(
                server=args.server,
                endpoint=endpoint,
                count=args.count,
                delay=args.delay,
                client_id=client_id,
                timeout=args.timeout,
                detailed=args.detailed,
                progress=progress,
                task_id=task_id
            )
            
            all_results.append(results)
    
    # Display summaries
    for results in all_results:
        console.print()
        display_summary(results)
        
        if args.graph:
            display_graph(results)
    
    # Output JSON if requested
    if args.json:
        json_output = {
            "timestamp": datetime.now().isoformat(),
            "server": args.server,
            "client_id": client_id,
            "results": all_results
        }
        console.print("\n[bold]JSON Output:[/bold]")
        console.print(json.dumps(json_output, indent=2))

if __name__ == "__main__":
    main() 