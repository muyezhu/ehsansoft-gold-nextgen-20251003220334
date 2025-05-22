import { test as setup, expect } from '@playwright/test';

/**
 * Authentication setup for E2E tests
 * 
 * This creates authenticated contexts for:
 * 1. Regular user
 * 2. Admin user
 */

// Regular user authentication
setup('authenticate as user', async ({ browser }) => {
  // Create a new browser context
  const context = await browser.newContext();
  const page = await context.newPage();
  
  // Configure auth mock
  await page.route('**/api/auth/login**', async route => {
    await route.fulfill({
      status: 200,
      body: `
        <html>
          <body>
            <script>
              // Simulate successful login
              window.location.href = '/api/auth/callback?state=user&code=user_test_code';
            </script>
          </body>
        </html>
      `
    });
  });
  
  // Mock Auth0 callback endpoint
  await page.route('**/api/auth/callback**', async route => {
    // Set user cookies
    await context.addCookies([
      {
        name: 'user_token',
        value: 'mock_user_token',
        domain: 'localhost',
        path: '/',
      },
      {
        name: 'user_token_expiry',
        value: (Date.now() + 3600 * 1000).toString(), // 1 hour from now
        domain: 'localhost',
        path: '/',
      },
      {
        name: 'user_email',
        value: 'user@example.com',
        domain: 'localhost',
        path: '/',
      }
    ]);
    
    await route.fulfill({
      status: 302,
      headers: { 'Location': '/dashboard' }
    });
  });
  
  // Mock user data API
  await page.route('**/api/user/me', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'user-123',
        name: 'Test User',
        email: 'user@example.com',
        emailVerified: true,
        role: 'user'
      })
    });
  });
  
  // Visit login page and authenticate
  await page.goto('/api/auth/login');
  await page.waitForURL('**/dashboard');
  
  // Verify we're logged in
  await expect(page.getByText('Test User')).toBeVisible();
  
  // Save the authentication state to be used in tests
  await context.storageState({ path: './playwright/.auth/user.json' });
  await context.close();
});

// Admin user authentication
setup('authenticate as admin', async ({ browser }) => {
  // Create a new browser context
  const context = await browser.newContext();
  const page = await context.newPage();
  
  // Configure admin auth mock
  await page.route('**/api/auth/login**', async route => {
    await route.fulfill({
      status: 200,
      body: `
        <html>
          <body>
            <script>
              // Simulate successful admin login
              window.location.href = '/api/auth/callback?state=admin&code=admin_test_code';
            </script>
          </body>
        </html>
      `
    });
  });
  
  // Mock Auth0 callback endpoint
  await page.route('**/api/auth/callback**', async route => {
    // Set admin cookies
    await context.addCookies([
      {
        name: 'admin_token',
        value: 'mock_admin_token',
        domain: 'localhost',
        path: '/',
      },
      {
        name: 'admin_token_expiry',
        value: (Date.now() + 3600 * 1000).toString(), // 1 hour from now
        domain: 'localhost',
        path: '/',
      },
      {
        name: 'admin_email',
        value: 'admin@melligold.com',
        domain: 'localhost',
        path: '/',
      }
    ]);
    
    await route.fulfill({
      status: 302,
      headers: { 'Location': '/admin/dashboard' }
    });
  });
  
  // Mock admin user data API
  await page.route('**/api/user/me', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'admin-123',
        name: 'Admin User',
        email: 'admin@melligold.com',
        emailVerified: true,
        role: 'admin'
      })
    });
  });
  
  // Visit login page and authenticate
  await page.goto('/api/auth/login');
  await page.waitForURL('**/admin/dashboard');
  
  // Verify we're logged in as admin
  await expect(page.getByText('Admin User')).toBeVisible();
  
  // Save the authentication state to be used in tests
  await context.storageState({ path: './playwright/.auth/admin.json' });
  await context.close();
}); 