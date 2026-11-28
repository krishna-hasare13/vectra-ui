import { defineConfig, devices } from '@playwright/test';

/**
 * Normalizes a base URL by removing any trailing slashes.
 */
function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

// 1. Resolve Frontend UI URL: UI_BASE_URL first, then BASE_URL, then local fallback
const rawUiUrl = process.env.UI_BASE_URL || process.env.BASE_URL || 'http://localhost:5173';
const uiBaseUrl = normalizeUrl(rawUiUrl);

// 2. Resolve Backend API URL: API_BASE_URL with local fallback
const rawApiUrl = process.env.API_BASE_URL || 'http://127.0.0.1:8000';
const apiBaseUrl = normalizeUrl(rawApiUrl);

// Expose resolved URLs into process.env so test helpers can access them consistently
process.env.RESOLVED_UI_BASE_URL = uiBaseUrl;
process.env.RESOLVED_API_BASE_URL = apiBaseUrl;

// 3. Configure reporters: List reporter for terminal + JSON reporter if PLAYWRIGHT_JSON_OUTPUT_FILE is set
const reporters: any[] = [['list']];
if (process.env.PLAYWRIGHT_JSON_OUTPUT_FILE) {
  reporters.push(['json', { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE }]);
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1, // Single worker for deterministic state-changing warehouse operations
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
  reporter: reporters,
  use: {
    baseURL: uiBaseUrl,
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15000,
    navigationTimeout: 20000,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
