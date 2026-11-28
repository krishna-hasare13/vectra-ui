import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

const VIEWPORTS = [
  { name: '1440px Desktop', width: 1440, height: 900 },
  { name: '1024px Laptop', width: 1024, height: 768 },
  { name: '768px Tablet', width: 768, height: 1024 },
  { name: '390px Mobile', width: 390, height: 844 },
];

test.describe('Responsive Layout & Viewport Verification', () => {
  for (const vp of VIEWPORTS) {
    test(`Verify pages on ${vp.name} (${vp.width}x${vp.height}) without horizontal overflow`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1. Login Page
      await page.goto('/login');
      await page.waitForLoadState('domcontentloaded');

      const loginOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(loginOverflow).toBeFalsy();

      // 2. Authenticate and check Dashboard
      await loginAs(page, 'Admin');
      await page.waitForLoadState('domcontentloaded');

      const dashOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(dashOverflow).toBeFalsy();

      // 3. Warehouse Grid
      if (vp.width < 768) {
        const toggleBtn = page.locator('button[aria-label="Toggle navigation menu"]');
        await expect(toggleBtn).toBeVisible();
        await toggleBtn.click();
        await page.getByRole('link', { name: /warehouse/i }).click();
      } else {
        await page.getByRole('link', { name: /warehouse/i }).click();
      }
      await page.waitForURL('**/warehouse');
      await page.locator('button[aria-label*="Location A1"]').waitFor({ state: 'visible', timeout: 15000 });

      // Verify all 25 grid locations remain accessible
      const buttons = page.locator('button[aria-label*="Location"]');
      await expect(buttons).toHaveCount(25);

      const warehouseOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(warehouseOverflow).toBeFalsy();

      // 4. Mobile Drawer navigation on small screens
      if (vp.width < 768) {
        const toggleBtn = page.locator('button[aria-label="Toggle navigation menu"]');
        await expect(toggleBtn).toBeVisible();
        await toggleBtn.click();
        await expect(page.getByRole('link', { name: 'Inventory', exact: true })).toBeVisible();
      }
    });
  }
});
