#!/usr/bin/env pwsh

# Script to check if legacy components are still being used
# Usage: ./scripts/check-legacy-usage.ps1

# Set up variables
$rootDir = $PSScriptRoot | Split-Path -Parent
$webDir = Join-Path -Path $rootDir -ChildPath "apps\web"
$legacyDir = Join-Path -Path $rootDir -ChildPath "packages\ui\legacy"

Write-Host "Checking for usage of legacy components..." -ForegroundColor Cyan

# Get all legacy component files
$legacyFiles = Get-ChildItem -Path $legacyDir -Recurse -Filter "*.tsx" | ForEach-Object {
    # Get the component name from the file name
    $componentName = [System.IO.Path]::GetFileNameWithoutExtension($_.Name)
    return @{
        FullName = $_.FullName
        ComponentName = $componentName
        RelativePath = $_.FullName.Substring($rootDir.Length + 1)
        IsUsed = $false
        UsageCount = 0
        UsageFiles = @()
    }
}

Write-Host "Found $($legacyFiles.Count) legacy components to check." -ForegroundColor Yellow

# Check for imports of legacy components in the web directory
$webFiles = Get-ChildItem -Path $webDir -Recurse -Filter "*.tsx" -File

foreach ($legacyFile in $legacyFiles) {
    Write-Host "Checking usage of $($legacyFile.ComponentName)..." -ForegroundColor Gray
    
    # Various import patterns to check
    $importPatterns = @(
        "import\s+{.*?\b$($legacyFile.ComponentName)\b.*?}\s+from\s+['""].*?legacy",
        "import\s+$($legacyFile.ComponentName)\s+from\s+['""].*?legacy",
        "<$($legacyFile.ComponentName)[\s>]"
    )
    
    foreach ($webFile in $webFiles) {
        $content = Get-Content -Path $webFile.FullName -Raw
        
        foreach ($pattern in $importPatterns) {
            if ($content -match $pattern) {
                $legacyFile.IsUsed = $true
                $legacyFile.UsageCount++
                $legacyFile.UsageFiles += $webFile.FullName.Substring($rootDir.Length + 1)
                break
            }
        }
    }
}

# Display results
$usedComponents = $legacyFiles | Where-Object { $_.IsUsed }
$unusedComponents = $legacyFiles | Where-Object { -not $_.IsUsed }

Write-Host "`nResults:" -ForegroundColor Cyan
Write-Host "--------" -ForegroundColor Cyan
Write-Host "Total legacy components: $($legacyFiles.Count)" -ForegroundColor Yellow
Write-Host "Components still in use: $($usedComponents.Count)" -ForegroundColor Yellow
Write-Host "Components not in use: $($unusedComponents.Count)" -ForegroundColor Green

if ($usedComponents.Count -gt 0) {
    Write-Host "`nLegacy components still in use:" -ForegroundColor Yellow
    foreach ($component in $usedComponents) {
        Write-Host "- $($component.ComponentName) ($($component.RelativePath))" -ForegroundColor Yellow
        Write-Host "  Used in $($component.UsageCount) files:" -ForegroundColor Gray
        foreach ($usageFile in $component.UsageFiles) {
            Write-Host "  - $usageFile" -ForegroundColor Gray
        }
    }
}

if ($unusedComponents.Count -gt 0) {
    Write-Host "`nLegacy components not in use (safe to remove):" -ForegroundColor Green
    foreach ($component in $unusedComponents) {
        Write-Host "- $($component.ComponentName) ($($component.RelativePath))" -ForegroundColor Green
    }
    
    # Generate script to remove unused components
    $removeScript = Join-Path -Path $PSScriptRoot -ChildPath "remove-unused-legacy.ps1"
    $removeScriptContent = @"
#!/usr/bin/env pwsh

# Script to remove unused legacy components
# Usage: ./scripts/remove-unused-legacy.ps1

# The following legacy components will be removed:
"@

    foreach ($component in $unusedComponents) {
        $removeScriptContent += "`n# - $($component.RelativePath)"
    }
    
    $removeScriptContent += @"

`$rootDir = "$rootDir"

# Create backup directory
`$backupDir = Join-Path -Path `$rootDir -ChildPath "archived-legacy-components"
if (-not (Test-Path -Path `$backupDir)) {
    New-Item -ItemType Directory -Path `$backupDir | Out-Null
    Write-Host "Created backup directory: `$backupDir" -ForegroundColor Cyan
}

# Create timestamp for backup
`$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
`$backupSubDir = Join-Path -Path `$backupDir -ChildPath `$timestamp
New-Item -ItemType Directory -Path `$backupSubDir | Out-Null

Write-Host "Backing up components to `$backupSubDir" -ForegroundColor Cyan

# Remove components
"@

    foreach ($component in $unusedComponents) {
        $componentPath = Join-Path -Path $rootDir -ChildPath $component.RelativePath
        $backupRelativePath = $component.RelativePath
        
        $removeScriptContent += @"
        
# Backup and remove $($component.RelativePath)
`$componentPath = "$componentPath"
`$backupPath = Join-Path -Path `$backupSubDir -ChildPath "$backupRelativePath"
`$backupDir = Split-Path -Path `$backupPath -Parent
if (-not (Test-Path -Path `$backupDir)) {
    New-Item -ItemType Directory -Path `$backupDir -Force | Out-Null
}
Copy-Item -Path `$componentPath -Destination `$backupPath
Remove-Item -Path `$componentPath -Force
Write-Host "Removed $($component.RelativePath)" -ForegroundColor Green
"@
    }
    
    $removeScriptContent | Out-File -FilePath $removeScript -Encoding utf8
    
    Write-Host "`nGenerated script to remove unused components: $removeScript" -ForegroundColor Cyan
    Write-Host "Run this script to remove the unused components." -ForegroundColor Cyan
}

# Check for empty directories after potential removal
Write-Host "`nNote: After removing unused components, you may want to check for and remove empty directories." -ForegroundColor Cyan 