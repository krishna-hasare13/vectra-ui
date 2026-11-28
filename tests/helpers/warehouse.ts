import { Page, expect } from '@playwright/test';

export interface PalletLoadData {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  destination: string;
}

/**
 * Finds the first free storage location on the warehouse grid (excluding A1).
 */
export async function findFreeLocationCode(page: Page): Promise<string> {
  // Wait for the grid to finish loading
  await page.locator('button[aria-label*="Location A1"]').waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('button[aria-label*="Free"]').first().waitFor({ state: 'visible', timeout: 15000 });

  // Find all location grid buttons that have "Free" in their aria-label
  const freeButtons = page.locator('button[aria-label*="Free"]');
  const count = await freeButtons.count();
  if (count === 0) {
    throw new Error('No free storage locations found on the warehouse grid.');
  }

  // Get the code from the first free button's text or aria-label
  for (let i = 0; i < count; i++) {
    const btn = freeButtons.nth(i);
    const aria = (await btn.getAttribute('aria-label')) || '';
    // Format: "Location B3: Free"
    const match = aria.match(/Location ([A-E][1-5]):/i);
    if (match && match[1] !== 'A1') {
      return match[1];
    }
  }

  throw new Error('Could not identify a free storage slot (excluding A1).');
}

/**
 * Loads a pallet into the specified destination using the UI dialog.
 */
export async function loadPalletViaUI(page: Page, data: PalletLoadData) {
  // Click "Load Pallet" button (either top button or click slot)
  const loadButton = page.getByRole('button', { name: /load pallet/i }).first();
  await expect(loadButton).toBeVisible();
  await loadButton.click();

  // Wait for dialog to open
  const dialog = page.locator('div[role="dialog"]');
  await expect(dialog).toBeVisible();

  // Fill in pallet details using explicit IDs
  await dialog.locator('#pallet_number').fill(data.pallet_number);
  await dialog.locator('#barcode').fill(data.barcode);
  await dialog.locator('#product_name').fill(data.product_name);
  await dialog.locator('#quantity').fill(String(data.quantity));

  // Select destination slot
  await dialog.locator('#destination').selectOption(data.destination);

  // Submit form
  await dialog.getByRole('button', { name: /execute load/i }).click();

  // Wait for dialog to close
  await expect(dialog).not.toBeVisible({ timeout: 10000 });

  // Verify toast notification
  await expect(page.locator('body')).toContainText(/loaded into slot/i);
}

/**
 * Unloads a pallet from the specified location code using the UI dialog.
 */
export async function unloadPalletViaUI(page: Page, locationCode: string) {
  // Find the button for this location code
  const slotButton = page.locator(`button[aria-label*="Location ${locationCode}"]`);
  await expect(slotButton).toBeVisible();
  await slotButton.click();

  // Detail dialog should appear
  const detailDialog = page.locator('div[role="dialog"]');
  await expect(detailDialog).toBeVisible();

  // Click "Unload Pallet" button inside detail dialog
  const unloadButton = detailDialog.getByRole('button', { name: /unload pallet/i });
  await expect(unloadButton).toBeVisible();
  await unloadButton.click();

  // Confirm unload in confirmation dialog
  const confirmDialog = page.locator('div[role="dialog"]');
  const confirmBtn = confirmDialog.getByRole('button', { name: /confirm unload/i });
  await expect(confirmBtn).toBeVisible();
  await confirmBtn.click();

  // Wait for dialog to disappear and verify toast
  await expect(confirmDialog).not.toBeVisible({ timeout: 10000 });
  await expect(page.locator('body')).toContainText(/unloaded successfully/i);
}
