#!/usr/bin/env pwsh

# Script to remove unused legacy components
# Usage: ./scripts/remove-unused-legacy.ps1

# The following legacy components will be removed:
# - packages\ui\legacy\ContactSection.tsx
# - packages\ui\legacy\FaqSection.tsx
# - packages\ui\legacy\FeatureSection.tsx
# - packages\ui\legacy\Hero.tsx
# - packages\ui\legacy\PricingSection.tsx
# - packages\ui\legacy\StatsCard.tsx
# - packages\ui\legacy\Testimonials.tsx
$rootDir = "D:\Projects\rep\melligold-nextgen"

# Create backup directory
$backupDir = Join-Path -Path $rootDir -ChildPath "archived-legacy-components"
if (-not (Test-Path -Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir | Out-Null
    Write-Host "Created backup directory: $backupDir" -ForegroundColor Cyan
}

# Create timestamp for backup
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupSubDir = Join-Path -Path $backupDir -ChildPath $timestamp
New-Item -ItemType Directory -Path $backupSubDir | Out-Null

Write-Host "Backing up components to $backupSubDir" -ForegroundColor Cyan

# Remove components        
# Backup and remove packages\ui\legacy\ContactSection.tsx
$componentPath = "D:\Projects\rep\melligold-nextgen\packages\ui\legacy\ContactSection.tsx"
$backupPath = Join-Path -Path $backupSubDir -ChildPath "packages\ui\legacy\ContactSection.tsx"
$backupDir = Split-Path -Path $backupPath -Parent
if (-not (Test-Path -Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}
Copy-Item -Path $componentPath -Destination $backupPath
Remove-Item -Path $componentPath -Force
Write-Host "Removed packages\ui\legacy\ContactSection.tsx" -ForegroundColor Green        
# Backup and remove packages\ui\legacy\FaqSection.tsx
$componentPath = "D:\Projects\rep\melligold-nextgen\packages\ui\legacy\FaqSection.tsx"
$backupPath = Join-Path -Path $backupSubDir -ChildPath "packages\ui\legacy\FaqSection.tsx"
$backupDir = Split-Path -Path $backupPath -Parent
if (-not (Test-Path -Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}
Copy-Item -Path $componentPath -Destination $backupPath
Remove-Item -Path $componentPath -Force
Write-Host "Removed packages\ui\legacy\FaqSection.tsx" -ForegroundColor Green        
# Backup and remove packages\ui\legacy\FeatureSection.tsx
$componentPath = "D:\Projects\rep\melligold-nextgen\packages\ui\legacy\FeatureSection.tsx"
$backupPath = Join-Path -Path $backupSubDir -ChildPath "packages\ui\legacy\FeatureSection.tsx"
$backupDir = Split-Path -Path $backupPath -Parent
if (-not (Test-Path -Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}
Copy-Item -Path $componentPath -Destination $backupPath
Remove-Item -Path $componentPath -Force
Write-Host "Removed packages\ui\legacy\FeatureSection.tsx" -ForegroundColor Green        
# Backup and remove packages\ui\legacy\Hero.tsx
$componentPath = "D:\Projects\rep\melligold-nextgen\packages\ui\legacy\Hero.tsx"
$backupPath = Join-Path -Path $backupSubDir -ChildPath "packages\ui\legacy\Hero.tsx"
$backupDir = Split-Path -Path $backupPath -Parent
if (-not (Test-Path -Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}
Copy-Item -Path $componentPath -Destination $backupPath
Remove-Item -Path $componentPath -Force
Write-Host "Removed packages\ui\legacy\Hero.tsx" -ForegroundColor Green        
# Backup and remove packages\ui\legacy\PricingSection.tsx
$componentPath = "D:\Projects\rep\melligold-nextgen\packages\ui\legacy\PricingSection.tsx"
$backupPath = Join-Path -Path $backupSubDir -ChildPath "packages\ui\legacy\PricingSection.tsx"
$backupDir = Split-Path -Path $backupPath -Parent
if (-not (Test-Path -Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}
Copy-Item -Path $componentPath -Destination $backupPath
Remove-Item -Path $componentPath -Force
Write-Host "Removed packages\ui\legacy\PricingSection.tsx" -ForegroundColor Green        
# Backup and remove packages\ui\legacy\StatsCard.tsx
$componentPath = "D:\Projects\rep\melligold-nextgen\packages\ui\legacy\StatsCard.tsx"
$backupPath = Join-Path -Path $backupSubDir -ChildPath "packages\ui\legacy\StatsCard.tsx"
$backupDir = Split-Path -Path $backupPath -Parent
if (-not (Test-Path -Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}
Copy-Item -Path $componentPath -Destination $backupPath
Remove-Item -Path $componentPath -Force
Write-Host "Removed packages\ui\legacy\StatsCard.tsx" -ForegroundColor Green        
# Backup and remove packages\ui\legacy\Testimonials.tsx
$componentPath = "D:\Projects\rep\melligold-nextgen\packages\ui\legacy\Testimonials.tsx"
$backupPath = Join-Path -Path $backupSubDir -ChildPath "packages\ui\legacy\Testimonials.tsx"
$backupDir = Split-Path -Path $backupPath -Parent
if (-not (Test-Path -Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}
Copy-Item -Path $componentPath -Destination $backupPath
Remove-Item -Path $componentPath -Force
Write-Host "Removed packages\ui\legacy\Testimonials.tsx" -ForegroundColor Green
