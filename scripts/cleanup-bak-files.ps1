#!/usr/bin/env pwsh

# Script to remove all .bak files from the codebase
# Usage: ./scripts/cleanup-bak-files.ps1

# Set up variables
$rootDir = $PSScriptRoot | Split-Path -Parent
$webDir = Join-Path -Path $rootDir -ChildPath "apps\web"

Write-Host "Starting cleanup of .bak files..." -ForegroundColor Cyan

# Count .bak files before deletion
$bakFiles = Get-ChildItem -Path $webDir -Filter "*.bak" -Recurse
$bakFilesCount = $bakFiles.Count

if ($bakFilesCount -eq 0) {
    Write-Host "No .bak files found. Nothing to clean up." -ForegroundColor Green
    exit 0
}

Write-Host "Found $bakFilesCount .bak files to remove." -ForegroundColor Yellow

# Create a backup directory to store the files in case they're needed later
$backupDir = Join-Path -Path $rootDir -ChildPath "archived-bak-files"
if (-not (Test-Path -Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir | Out-Null
    Write-Host "Created backup directory: $backupDir" -ForegroundColor Cyan
}

# Move files to backup directory first
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupSubDir = Join-Path -Path $backupDir -ChildPath $timestamp
New-Item -ItemType Directory -Path $backupSubDir | Out-Null

Write-Host "Backing up files to $backupSubDir" -ForegroundColor Cyan

# Keep track of paths to delete later
$pathsToDelete = @()

foreach ($file in $bakFiles) {
    # Create relative subdirectories in the backup
    $relativePath = $file.FullName.Substring($webDir.Length + 1)
    $relativeDir = Split-Path -Path $relativePath -Parent
    $destDir = Join-Path -Path $backupSubDir -ChildPath $relativeDir
    
    if (-not (Test-Path -Path $destDir)) {
        New-Item -ItemType Directory -Path $destDir -Force | Out-Null
    }
    
    $destPath = Join-Path -Path $backupSubDir -ChildPath $relativePath
    Copy-Item -Path $file.FullName -Destination $destPath
    
    $pathsToDelete += $file.FullName
}

# After successful backup, delete the original files
Write-Host "Deleting original .bak files..." -ForegroundColor Yellow

$deletedCount = 0
foreach ($path in $pathsToDelete) {
    Remove-Item -Path $path -Force
    $deletedCount++
    
    if ($deletedCount % 10 -eq 0) {
        Write-Host "Deleted $deletedCount of $bakFilesCount files..." -ForegroundColor Gray
    }
}

Write-Host "Successfully deleted $deletedCount .bak files." -ForegroundColor Green
Write-Host "Files were backed up to: $backupSubDir" -ForegroundColor Green
Write-Host "If you need to restore these files, you can find them in the backup directory." -ForegroundColor Cyan 