/**
 * API Test Helpers for Playwright
 */

import { test, expect } from '@playwright/test';

/** Login as student */
export async function loginAsStudent(page, phone = '08012345678') {
  await page.goto('/portal/login');
  await page.fill('input[name="phone"]', phone);
  await page.fill('input[name="pin"]', '1234');
  await page.click('button:contains("Login")');
  await expect(page).toHaveURL(/.*\/portal/);
}

/** Login as admin */
export async function loginAsAdmin(page) {
  await page.goto('/');
  await page.fill('input[name="username"]', 'admin');
  await page.fill('input[name="password"]', 'admin-secret');
  await page.click('button:contains("Login")');
  await expect(page.locator('.dashboard')).toBeVisible();
}

/** Login as tutor */
export async function loginAsTutor(page) {
  await page.goto('/');
  await page.fill('input[name="username"]', 'tutor');
  await page.fill('input[name="password"]', 'tutor-secret');
  await page.click('button:contains("Login")');
  await expect(page.locator('.tutor-dashboard')).toBeVisible();
}

/** API test helper */
export async function apiRequest(page, endpoint, options = {}) {
  const url = `http://localhost:3000${endpoint}`;
  const response = await page.request.post(url, options);
  return response;
}

/** Expect API success */
export async function expectApiSuccess(response) {
  await expect(response).toHaveStatus(200);
  const body = await response.json();
  expect(body.ok).toBe(true);
}