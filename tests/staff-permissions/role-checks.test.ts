import { test, expect } from '@playwright/test';

test('super admin can manage staff', async ({ page }) => {
  await page.goto('/');
  await page.fill('input[name="username"]', 'superadmin');
  await page.fill('input[name="password"]', 'super-secret');
  await page.click('button:contains("Login")');
  
  // Navigate to staff management
  await page.click('text=Staff Management');
  
  // Should see create staff button
  await expect(page.locator('text=Create Staff Account')).toBeVisible();
});

test('tutor can only access assigned classes', async ({ page }) => {
  await page.goto('/');
  await page.loginAsTutor(); // custom helper
  
  // Should not see "Manage all students" button
  await expect(page.locator('text=Manage all students')).not.toBeVisible();
  
  // Should see "Enter scores for own class" button
  await expect(page.locator('text=Enter scores for own class')).toBeVisible();
});

test('admin can view all students but not manage staff', async ({ page }) => {
  await page.goto('/');
  await page.loginAsAdmin(); // custom helper
  
  // Should see manage students option
  await expect(page.locator('text=Manage students')).toBeVisible();
  
  // Should NOT see create staff button
  await expect(page.locator('text=Create Staff Account')).not.toBeVisible();
});