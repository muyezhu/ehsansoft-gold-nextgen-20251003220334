import { test, expect } from '@playwright/test';

/**
 * Mobile-specific E2E test
 * 
 * This test covers:
 * 1. Sign in on mobile viewports (iPhone SE and Pixel 7)
 * 2. Navigating to the trading page
 * 3. Placing a 0.1g gold trade
 * 4. Verifying toast notification
 */
test.describe('Mobile Trading Flow', () => {
  // Run this test only on mobile viewports
  test.use({ viewport: { width: 375, height: 667 } }); // iPhone SE dimensions

  test('iPhone SE: sign-in, place 0.1g trade, view toast', async ({ page }) => {
    await performMobileTradeTest(page, 'iPhone SE');
  });

  test.use({ viewport: { width: 412, height: 915 } }); // Pixel 7 dimensions

  test('Pixel 7: sign-in, place 0.1g trade, view toast', async ({ page }) => {
    await performMobileTradeTest(page, 'Pixel 7');
  });
});

/**
 * Helper function to perform the trade test on different mobile devices
 * Extracts common test logic to avoid duplication
 */
async function performMobileTradeTest(page, deviceName) {
  // Mock authentication to skip actual login
  await mockAuthentication(page);

  // Visit the login page and verify redirect to dashboard
  await page.goto('/auth/login');
  await page.waitForURL('**/dashboard');
  
  // Take a screenshot of the dashboard
  await page.screenshot({ path: `./playwright-results/${deviceName}-dashboard.png` });
  
  // Navigate to trading page
  await page.getByRole('link', { name: /Trading/i }).click();
  await page.waitForURL('**/trading');
  
  // Take a screenshot of the trading page
  await page.screenshot({ path: `./playwright-results/${deviceName}-trading-page.png` });
  
  // Select gold amount (0.1g)
  await page.getByLabel(/Amount/i).fill('0.1');
  
  // Select Buy action
  await page.getByRole('radio', { name: /Buy/i }).check();
  
  // Take a screenshot before submitting
  await page.screenshot({ path: `./playwright-results/${deviceName}-before-submit.png` });
  
  // Intercept the API calls for trade execution
  await page.route('**/api/trading/order', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        orderId: 'test-order-123',
        status: 'COMPLETED',
        amount: 0.1,
        price: 2000,
        type: 'BUY',
        total: 200,
        timestamp: new Date().toISOString()
      })
    });
  });
  
  // Submit the trade
  await page.getByRole('button', { name: /Confirm/i }).click();
  
  // Verify success toast is shown
  await expect(page.getByText(/Order completed successfully/i)).toBeVisible();
  
  // Take a screenshot showing the toast notification
  await page.screenshot({ path: `./playwright-results/${deviceName}-success-toast.png` });
}

/**
 * Helper function to mock authentication
 */
async function mockAuthentication(page) {
  // Intercept Auth0 redirects
  await page.route('**/authorize*', async route => {
    await route.fulfill({
      status: 200,
      body: `
        <html>
          <body>
            <script>
              window.location.href = window.location.origin + '/api/auth/callback?code=test_code&state=test_state';
            </script>
          </body>
        </html>
      `
    });
  });

  // Mock callback endpoint
  await page.route('**/api/auth/callback**', async route => {
    await page.context().addCookies([
      {
        name: 'next-auth.session-token',
        value: 'mock-session-token',
        domain: 'localhost',
        path: '/',
        httpOnly: true,
        secure: false,
      }
    ]);
    
    await route.fulfill({
      status: 302,
      headers: {
        'Location': '/dashboard',
      }
    });
  });
} 