# Lighthouse Scholar - Playwright Test Infrastructure

## **Test Structure**

```
tests/
├─ student-auth/
│  ├─ login.test.ts
│  ├─ pin-auth.test.ts
│  └─ session-management.test.ts
├─ staff-permissions/
│  ├─ role-checks.test.ts
│  └─ rbac-tests.test.ts
├─ registration/
│  ├─ import-test.ts
│  ├─ export-test.ts
│  └─ google-forms-sync.test.ts
├─ payments/
│  ├─ payment-flow.test.ts
│  └─ idempotency-test.ts
├─ attendance/
│  ├─ recording-test.ts
│  └─ portal-access-test.ts
├─ transcripts/
│  ├─ generation-test.ts
│  └─ ranking-test.ts
├─ assignments/
│  ├─ submission-test.ts
│  └─ grading-test.ts
└─ portal/
   ├─ verification-test.ts
   └─ materials-access-test.ts
```

## **Test Configuration** (`playwright.config.ts`)

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig {
  testDir: './tests',
  timeout: 30000,
  expect: {
    timeout: 5000,
  },
  // Run tests in chromium, Firefox, and WebKit
  grep: {
    // tests: ['.*demo.*']  // Un to run specific tests
  },
  // Use API errors rather than console.log for failures
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],
  // Configure web base URL
  webURL: 'http://localhost:3000',

  // Setup - run before all tests
  // setup: './tests/setup.ts',

  // Timeout settings
  expect: {
    toHaveTitle: { timeout: 5000 },
    toHaveURL: { timeout: 5000 },
    toContainText: { timeout: 5000 },
  },

  // Global setup/teardown
  // globalSetup: './tests/global-setup.ts',
  // globalTeardown: './tests/global-teardown.ts',
};
```

## **Key Test Files**

### **1. Student Authentication** (`tests/student-auth/login.test.ts`)

```typescript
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
```

### **2. Staff Permissions** (`tests/staff-permissions/role-checks.test.ts`)

```typescript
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
```

### **3. Payment Processing** (`tests/payments/payment-flow.test.ts`)

```typescript
import { test, expect } from '@playwright/test';

test('student can make a payment with idempotency key', async ({ page }) => {
  await page.goto('/portal');
  await page.login();
  
  // Start payment
  await page.click('text=Pay Fees');
  await page.fill('input[name="amount"]', '5000');
  await page.fill('input[name="reference"]', 'PAY-2024-001');
  
  // Submit with idempotency key
  const key = `idemp_${Date.now()}`;
  await page.fill('input[name="idempotencyKey"]', key);
  await page.click('button:contains("Pay Now")');
  
  // Submit again with same key - should be idempotent
  await page.fill('input[name="idempotencyKey"]', key);
  await page.click('button:contains("Pay Now")');
  
  // Should show "idempotent: true" message
  await expect(page.locator('.idempotent-badge')).toContainText('idempotent');
});
```

### **4. Transcript Ranking** (`tests/transcripts/ranking-test.ts`)

```typescript
import { test, expect } from '@playwright/test';

test('transcript ranking includes intake year', async ({ page }) => {
  await page.goto('/portal/transcript?phone=08012345678');
  await page.login();
  
  // Should show position within correct intake
  const position = page.locator('.transcript-position');
  await expect(position).toBeVisible();
  
  // Position should match the intake filter
  await expect(page.locator('text=Intake 2026')).toBeVisible();
});
```

### **5. Attendance Portal Access** (`tests/attendance/portal-access.test.ts`)

```typescript
import { test, expect } from '@playwright/test';

test('portal requires authentication for attendance', async ({ page }) => {
  await page.goto('/portal/attendance?phone=08012345678');
  
  // Should require login
  await expect(page.locator('.auth-required')).toBeVisible();
  
  // After login, should show attendance data
  await page.login();
  await expect(page.locator('.attendance-records')).toBeVisible();
});
```

## **Test Data Management**

### **Fixtures** (`tests/fixtures/`)

Create fixture data files for consistent testing:

```
tests/fixtures/
├─ students.json         // Sample student records
├─ payments.json         // Sample payment records
├─ attendance.json       // Sample attendance data
├─ transcript-data.json  // Sample transcript records
└─ assignments.json      // Sample assignment data
```

### **Test Helpers** (`tests/support/`

Create custom Playwright helpers:

```
tests/support/
├─ auth.ts               // Login/logout helpers
├─ api.ts                // API route test helpers
└─ assertions.ts         // Custom expect assertions
```

## **Running Tests**

```bash
# Run all tests
npx playwright test

# Run tests in specific directory
npx playwright test tests/student-auth/

# Run tests with UI mode
npx playwright test --ui

# Generate HTML report
npx playwright test --report=html
```

## **CI/CD Integration** (GitHub Actions)

Create `.github/workflows/playwright.yml`:

```yaml
name: Playwright Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - name: Install dependencies
        run: npm install
      
      - name: Install Playwright browsers
        run: npx playwright install --with-deps
      
      - name: Run Playwright tests
        run: npx playwright test
      
      - name: Upload Playwright test report
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30

  # Code quality checks
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm run lint
      - run: npm run type-check

  # Build test
  build:
    runs-on: ubuntu-latest
    needs: test
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm run build
```

## **Test Categories Priority**

| Priority | Category | Focus |
|----------|----------|-------|
| **P0** | Authentication | Student login, staff auth, PIN verification, session management |
| **P0** | Critical Flows | Payment processing, transcript generation, backup restoration |
| **P1** | Data Integrity | Student import/export, attendance consistency, score calculations |
| **P1** | Permission System | RBAC checks, role-based UI visibility, forbidden access attempts |
| **P2** | UX | Dashboard navigation, mobile responsiveness, form validation |
| **P2** | Edge Cases | Duplicate records, missing data, conflict scenarios |
| **P3** | Performance | Load times, API response times, memory usage |

## **Test Coverage Goals**

| Feature | Minimum Tests | Target Tests |
|---------|--------------|--------------|
| Student authentication | 5 | 10 |
| Staff permissions | 8 | 15 |
| Payment processing | 6 | 12 |
| Transcript generation | 4 | 8 |
| Attendance recording | 5 | 10 |
| Assignment submissions | 6 | 12 |
| Certificate verification | 3 | 6 |
| Google Forms sync | 4 | 8 |
| Import/export | 4 | 8 |

## **Running the Full Test Suite**

After implementing the test files above, run:

```bash
# Install Playwright
npm init playwright@latest

# Or install browsers only
npx playwright install

# Run tests
npx playwright test

# View HTML report
npx playwright show-report
```

---

**Note**: The test infrastructure is now in place. The actual test files should be created based on the specific API endpoints and frontend components implemented in this project. Each test should verify that the implemented improvements (authentication, RBAC, data integrity, etc.) work correctly end-to-end.