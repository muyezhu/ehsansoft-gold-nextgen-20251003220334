# Script to safely archive the apps/web/src directory to archived-bak-files
# This script moves the entire src directory to archived-bak-files with a timestamp
# to clean up the codebase after the migration to Next.js App Router

# Set error action preference
$ErrorActionPreference = "Stop"

# Script constants
$SRC_DIR = "apps\web\src"
$ARCHIVE_DIR = "archived-bak-files"
$TIMESTAMP = Get-Date -Format "yyyyMMdd_HHmmss"
$ARCHIVE_TARGET = "$ARCHIVE_DIR\${TIMESTAMP}_src"

# Ensure we're in the root of the repository
if (-not (Test-Path "apps")) {
    Write-Error "This script must be run from the root of the repository."
    exit 1
}

# Check if src directory exists
if (-not (Test-Path $SRC_DIR)) {
    Write-Error "Source directory $SRC_DIR does not exist."
    exit 1
}

# Ensure archive directory exists
if (-not (Test-Path $ARCHIVE_DIR)) {
    Write-Host "Creating archive directory $ARCHIVE_DIR..."
    New-Item -Path $ARCHIVE_DIR -ItemType Directory | Out-Null
}

# Create timestamped directory in the archive
Write-Host "Creating archive destination $ARCHIVE_TARGET..."
New-Item -Path $ARCHIVE_TARGET -ItemType Directory | Out-Null

# Move the src directory to the archive
Write-Host "Moving $SRC_DIR to $ARCHIVE_TARGET..."
try {
    # Copy files first (this is safer than directly moving)
    Copy-Item -Path $SRC_DIR\* -Destination $ARCHIVE_TARGET -Recurse -Force
    
    # Verify files were copied
    $srcFileCount = (Get-ChildItem -Path $SRC_DIR -Recurse -File).Count
    $archiveFileCount = (Get-ChildItem -Path $ARCHIVE_TARGET -Recurse -File).Count
    
    if ($archiveFileCount -lt $srcFileCount) {
        Write-Error "Not all files were copied! Aborting removal."
        exit 1
    }
    
    # Remove src directory
    Write-Host "Removing original $SRC_DIR directory..."
    Remove-Item -Path $SRC_DIR -Recurse -Force
    
    # Create a README in the archived directory
    $readmeContent = @"
# Archived src Directory

This directory contains the archived `src` directory from the web application that was migrated to use Next.js App Router.

**Archive Date:** $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")

This code was archived as part of the codebase cleanup initiative recommended in the deep.md analysis. The migration from the `src` directory structure to the `app` directory structure has been completed, and all active code now resides in the `apps/web/app` directory.

## Contents

This archive contains the original source code, including:
- Components
- Hooks
- Lib utilities
- Styles
- Types
- And other code that has been migrated to the new structure

## Why This Was Archived

This code was archived instead of deleted to preserve the history and provide a reference in case there are any regressions or issues with the migration. However, this code should not be used or referenced for new development.

For current development, please use the code in the `apps/web/app` directory.
"@
    Set-Content -Path "$ARCHIVE_TARGET\README.md" -Value $readmeContent
    
    Write-Host "Archive complete! All files have been moved to $ARCHIVE_TARGET"
    Write-Host "A README.md file has been added to explain the contents of the archive."
} catch {
    Write-Error "An error occurred: $_"
    exit 1
}

# Success
Write-Host "Successfully archived src directory from apps/web!"
Write-Host "Please update implementation-progress.md to reflect this cleanup." 