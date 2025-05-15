# MelliGold NextGen E2E Tests with Playwright

This directory contains end-to-end tests using Playwright for the MelliGold NextGen web application. These tests simulate real user interactions across different browsers and devices.

## Test Structure

```
playwright/
├── e2e/                       # E2E test scenarios
│   ├── auth-flow.spec.ts      # Authentication flows (login/logout)
│   ├── dashboard.spec.ts      # Dashboard tests (not yet implemented)
│   ├── trading.spec.ts        # Trading flows (not yet implemented)
│   └── wallet.spec.ts         # Wallet operations (not yet implemented)
├── mobile.spec.ts             # Mobile-specific tests for iPhone SE and Pixel 7
├── utils/                     # Utilities and helper functions
└── README.md                  # This file
```

## Test Categories

### Desktop E2E Tests

The tests in the `e2e/` directory simulate user flows on desktop browsers. They cover key application functionalities like:

- Authentication (login/logout)
- Dashboard interactions
- Trading operations
- Wallet management

### Mobile Tests

Mobile-specific tests in `mobile.spec.ts` verify that the application works correctly on mobile devices:

- iPhone SE (375×667px)
- Pixel 7 (412×915px)

These tests focus on the complete flow of signing in, placing a trade, and verifying the confirmation toast.

## Running the Tests

### Prerequisites

First, install the dependencies:

```bash
pnpm install
```

Then install the Playwright browsers:

```bash
npx playwright install
```

### Starting the Application

Make sure the application is running or allow Playwright to start it (configured in playwright.config.ts):

```bash
pnpm dev
```

### Running All Tests

To run all tests across all configured browsers:

```bash
npx playwright test
```

### Running Specific Test Files

To run a specific test file:

```bash
npx playwright test e2e/auth-flow.spec.ts
```

To run the mobile tests only:

```bash
npx playwright test mobile.spec.ts
```

### Running on Specific Browsers

To run tests only on Chromium:

```bash
npx playwright test --project=chromium
```

To run tests only on the iPhone SE configuration:

```bash
npx playwright test --project="iPhone SE"
```

### Running in UI Mode

For easier debugging and development, use UI mode:

```bash
npx playwright test --ui
```

### Generating and Viewing Reports

Playwright automatically generates an HTML report after test runs. To view it:

```bash
npx playwright show-report
```

## Test Debugging

To debug tests, you can run them in headed mode:

```bash
npx playwright test --headed
```

To pause the test execution at a specific point:

```typescript
// In your test file
await page.pause();
```

## Best Practices

When writing Playwright tests, follow these guidelines:

1. Use page objects or helper functions for common operations
2. Keep test steps clear and maintainable
3. Add proper assertions at key points
4. Make tests independent and isolated
5. Use data attributes for more stable selectors
6. Take screenshots at important test stages
7. Handle authentication efficiently using storage state when possible
8. Mock external services and API responses

## Continuous Integration

These tests run in the CI pipeline using GitHub Actions. All tests must pass before code can be merged to main branches. 