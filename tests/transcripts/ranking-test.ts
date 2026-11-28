import { test, expect } from '@playwright/test';

test('transcript ranking includes intake year filter', async ({ page }) => {
  await page.goto('/portal/transcript?phone=08012345678');
  await page.login();
  
  // Should show position within correct intake
  const position = page.locator('.transcript-position');
  await expect(position).toBeVisible();
  
  // Position should match the intake filter
  await expect(page.locator('text=Intake 2026')).toBeVisible();
});

test('transcript shows correct cohort size', async ({ page }) => {
  await page.goto('/portal/transcript?phone=08012345678');
  await page.login();
  
  const cohortSize = page.locator('.cohort-size');
  await expect(cohortSize).toBeVisible();
  await expect(cohortSize).toContainText(/\d+ students/);
});