import { test as base, expect, type Page } from '@playwright/test';

// Define a test variant with typed page
const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    await use(page);
  },
});

/**
 * User Dashboard E2E Test
 * 
 * This test covers:
 * 1. User authentication
 * 2. Loading the user dashboard
 * 3. Testing wallet balance display
 * 4. Testing recent transactions
 * 5. Testing trading functionality
 * 6. Testing notifications
 * 7. Testing gold price chart functionality
 */
test.describe('User Dashboard', () => {
  // Configure the test to use the previously saved auth state
  test.use({ storageState: './playwright/.auth/user.json' });

  test('should display wallet balances and transactions', async ({ page }) => {
    // Mock wallet balance API
    await page.route('**/api/wallet/balance', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            gold: {
              balance: 4.8729,
              valueInIrt: 132741500,
              pendingTransactions: 0.1243
            },
            irt: {
              balance: 54350000,
              pendingDeposits: 12000000
            }
          }
        })
      });
    });

    // Mock transactions API
    await page.route('**/api/transactions**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [
            {
              id: 'tx-001',
              type: 'buy',
              amount: 0.5,
              value: 12500000,
              status: 'completed',
              date: '۱۴۰۳/۰۲/۱۵',
              currency: 'IRT'
            },
            {
              id: 'tx-002',
              type: 'sell',
              amount: 0.25,
              value: 6250000,
              status: 'completed',
              date: '۱۴۰۳/۰۲/۱۴',
              currency: 'IRT'
            }
          ],
          pagination: {
            total: 2,
            page: 1,
            limit: 5,
            totalPages: 1
          }
        })
      });
    });

    // Mock gold price API
    await page.route('**/api/market/gold-price**', async (route) => {
      const mockPriceData = Array(24).fill(0).map((_, i) => ({
        timestamp: new Date(Date.now() - i * 3600 * 1000).toISOString(),
        price: 27500000 + (Math.random() - 0.5) * 1000000
      }));
      
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: mockPriceData
        })
      });
    });

    // Visit user dashboard
    await page.goto('/dashboard');
    
    // Verify wallet balances are displayed
    await expect(page.getByText('کیف پول طلا')).toBeVisible();
    await expect(page.getByText('۴.۸۷۲۹ گرم')).toBeVisible();
    await expect(page.getByText('کیف پول ریالی')).toBeVisible();
    await expect(page.getByText('۵۴,۳۵۰,۰۰۰ تومان')).toBeVisible();
    
    // Verify transactions are displayed
    await expect(page.getByText('تراکنش‌های اخیر')).toBeVisible();
    await expect(page.getByText('خرید')).toBeVisible();
    await expect(page.getByText('فروش')).toBeVisible();
    
    // Test quick action buttons
    await page.getByRole('button', { name: /خرید طلا/i }).click();
    await expect(page.getByText(/خرید طلا/i)).toBeVisible();
  });

  test('should place a buy order successfully', async ({ page }) => {
    // Mock wallet balance API
    await page.route('**/api/wallet/balance', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            gold: {
              balance: 4.8729,
              valueInIrt: 132741500,
              pendingTransactions: 0.1243
            },
            irt: {
              balance: 54350000,
              pendingDeposits: 12000000
            }
          }
        })
      });
    });

    // Mock trading order API
    await page.route('**/api/trading/order', async (route) => {
      const request = route.request();
      
      // Define response type with proper structure
      type OrderResponse = {
        success: boolean;
        data?: {
          id: string;
          type: string;
          status: string;
          amount: number;
          amountUnit: string;
          goldAmount: number;
          irtAmount: number;
          pricePerGram: number;
          fee: number;
          totalAmount: number;
          createdAt: string;
          completedAt: null | string;
        };
        error?: string;
      };

      let responseData: OrderResponse = { 
        success: false, 
        error: 'Invalid request' 
      };

      if (request.method() === 'POST') {
        responseData = {
          success: true,
          data: {
            id: `ORDER-${Date.now()}`,
            type: 'buy',
            status: 'pending',
            amount: 0.5,
            amountUnit: 'gold',
            goldAmount: 0.5,
            irtAmount: 13750000,
            pricePerGram: 27500000,
            fee: 68750,
            totalAmount: 13818750,
            createdAt: new Date().toISOString(),
            completedAt: null
          }
        };
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(responseData)
      });
    });

    // Visit trading page
    await page.goto('/trading');
    
    // Fill buy order form
    await page.getByRole('tab', { name: /خرید/i }).click();
    await page.getByLabel(/مقدار طلا/i).fill('0.5');
    
    // Submit order
    await page.getByRole('button', { name: /ثبت سفارش/i }).click();
    
    // Verify success message
    await expect(page.getByText(/سفارش با موفقیت ثبت شد/i)).toBeVisible();
  });

  test('should prevent withdrawal with insufficient funds', async ({ page }) => {
    // Mock wallet balance API (with low balance)
    await page.route('**/api/wallet/balance', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            gold: {
              balance: 0.1729,
              valueInIrt: 4741500,
              pendingTransactions: 0
            },
            irt: {
              balance: 1350000,
              pendingDeposits: 0
            }
          }
        })
      });
    });

    // Mock withdraw API to return insufficient funds error
    await page.route('**/api/funds/withdraw', async (route) => {
      const request = route.request();
      
      if (request.method() === 'POST') {
        const body = JSON.parse(await request.postData() || '{}');
        
        // If withdrawal amount is greater than balance, return error
        if (body.amount > 1350000) {
          await route.fulfill({
            status: 400,
            contentType: 'application/json',
            body: JSON.stringify({
              success: false,
              error: 'Insufficient funds'
            })
          });
          return;
        }
      }
      
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            id: `WITHDRAW-${Date.now()}`,
            amount: 1000000,
            status: 'pending',
            createdAt: new Date().toISOString()
          }
        })
      });
    });

    // Visit withdrawal page
    await page.goto('/funds/withdraw');
    
    // Fill withdrawal form with amount larger than balance
    await page.getByLabel(/مبلغ برداشت/i).fill('2000000');
    await page.getByLabel(/شماره کارت/i).fill('6037991234567890');
    await page.getByLabel(/شماره شبا/i).fill('IR123456789012345678901234');
    
    // Submit form
    await page.getByRole('button', { name: /ثبت درخواست برداشت/i }).click();
    
    // Verify error message
    await expect(page.getByText(/موجودی کافی نیست/i)).toBeVisible();
    
    // Try with a valid amount
    await page.getByLabel(/مبلغ برداشت/i).fill('1000000');
    await page.getByRole('button', { name: /ثبت درخواست برداشت/i }).click();
    
    // Verify success message
    await expect(page.getByText(/درخواست برداشت با موفقیت ثبت شد/i)).toBeVisible();
  });

  test('should display and interact with notifications', async ({ page }) => {
    // Mock notifications API
    await page.route('**/api/notifications', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: [
            {
              id: 'notif-001',
              title: 'سفارش تایید شد',
              message: 'سفارش خرید ۰.۵ گرم طلا تایید شد',
              timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
              isRead: false,
              type: 'order'
            },
            {
              id: 'notif-002',
              title: 'واریز موجودی',
              message: 'مبلغ ۵,۰۰۰,۰۰۰ تومان به کیف پول شما واریز شد',
              timestamp: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
              isRead: false,
              type: 'deposit'
            },
            {
              id: 'notif-003',
              title: 'تخفیف ویژه',
              message: 'با استفاده از کد GOLD10 می‌توانید ۱۰٪ تخفیف در کارمزد خرید دریافت کنید',
              timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
              isRead: true,
              type: 'promo'
            }
          ]
        })
      });
    });

    // Mock notification read API
    await page.route('**/api/notifications/mark-read', async (route) => {
      const request = route.request();
      
      if (request.method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: { 
              id: 'notif-001',
              isRead: true
            }
          })
        });
      } else {
        await route.fulfill({ status: 405 });
      }
    });

    // Mock wallet balance API for dashboard
    await page.route('**/api/wallet/balance', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            gold: { balance: 4.8729, valueInIrt: 132741500, pendingTransactions: 0 },
            irt: { balance: 54350000, pendingDeposits: 0 }
          }
        })
      });
    });

    // Visit dashboard
    await page.goto('/dashboard');
    
    // Open notifications panel
    await page.getByRole('button', { name: /اعلان‌ها/i }).click();
    
    // Verify notifications are displayed
    await expect(page.getByText('سفارش تایید شد')).toBeVisible();
    await expect(page.getByText('واریز موجودی')).toBeVisible();
    await expect(page.getByText('تخفیف ویژه')).toBeVisible();
    
    // Check unread indicator (should show 2 unread notifications)
    const unreadBadge = page.locator('.notification-badge');
    await expect(unreadBadge).toHaveText('2');
    
    // Click on a notification
    await page.getByText('سفارش تایید شد').click();
    
    // Verify redirect to orders page
    await expect(page).toHaveURL(/\/orders/);
    
    // Go back to dashboard
    await page.goto('/dashboard');
    
    // Open notifications again and mark one as read
    await page.getByRole('button', { name: /اعلان‌ها/i }).click();
    await page.getByText('واریز موجودی').hover();
    await page.getByLabel('Mark as read').first().click();
    
    // Verify unread count is updated
    await expect(unreadBadge).toHaveText('1');
    
    // Verify "All notifications" link works
    await page.getByText('همه اعلان‌ها').click();
    await expect(page).toHaveURL(/\/notifications/);
  });

  test('should display and interact with gold price chart', async ({ page }) => {
    // Helper function to generate mock price data for different periods
    const mockPriceData = (period: string) => {
      let dataPoints: {timestamp: string, price: number}[] = [];
      let baseTime = Date.now();
      let interval: number;
      let count: number;
      
      switch (period) {
        case 'day':
          interval = 3600 * 1000; // 1 hour
          count = 24;
          break;
        case 'week':
          interval = 24 * 3600 * 1000; // 1 day
          count = 7;
          break;
        case 'month':
          interval = 24 * 3600 * 1000; // 1 day
          count = 30;
          break;
        case 'year':
          interval = 30 * 24 * 3600 * 1000; // 1 month
          count = 12;
          break;
        default:
          interval = 3600 * 1000;
          count = 24;
      }
      
      for (let i = 0; i < count; i++) {
        dataPoints.push({
          timestamp: new Date(baseTime - i * interval).toISOString(),
          price: 27500000 + (Math.sin(i / 3) * 1000000) // Add some wave pattern
        });
      }
      
      return dataPoints;
    };
    
    // Mock gold price API with different period responses
    await page.route('**/api/market/gold-price**', async (route) => {
      const url = route.request().url();
      const periodMatch = url.match(/period=([^&]+)/);
      const period = periodMatch ? periodMatch[1] : 'day';
      
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: mockPriceData(period)
        })
      });
    });

    // Mock wallet balance API for dashboard 
    await page.route('**/api/wallet/balance', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            gold: { balance: 4.8729, valueInIrt: 132741500, pendingTransactions: 0 },
            irt: { balance: 54350000, pendingDeposits: 0 }
          }
        })
      });
    });

    // Visit dashboard
    await page.goto('/dashboard');
    
    // Verify price chart widget is visible
    await expect(page.getByText('قیمت زنده طلا')).toBeVisible();
    
    // Test period selector tabs
    const periodTabs = ['روز', 'هفته', 'ماه', 'سال'];
    
    for (const periodTab of periodTabs) {
      // Click on period tab
      await page.getByRole('tab', { name: periodTab }).click();
      
      // Wait for chart to update
      await page.waitForTimeout(300);
      
      // Verify chart is still visible after changing period
      await expect(page.locator('.recharts-wrapper')).toBeVisible();
    }
    
    // Check current price display
    await expect(page.getByText(/قیمت فعلی/i)).toBeVisible();
    const priceElement = page.getByText(/۲۷,۵۰۰,۰۰۰/);
    await expect(priceElement).toBeVisible();
    
    // Hover over chart to show tooltip
    const chartArea = page.locator('.recharts-surface');
    await chartArea.hover({ position: { x: 150, y: 100 } });
    
    // Verify tooltip appears with price and time information
    await expect(page.locator('.recharts-tooltip-wrapper')).toBeVisible();
    
    // Click on "مشاهده جزئیات" button
    await page.getByRole('link', { name: /مشاهده جزئیات/i }).click();
    
    // Verify navigation to detailed price page
    await expect(page).toHaveURL(/\/market/);
  });
}); 