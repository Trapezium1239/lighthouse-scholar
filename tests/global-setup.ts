/**
 * Global Playwright Setup
 * Runs before all tests
 */

const { chromium } = require('playwright');

module.exports = async function () {
  // Launch browser for test environment setup
  const browser = await chromium.launch({
    headless: true,
  });
  
  // Could initialize test data, reset databases, etc.
  
  // Expose browser to tests if needed
  global.__playwright_browser = browser;
};