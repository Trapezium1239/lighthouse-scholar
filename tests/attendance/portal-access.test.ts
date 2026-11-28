import { test, expect } from '@playwright/test';

test('portal requires authentication for attendance', async ({ page }) => {
  await page.goto('/portal/attendance?phone=08012345678');
  
  // Should require login
  await expect(page.locator('.auth-required')).toBeVisible();
});

test('authenticated portal shows attendance records', async ({ page }) => {
  await page.login();
  
  // Should show attendance data after login
  await expect(page.locator('.attendance-records')).toBeVisible();
  
  // Should show attendance percentage
  await expect(page.locator('.attendance-percentage')).toBeVisible();
});

test('attendance can be filtered by date range', async ({ page }) => {
  await page.login();
  
  // Filter by date
  await page.fill('input[name="startDate"]', '2024-01-01');
  await page.fill('input[name="endDate"]', '2024-12-31');
  await page.click('button:contains("Apply Filter")');
  
  // Should show filtered attendance records
  await expect(page.locator('.filtered-attendance')).toBeVisible();
});