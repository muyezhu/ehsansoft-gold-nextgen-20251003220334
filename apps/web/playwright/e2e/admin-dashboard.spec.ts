import { test, expect } from '@playwright/test';

/**
 * Admin Dashboard E2E test
 * 
 * This test covers:
 * 1. Admin authentication
 * 2. Loading the admin dashboard
 * 3. Verifying dashboard statistics
 * 4. Testing admin user management
 * 5. Testing KYC approval functionality
 */
test.describe('Admin Dashboard', () => {
  // Setup admin auth state that will be shared across tests
  test.beforeAll(async ({ browser }) => {
    // Create a new browser context with storage state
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
    
    // Visit login page and authenticate
    await page.goto('/api/auth/login');
    await page.waitForURL('**/admin/dashboard');
    
    // Save the authentication state
    await context.storageState({ path: './playwright/.auth/admin.json' });
    await context.close();
  });
  
  test.beforeEach(async ({ browser }) => {
    // Use the saved auth state for each test
    test.use({ storageState: './playwright/.auth/admin.json' });
  });
  
  test('should display admin dashboard with statistics', async ({ page }) => {
    // Mock the dashboard stats API
    await page.route('**/api/admin/dashboard/stats', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalUsers: 12843,
          activeUsers: 3271,
          totalOrders: 29457,
          pendingKyc: 48,
          revenueToday: 875432000,
          systemAlerts: 2,
          recentRegistrations: 127,
          completedOrdersToday: 342,
          pendingOrdersCount: 53,
          activeTraders: 487,
          averageOrderSize: 12500000,
          systemStatus: {
            api: 'healthy',
            database: 'healthy',
            paymentGateway: 'healthy',
            tradingEngine: 'healthy'
          }
        })
      });
    });
    
    // Visit admin dashboard
    await page.goto('/admin/dashboard');
    
    // Verify dashboard is loaded with the statistics
    await expect(page.getByText('کاربران')).toBeVisible();
    await expect(page.getByText('12,843')).toBeVisible(); // Total Users
    await expect(page.getByText('29,457')).toBeVisible(); // Total Orders
    
    // Verify system status card
    await expect(page.getByText('وضعیت سیستم')).toBeVisible();
    await expect(page.getByText('API: سالم')).toBeVisible();
  });
  
  test('should navigate to and load user management page', async ({ page }) => {
    // Mock users API
    await page.route('**/api/admin/users**', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [
            {
              id: 'USR-10001',
              username: 'user123',
              email: 'user123@example.com',
              fullName: 'کاربر نمونه',
              role: 'user',
              status: 'active',
              createdAt: new Date().toISOString(),
              lastLogin: new Date().toISOString(),
              kycVerified: true,
              goldBalance: 5.234,
              irtBalance: 15700000
            },
            {
              id: 'USR-10002',
              username: 'admin456',
              email: 'admin456@example.com',
              fullName: 'مدیر سیستم',
              role: 'admin',
              status: 'active',
              createdAt: new Date().toISOString(),
              lastLogin: new Date().toISOString(),
              kycVerified: true,
              goldBalance: 10.567,
              irtBalance: 45300000
            }
          ],
          pagination: {
            total: 2,
            page: 1,
            limit: 10,
            totalPages: 1
          }
        })
      });
    });
    
    // Visit admin users page
    await page.goto('/admin/users');
    
    // Verify user list is loaded
    await expect(page.getByText('مدیریت کاربران')).toBeVisible();
    await expect(page.getByText('user123@example.com')).toBeVisible();
    await expect(page.getByText('admin456@example.com')).toBeVisible();
    
    // Test search functionality
    const searchInput = page.getByPlaceholder('جستجو...');
    await searchInput.fill('admin');
    await page.keyboard.press('Enter');
    
    // Verify clicking on a user opens the edit dialog
    await page.getByText('مدیر سیستم').click();
    await expect(page.getByText('ویرایش کاربر')).toBeVisible();
  });
  
  test('should navigate to and load KYC management page', async ({ page }) => {
    // Mock KYC API
    await page.route('**/api/admin/kyc/pending', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [
            {
              id: 'KYC-001',
              userId: 'USR-10001',
              fullName: 'علی محمدی',
              nationalId: '0123456789',
              submittedAt: new Date().toISOString(),
              status: 'pending',
              identityCard: {
                front: 'https://example.com/id-front.jpg',
                back: 'https://example.com/id-back.jpg'
              }
            }
          ],
          pagination: {
            total: 1,
            page: 1,
            limit: 10,
            totalPages: 1
          }
        })
      });
    });
    
    // Visit admin KYC page
    await page.goto('/admin/kyc');
    
    // Verify KYC list is loaded
    await expect(page.getByText('مدیریت احراز هویت')).toBeVisible();
    await expect(page.getByText('علی محمدی')).toBeVisible();
    
    // Test approving a KYC request
    // Mock the approve API endpoint
    await page.route('**/api/admin/kyc/approve', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'KYC approved successfully'
        })
      });
    });
    
    // Click the approve button
    await page.getByText('تایید').first().click();
    
    // Check for success message
    await expect(page.getByText('با موفقیت تایید شد')).toBeVisible();
  });
}); 