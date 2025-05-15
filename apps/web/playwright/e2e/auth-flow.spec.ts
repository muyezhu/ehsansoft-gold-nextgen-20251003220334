import { test, expect } from '@playwright/test';

/**
 * Authentication flow E2E test
 * 
 * This test covers:
 * 1. Visiting the login page
 * 2. Filling in credentials
 * 3. Submitting the form
 * 4. Verifying successful login (redirected to dashboard)
 * 5. Logging out
 */
test.describe('Authentication Flow', () => {
  test('should login and logout successfully', async ({ page }) => {
    // Configure test to handle Auth0 Universal Login by intercepting redirects
    await page.route('**/authorize*', async route => {
      // Skip actual Auth0 redirect by simulating callback
      await route.fulfill({
        status: 200,
        body: `
          <html>
            <body>
              <script>
                // Simulate successful Auth0 login callback
                window.location.href = window.location.origin + '/api/auth/callback?code=test_code&state=test_state';
              </script>
            </body>
          </html>
        `
      });
    });

    // Mock Auth0 callback endpoint to simulate successful authentication
    await page.route('**/api/auth/callback**', async route => {
      // Set cookies that would normally be set by the authentication system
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
      
      // Redirect to dashboard as would happen after successful login
      await route.fulfill({
        status: 302,
        headers: {
          'Location': '/dashboard',
        }
      });
    });

    // Visit the login page
    await page.goto('/auth/login');
    
    // Check that we're on the login page
    await expect(page).toHaveTitle(/Sign in/);
    
    // Fill the login form and submit
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('Test@1234');
    await page.getByRole('button', { name: /Sign in/i }).click();
    
    // Wait for redirection to dashboard
    await page.waitForURL('**/dashboard');
    
    // Verify we're logged in by checking for user-specific elements
    await expect(page.getByText(/Welcome/)).toBeVisible();
    
    // Test the logout functionality
    await page.getByRole('button', { name: /Account/i }).click();
    await page.getByRole('menuitem', { name: /Logout/i }).click();
    
    // Verify we're redirected to the login page
    await page.waitForURL('**/auth/login');
    await expect(page.getByText(/Sign in to your account/i)).toBeVisible();
  });
}); 