import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';
import { getAuthToken, fetchAnalyticsSummary, fetchShuttle } from './helpers/api';

test.describe('Analytics & Shuttle Telemetry', () => {
  test('1. Verify analytics metrics math, 7-day history and shuttle telemetry', async ({ page }) => {
    // Obtain backend ground-truth values via direct API
    const token = await getAuthToken('Admin');
    const apiSummary = await fetchAnalyticsSummary(token);
    const apiShuttle = await fetchShuttle(token);

    await loginAs(page, 'Admin');
    await page.locator('aside nav a[href="/analytics"]').click();
    await page.waitForURL('**/analytics');
    await page.waitForLoadState('domcontentloaded');

    // 1. Verify Total Storage Capacity is exactly 24
    await expect(page.locator('text=Total Storage Capacity')).toBeVisible();
    await expect(page.locator('div.shadow-card:has-text("Total Storage Capacity") .text-3xl')).toHaveText(
      String(apiSummary.total_capacity)
    );

    // 2. Verify Occupied and Free slots match API
    await expect(page.locator('div.shadow-card:has-text("Currently Occupied") .text-3xl')).toHaveText(
      String(apiSummary.occupied_count)
    );
    await expect(page.locator('div.shadow-card:has-text("Available Capacity") .text-3xl')).toHaveText(
      String(apiSummary.free_count)
    );

    // 3. Verify Occupied + Free == Total Capacity
    expect(apiSummary.occupied_count + apiSummary.free_count).toBe(apiSummary.total_capacity);

    // 4. Verify 7 historical dates are rendered in the tabular view
    const tableRows = page.locator('table[aria-label*="Historical"] tbody tr');
    await expect(tableRows).toHaveCount(7);

    // 5. Navigate to Dashboard via sidebar navigation to verify Autonomous Shuttle Telemetry
    await page.locator('aside nav a[href="/dashboard"]').click();
    await page.waitForURL('**/dashboard');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.getByText(/autonomous shuttle system/i)).toBeVisible();
    await expect(page.getByText(apiShuttle.identifier)).toBeVisible();
    await expect(page.getByText(apiShuttle.status)).toBeVisible();
    await expect(page.getByText(`${apiShuttle.battery_level}%`)).toBeVisible();
  });

  test('2. Technician dashboard derives counts without making restricted analytics API calls', async ({
    page,
  }) => {
    const analyticsRequests: string[] = [];

    // Intercept network requests
    page.on('request', (req) => {
      if (req.url().includes('/api/v1/analytics/')) {
        analyticsRequests.push(req.url());
      }
    });

    await loginAs(page, 'Technician');
    await page.waitForLoadState('networkidle');

    // Verify ZERO requests were made to /api/v1/analytics/*
    expect(analyticsRequests).toHaveLength(0);

    // Verify Technician sees operational metrics and Technician Operations Desk
    await expect(page.getByText(/technician operations desk/i)).toBeVisible();
    await expect(page.locator('text=Storage Capacity')).toBeVisible();
    await expect(page.locator('text=24').first()).toBeVisible();
  });
});
