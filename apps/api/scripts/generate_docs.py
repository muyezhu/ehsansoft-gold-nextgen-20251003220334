#!/usr/bin/env python
"""
Generate API documentation, including Postman collection and developer guides.

This script coordinates the generation of:
1. Postman collection and environment files
2. Developer guide markdown files
3. Sets up necessary directories and files for API documentation
"""
import os
import sys
import subprocess
import shutil
from pathlib import Path

# Add parent directory to path to allow importing from the app
sys.path.append(str(Path(__file__).parent.parent))

from scripts.generate_postman_collection import main as generate_postman


def ensure_directories():
    """Ensure all necessary directories exist."""
    # API docs directory
    docs_dir = Path(__file__).parent.parent / "docs"
    docs_dir.mkdir(exist_ok=True)
    
    # Developer guide assets directory
    assets_dir = docs_dir / "assets"
    assets_dir.mkdir(exist_ok=True)
    
    print(f"Created directories: {docs_dir}, {assets_dir}")
    
    return docs_dir, assets_dir


def generate_documentation():
    """Generate all API documentation components."""
    # Ensure directories
    docs_dir, assets_dir = ensure_directories()
    
    # Generate Postman collection
    print("Generating Postman collection...")
    generate_postman()
    
    # Copy developer guide from the docs directory to the API docs directory
    dev_guide_src = Path(__file__).parent.parent / "docs" / "developer-guide.md"
    if dev_guide_src.exists():
        dev_guide_dst = docs_dir / "developer-guide.md"
        shutil.copy(dev_guide_src, dev_guide_dst)
        print(f"Copied developer guide to {dev_guide_dst}")
    else:
        print(f"Warning: Developer guide not found at {dev_guide_src}")
    
    # Create symlink to allow the API to serve the docs
    api_dir = Path(__file__).parent.parent / "app" / "api"
    api_dir.mkdir(exist_ok=True)
    
    # Create a simple index.html for developers
    index_path = docs_dir / "index.html"
    with open(index_path, "w") as f:
        f.write("""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MelliGold API Documentation</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
        }
        h1 {
            color: #1a73e8;
            border-bottom: 1px solid #eee;
            padding-bottom: 10px;
        }
        .card {
            border: 1px solid #ddd;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
            background-color: #f9f9f9;
        }
        .btn {
            display: inline-block;
            background-color: #1a73e8;
            color: white;
            padding: 10px 15px;
            text-decoration: none;
            border-radius: 4px;
            margin-right: 10px;
            margin-top: 10px;
        }
        .btn:hover {
            background-color: #0d47a1;
        }
    </style>
</head>
<body>
    <h1>MelliGold API Documentation</h1>
    
    <div class="card">
        <h2>API Reference</h2>
        <p>Explore the API endpoints, request/response formats, and authentication requirements.</p>
        <a href="/api/redoc" class="btn">ReDoc Documentation</a>
        <a href="/api/docs" class="btn">Swagger UI</a>
    </div>
    
    <div class="card">
        <h2>Developer Resources</h2>
        <p>Download collections, environments, and read integration guides.</p>
        <a href="/api/v1/docs/postman" class="btn">Download Postman Collection</a>
        <a href="/api/v1/docs/postman/environment/development" class="btn">Development Environment</a>
        <a href="/api/v1/docs/postman/environment/production" class="btn">Production Environment</a>
    </div>
    
    <div class="card">
        <h2>Developer Guide</h2>
        <p>A comprehensive guide to integrating with the MelliGold API.</p>
        <a href="/api/v1/docs/guide" class="btn">Read Developer Guide</a>
    </div>
</body>
</html>
        """)
    print(f"Created index.html at {index_path}")
    
    print("\nDocumentation generation complete! 🎉")
    print("\nTo access the documentation:")
    print("1. API Reference: /api/redoc or /api/docs")
    print("2. Developer Resources: /api/v1/docs/*")
    print("3. Postman Collection: /api/v1/docs/postman")


if __name__ == "__main__":
    generate_documentation() 