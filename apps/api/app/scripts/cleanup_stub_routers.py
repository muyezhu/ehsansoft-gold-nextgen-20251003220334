#!/usr/bin/env python
"""
Cleanup script to remove unused router stub modules.

This script deletes all the auto-generated pages_*.py files
from the routers directory that are not actively being used.
"""

import os
import glob
from pathlib import Path

def main():
    # Get the root directory
    root_dir = Path(__file__).resolve().parents[1]
    routers_dir = root_dir / "routers"
    
    # Find all pages_*.py files
    stub_files = glob.glob(str(routers_dir / "pages_*.py"))
    
    # Count files
    total_count = len(stub_files)
    
    # Delete each file
    deleted_count = 0
    for file_path in stub_files:
        # We'll keep pages_customer_notifications.py as it has actual implementation
        if "pages_customer_notifications.py" in file_path:
            print(f"Skipping file with implementation: {file_path}")
            continue
            
        # Check if the file is just a stub by reading its content
        with open(file_path, 'r') as f:
            content = f.read()
            # If it's more than 200 characters, it might have real implementation
            if len(content) > 200 and "HTTPException(501)" not in content:
                print(f"Skipping possible implementation: {file_path}")
                continue
        
        try:
            os.remove(file_path)
            print(f"Deleted: {file_path}")
            deleted_count += 1
        except Exception as e:
            print(f"Error deleting {file_path}: {e}")
    
    print(f"[SUCCESS] Cleanup complete. Deleted {deleted_count} of {total_count} stub router files.")

if __name__ == "__main__":
    main() 