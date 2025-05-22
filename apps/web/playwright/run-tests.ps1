# Create directories for auth states if they don't exist
$null = New-Item -ItemType Directory -Path "playwright/.auth" -Force

# Run the auth setup tests first
Write-Host "Setting up authentication states..." -ForegroundColor Cyan
npx playwright test test-helpers/auth.setup.ts

# Check if auth files were created successfully
if ((Test-Path "playwright/.auth/user.json") -and (Test-Path "playwright/.auth/admin.json")) {
  Write-Host "Authentication states created successfully." -ForegroundColor Green
} else {
  Write-Host "Failed to create authentication states. Check test-helpers/auth.setup.ts." -ForegroundColor Red
  exit 1
}

# Run the actual tests
Write-Host "Running E2E tests..." -ForegroundColor Cyan
npx playwright test e2e/

# Show the report
Write-Host "Tests completed. Opening report..." -ForegroundColor Green
npx playwright show-report 