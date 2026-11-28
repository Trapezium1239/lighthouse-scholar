import { test, expect } from '@playwright/test';

test('student can login with phone number', async ({ page }) => {
  await page.goto('/');
  await page.fill('input[placeholder*="Phone"]', '08012345678');
  await page.click('button:contains("Verify Access")');
  await expect(page).toHaveURL(/.*\/portal/);
});

test('student login with PIN', async ({ page }) => {
  await page.goto('/portal/login');
  await page.fill('input[name="phone"]', '08012345678');
  await page.fill('input[name="pin"]', '1234');
  await page.click('button:contains("Login")');
  await expect(page.locator('.welcome-message')).toBeVisible();
});

test('student login shows error for invalid phone', async ({ page }) => {
  await page.goto('/portal/login');
  await page.fill('input[name="phone"]', 'invalid');
  await page.click('button:contains("Login")');
  await expect(page.locator('.error-message')).toBeVisible();
});