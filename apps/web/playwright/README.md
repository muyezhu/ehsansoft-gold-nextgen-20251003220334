# E2E Testing with Playwright

This document describes the E2E testing approach for the MelliGold NextGen platform.

## Overview

We use Playwright for end-to-end testing of the web application. The tests are organized as follows:

- `test-helpers/` - Contains helper functions and authentication setup
- `e2e/` - Contains the actual E2E test specifications

## Authentication

We use pre-authenticated contexts for tests that require authentication:

- **User Authentication**: Tests that require a logged-in regular user
- **Admin Authentication**: Tests that require admin privileges

The authentication setup is done in `test-helpers/auth.setup.ts`, which creates authenticated contexts for both user types.

## Test Categories

### User Dashboard Tests

File: `e2e/user-dashboard.spec.ts`

These tests verify the user dashboard functionality:
- Wallet balances display
- Transaction history
- Trading functionality
- Notification system
- Gold price chart

### Admin Dashboard Tests

File: `e2e/admin-dashboard.spec.ts`

These tests verify the admin dashboard functionality:
- Dashboard statistics
- User management
- KYC approval
- System status

## Running Tests

From the `apps/web` directory:

```bash
# Run all tests
pnpm test:e2e

# Run with UI mode
pnpm test:e2e:ui

# Run with debug mode
pnpm test:e2e:debug

# Run only user tests
pnpm test:e2e:user

# Run only admin tests
pnpm test:e2e:admin
```

## API Mocking

The tests use Playwright's API mocking capabilities to simulate backend responses. This allows us to:

1. Test the frontend in isolation
2. Simulate various response scenarios (success, errors, etc.)
3. Avoid dependency on a running backend service

## Visual Testing

Screenshots are captured automatically on test failures. These can be found in the test reports.

## CI Integration

The tests are run in CI using GitHub Actions. The workflow is configured to:

1. Start the development server
2. Run the tests
3. Generate and publish test reports

## Best Practices

1. Keep tests independent - each test should be able to run on its own
2. Use descriptive test names that explain what's being tested
3. Use page objects to abstract page interactions
4. Prefer data-testid or accessible roles for selecting elements
5. Mock API responses with realistic data structures 