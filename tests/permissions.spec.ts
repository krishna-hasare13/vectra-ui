import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';
import { getAuthToken } from './helpers/api';

const API_BASE_URL = (process.env.API_BASE_URL || process.env.RESOLVED_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

test.describe('Role-Based Access Control & Permissions', () => {
  test('1. Administrator has full access across all modules and mutations', async ({ page }) => {
    await loginAs(page, 'Admin');

    // Warehouse: Load button is visible
    await page.getByRole('link', { name: /warehouse/i }).click();
    await page.waitForURL('**/warehouse');
    await expect(page.getByRole('button', { name: /load pallet/i })).toBeVisible();

    // Inventory: Accessible
    await page.getByRole('link', { name: /inventory/i }).click();
    await page.waitForURL('**/inventory');
    await expect(page.getByRole('heading', { name: /pallet inventory/i })).toBeVisible();

    // Analytics: Accessible
    await page.getByRole('link', { name: /analytics/i }).click();
    await page.waitForURL('**/analytics');
    await expect(page.getByRole('heading', { name: /warehouse analytics/i })).toBeVisible();

    // User Management: Accessible
    await page.getByRole('link', { name: /user management/i }).click();
    await page.waitForURL('**/users');
    await expect(page.getByRole('heading', { name: /user management/i })).toBeVisible();
  });

  test('2. Auditor is strictly read-only and blocked from user management', async ({ page }) => {
    await loginAs(page, 'Auditor');

    // Warehouse: Load Pallet button is NOT visible
    await page.getByRole('link', { name: /warehouse/i }).click();
    await page.waitForURL('**/warehouse');
    await expect(page.getByRole('button', { name: /load pallet/i })).not.toBeVisible();

    // Inspect slot: Unload button is NOT visible
    const occupiedSlot = page.locator('button[aria-label*="Occupied"]').first();
    await occupiedSlot.waitFor({ state: 'visible', timeout: 15000 });
    await occupiedSlot.click();
    const detailDialog = page.locator('div[role="dialog"]');
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog.getByRole('button', { name: /unload pallet/i })).not.toBeVisible();
    await detailDialog.locator('button[aria-label="Close dialog"]').click();

    // Inventory: No Unload buttons in table
    await page.getByRole('link', { name: /inventory/i }).click();
    await page.waitForURL('**/inventory');
    await expect(page.locator('tbody').getByRole('button', { name: /unload/i })).toHaveCount(0);

    // Analytics: Accessible
    await page.getByRole('link', { name: /analytics/i }).click();
    await page.waitForURL('**/analytics');
    await expect(page.getByRole('heading', { name: /warehouse analytics/i })).toBeVisible();

    // User Management: Blocked with /unauthorized
    await page.evaluate(() => {
      window.history.pushState(null, '', '/users');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.waitForURL('**/unauthorized', { timeout: 10000 });
    await expect(page.getByText(/access restricted/i)).toBeVisible();

    // Backend API Enforcement: Direct POST /api/v1/warehouse/load/ returns 403 Forbidden
    const auditorToken = await getAuthToken('Auditor');
    const apiResp = await fetch(`${API_BASE_URL}/api/v1/warehouse/load/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auditorToken}`,
      },
      body: JSON.stringify({
        pallet_number: 'PLT-FORBIDDEN',
        barcode: 'BC-FORBIDDEN',
        product_name: 'Forbidden',
        quantity: 1,
        destination: 'B2',
      }),
    });
    expect(apiResp.status).toBe(403);
  });

  test('3. Technician can operate warehouse but is blocked from analytics and user management', async ({
    page,
  }) => {
    await loginAs(page, 'Technician');

    // Warehouse: Load Pallet button IS visible
    await page.getByRole('link', { name: /warehouse/i }).click();
    await page.waitForURL('**/warehouse');
    await expect(page.getByRole('button', { name: /load pallet/i })).toBeVisible();

    // Inventory: Accessible
    await page.getByRole('link', { name: /inventory/i }).click();
    await page.waitForURL('**/inventory');
    await expect(page.getByRole('heading', { name: /pallet inventory/i })).toBeVisible();

    // Analytics: Route blocked with /unauthorized
    await page.evaluate(() => {
      window.history.pushState(null, '', '/analytics');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.waitForURL('**/unauthorized', { timeout: 10000 });
    await expect(page.getByText(/access restricted/i)).toBeVisible();

    // User Management: Route blocked with /unauthorized
    await page.evaluate(() => {
      window.history.pushState(null, '', '/users');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.waitForURL('**/unauthorized', { timeout: 10000 });
    await expect(page.getByText(/access restricted/i)).toBeVisible();

    // Backend API Enforcement: Direct GET /api/v1/analytics/summary/ returns 403 Forbidden
    const techToken = await getAuthToken('Technician');
    const apiResp = await fetch(`${API_BASE_URL}/api/v1/analytics/summary/`, {
      headers: {
        Authorization: `Bearer ${techToken}`,
      },
    });
    expect(apiResp.status).toBe(403);
  });
});
