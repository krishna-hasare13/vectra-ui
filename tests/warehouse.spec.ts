import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';
import { findFreeLocationCode, loadPalletViaUI, unloadPalletViaUI } from './helpers/warehouse';

test.describe('Warehouse 5x5 Grid Operations & Pallet Lifecycle', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'Admin');
    await page.locator('aside nav a[href="/warehouse"]').click();
    await page.waitForURL('**/warehouse');
    await page.waitForLoadState('domcontentloaded');
    await page.locator('button[aria-label*="Location A1"]').waitFor({ state: 'visible', timeout: 15000 });
  });

  test('1. Verify 25 physical grid positions, coordinates A1-E5 and A1 transfer point', async ({
    page,
  }) => {
    // 1. Verify Column headers COL A - COL E
    for (const col of ['A', 'B', 'C', 'D', 'E']) {
      await expect(page.locator(`text=COL ${col}`).first()).toBeVisible();
    }

    // 2. Verify Row labels ROW 1 - ROW 5
    for (const row of [1, 2, 3, 4, 5]) {
      await expect(page.locator(`text=ROW ${row}`).first()).toBeVisible();
    }

    // 3. Verify exactly 25 grid location buttons exist
    const gridButtons = page.locator('button[aria-label*="Location"]');
    await expect(gridButtons).toHaveCount(25);

    // 4. Verify A1 is designated as Transfer Point
    const a1Button = page.locator('button[aria-label*="Location A1"]');
    await expect(a1Button).toBeVisible();
    const a1Aria = await a1Button.getAttribute('aria-label');
    expect(a1Aria?.toLowerCase()).toContain('transfer');

    // 5. Verify exactly 24 permanent storage locations (all buttons except A1)
    const storageButtons = page.locator(
      'button[aria-label*="Location"]:not([aria-label*="Location A1"])'
    );
    await expect(storageButtons).toHaveCount(24);

    // 6. Verify total capacity displays 24
    await expect(page.locator('text=Total Storage')).toBeVisible();
    await expect(page.locator('text=24').first()).toBeVisible();
  });

  test('2. Pallet inspection dialog opens and displays details on click', async ({ page }) => {
    // Find an occupied location button
    const occupiedButton = page.locator('button[aria-label*="Occupied"]').first();
    await occupiedButton.waitFor({ state: 'visible', timeout: 15000 });
    await occupiedButton.click();

    // Verify detail dialog appears
    const dialog = page.locator('div[role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: /location/i })).toBeVisible();

    // Verify dialog shows pallet barcode and product details
    await expect(dialog.getByText(/barcode/i).first()).toBeVisible();
    await expect(dialog.getByText(/quantity/i).first()).toBeVisible();

    // Close dialog
    await dialog.locator('button[aria-label="Close dialog"]').click();
    await expect(dialog).not.toBeVisible();
  });

  test('3. Complete browser-driven Pallet Load and Unload lifecycle with inventory synchronization', async ({
    page,
  }) => {
    // 1. Dynamically find a free location on the grid
    const targetLocation = await findFreeLocationCode(page);
    expect(targetLocation).not.toBe('A1');

    // Read initial free count from header card
    const freeCard = page.locator('div.shadow-card:has-text("Free Capacity") .text-2xl').first();
    await freeCard.waitFor({ state: 'visible', timeout: 15000 });
    const initialFreeText = await freeCard.innerText();
    const initialFreeCount = parseInt(initialFreeText.trim(), 10);

    // Generate unique pallet identifiers
    const timestamp = Date.now().toString().slice(-6);
    const testPallet = {
      pallet_number: `PLT-TEST-${timestamp}`,
      barcode: `BC-TEST-${timestamp}`,
      product_name: 'Aerospace Fasteners',
      quantity: 50,
      destination: targetLocation,
    };

    let palletLoaded = false;

    try {
      // 2. Perform Load Pallet via UI dialog
      await loadPalletViaUI(page, testPallet);
      palletLoaded = true;

      // 3. Verify destination slot turns OCCUPIED in the grid
      const slotButton = page.locator(`button[aria-label*="Location ${targetLocation}"]`);
      await expect(slotButton).toHaveAttribute('aria-label', new RegExp(`Occupied.*${testPallet.pallet_number}`, 'i'), {
        timeout: 10000,
      });

      // 4. Verify free capacity decreased by 1
      if (!isNaN(initialFreeCount) && initialFreeCount > 0) {
        await expect(freeCard).toHaveText(String(initialFreeCount - 1), {
          timeout: 10000,
        });
      }

      // 5. Navigate to /inventory and verify pallet appears in active inventory
      await page.locator('aside nav a[href="/inventory"]').click();
      await page.waitForURL('**/inventory');
      await page.waitForLoadState('domcontentloaded');

      // Use search bar to filter for the newly loaded pallet
      await page.getByPlaceholder(/search by pallet/i).fill(testPallet.pallet_number);
      await expect(page.locator('tbody tr')).toHaveCount(1);
      await expect(page.locator('tbody')).toContainText(testPallet.pallet_number);
      await expect(page.locator('tbody')).toContainText(testPallet.barcode);
      await expect(page.locator('tbody')).toContainText(targetLocation);

      // Return to warehouse page for unload via sidebar
      await page.locator('aside nav a[href="/warehouse"]').click();
      await page.waitForURL('**/warehouse');
      await page.waitForLoadState('domcontentloaded');
      await page.locator('button[aria-label*="Location A1"]').waitFor({ state: 'visible', timeout: 15000 });

      // 6. Perform Unload Pallet via UI dialog
      await unloadPalletViaUI(page, targetLocation);
      palletLoaded = false;

      // 7. Verify slot returns to FREE
      await expect(slotButton).toHaveAttribute('aria-label', new RegExp(`Location ${targetLocation}: Free`, 'i'), {
        timeout: 10000,
      });

      // 8. Verify free capacity returned to initial value
      if (!isNaN(initialFreeCount) && initialFreeCount > 0) {
        await expect(freeCard).toHaveText(String(initialFreeCount), {
          timeout: 10000,
        });
      }

      // 9. Navigate back to /inventory via sidebar and verify pallet is removed from active inventory
      await page.locator('aside nav a[href="/inventory"]').click();
      await page.waitForURL('**/inventory');
      await page.waitForLoadState('domcontentloaded');
      await page.getByPlaceholder(/search by pallet/i).fill(testPallet.pallet_number);
      await expect(page.locator('tbody tr')).toHaveCount(1);
      await expect(page.locator('tbody')).toContainText(/no pallets match your filter criteria/i);
    } finally {
      // Cleanup safety: if test failed before unload, ensure pallet is unloaded
      if (palletLoaded) {
        try {
          await page.goto('/warehouse');
          await unloadPalletViaUI(page, targetLocation);
        } catch {
          // ignore cleanup errors
        }
      }
    }
  });
});
