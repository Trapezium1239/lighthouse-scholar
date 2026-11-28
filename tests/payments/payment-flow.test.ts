import { test, expect } from '@playwright/test';

test('student can make a payment', async ({ page }) => {
  await page.goto('/portal');
  await page.login();
  
  // Navigate to payments
  await page.click('text=Pay Fees');
  await page.fill('input[name="amount"]', '5000');
  await page.fill('input[name="reference"]', 'PAY-2024-001');
  await page.click('button:contains("Pay Now")');
  
  // Should show success message
  await expect(page.locator('.payment-success')).toBeVisible({ timeout: 5000 });
});

test('payment idempotency', async ({ page }) => {
  await page.goto('/portal');
  await page.login();
  
  await page.click('text=Pay Fees');
  await page.fill('input[name="amount"]', '3000');
  await page.fill('input[name="reference"]', 'IDEMO-001');
  
  // Submit with idempotency key
  await page.fill('input[name="idempotencyKey"]', `idem_${Date.now()}`);
  await page.click('button:contains("Pay Now")');
  
  // Should show idempotent confirmation
  await expect(page.locator('.idempotent-badge')).toBeVisible({ timeout: 3000 });
});