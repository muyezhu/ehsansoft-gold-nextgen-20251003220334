#!/usr/bin/env python3
"""
Cleanup Legacy Node Code

This script identifies, archives, and removes legacy Node.js code from the packages/api
directory to prevent deployment confusion and maintain a clean codebase.

The script:
1. Creates a backup archive of all Node.js/TypeScript files
2. Moves these files to an 'archived-node-api' directory
3. Removes them from the original location

Usage:
    python scripts/cleanup_legacy_node.py [--dry-run] [--archive-dir=DIR]

Options:
    --dry-run       Show what would be done, without making changes
    --archive-dir   Directory to store the archived files (default: archived-node-api)
"""

import os
import sys
import glob
import shutil
import argparse
import logging
from datetime import datetime
from pathlib import Path
import zipfile

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("node-cleanup")


def parse_args():
    """Parse command line arguments."""
    parser = argparse.ArgumentParser(
        description="Clean up legacy Node.js code from packages/api"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Show what would be done without making changes"
    )
    parser.add_argument(
        "--archive-dir",
        default="archived-node-api",
        help="Directory to store archived files (default: archived-node-api)"
    )
    return parser.parse_args()


def find_node_files(base_dir):
    """Find Node.js and TypeScript files."""
    pattern_js = os.path.join(base_dir, "**", "*.js")
    pattern_ts = os.path.join(base_dir, "**", "*.ts")
    pattern_json = os.path.join(base_dir, "**", "package.json")
    
    js_files = glob.glob(pattern_js, recursive=True)
    ts_files = glob.glob(pattern_ts, recursive=True)
    json_files = glob.glob(pattern_json, recursive=True)
    
    # Filter out node_modules
    all_files = js_files + ts_files + json_files
    filtered_files = [f for f in all_files if "node_modules" not in f]
    
    return filtered_files


def create_archive(files, archive_dir):
    """Create a zip archive of files."""
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    archive_name = f"node_api_backup_{timestamp}.zip"
    archive_path = os.path.join(archive_dir, archive_name)
    
    os.makedirs(archive_dir, exist_ok=True)
    
    with zipfile.ZipFile(archive_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for file in files:
            zipf.write(file)
    
    return archive_path


def copy_to_archive_dir(files, archive_dir, dry_run=False):
    """Copy files to archive directory preserving directory structure."""
    packages_api = os.path.abspath("packages/api")
    
    for file in files:
        # Get relative path from packages/api
        rel_path = os.path.relpath(file, packages_api)
        # Create target path
        target = os.path.join(archive_dir, "source", rel_path)
        # Create directory if it doesn't exist
        os.makedirs(os.path.dirname(target), exist_ok=True)
        
        if dry_run:
            logger.info(f"Would copy {file} to {target}")
        else:
            logger.info(f"Copying {file} to {target}")
            shutil.copy2(file, target)


def remove_files(files, dry_run=False):
    """Remove files from their original location."""
    for file in files:
        if dry_run:
            logger.info(f"Would remove {file}")
        else:
            logger.info(f"Removing {file}")
            os.remove(file)


def main():
    """Main function."""
    args = parse_args()
    
    packages_api = os.path.abspath("packages/api")
    if not os.path.exists(packages_api):
        logger.error(f"Directory {packages_api} does not exist!")
        return 1
    
    logger.info(f"Finding Node.js files in {packages_api}")
    files = find_node_files(packages_api)
    
    if not files:
        logger.info("No Node.js files found")
        return 0
    
    logger.info(f"Found {len(files)} Node.js files")
    
    archive_dir = os.path.abspath(args.archive_dir)
    
    # Create zip archive backup first
    if not args.dry_run:
        archive_path = create_archive(files, archive_dir)
        logger.info(f"Created backup archive at {archive_path}")
    else:
        logger.info(f"Would create backup archive in {archive_dir}")
    
    # Copy files to archive directory preserving structure
    copy_to_archive_dir(files, archive_dir, args.dry_run)
    
    # Remove files from original location
    remove_files(files, args.dry_run)
    
    # Create a README file in the archive directory
    readme_path = os.path.join(archive_dir, "README.md")
    
    if args.dry_run:
        logger.info(f"Would create README at {readme_path}")
    else:
        with open(readme_path, "w") as f:
            f.write(f"""# Archived Node.js API
            
This directory contains Node.js code that was previously located in packages/api.
It was archived on {datetime.now().strftime("%Y-%m-%d %H:%M:%S")} to avoid deployment confusion
and maintain a clean codebase.

The API has been migrated to Python/FastAPI. These files are kept for reference only.

## Files archived

The following files were archived:

```
{os.linesep.join(files)}
```
""")
        logger.info(f"Created README at {readme_path}")
    
    logger.info("Done!")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        logger.info("Operation cancelled by user")
        sys.exit(1) 