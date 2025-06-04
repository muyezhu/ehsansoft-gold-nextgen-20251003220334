import { test, expect } from '@playwright/test';

/**
 * Deposit and Withdrawal E2E test
 *
 * This test covers:
 * 1. Depositing funds from the deposit page
 * 2. Withdrawing funds from the withdrawal page
 */

test.describe('Deposit and Withdrawal Flow', () => {
  test.use({ storageState: './playwright/.auth/user.json' });

  test('should deposit and withdraw successfully', async ({ page }) => {
    // Visit deposit page and submit deposit request
    await page.goto('/funds/deposit');
    await page.getByLabel(/مبلغ افزایش موجودی/i).fill('500000');
    await page.getByRole('button', { name: /پرداخت و افزایش موجودی/i }).click();
    await expect(page.getByText(/پرداخت موفق/)).toBeVisible();

    // Visit withdrawal page and submit withdrawal request
    await page.goto('/funds/withdraw');
    await page.getByLabel(/مبلغ برداشت/i).fill('100000');
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: /ثبت درخواست برداشت/i }).click();
    await expect(page.getByText(/درخواست برداشت وجه با موفقیت ثبت شد/)).toBeVisible();
  });
});
