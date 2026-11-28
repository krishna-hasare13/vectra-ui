import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';
import { findFreeLocationCode, loadPalletViaUI, unloadPalletViaUI } from './helpers/warehouse';

test.describe('Cross-Session Real-Time Synchronization', () => {
  test('Two independent sessions (Technician and Auditor) synchronize warehouse mutations under 5 seconds without page reload', async ({
    browser,
  }) => {
    // 1. Create Context A for Technician
    const contextTech = await browser.newContext();
    const pageTech = await contextTech.newPage();
    await loginAs(pageTech, 'Technician');
    await pageTech.locator('aside nav a[href="/warehouse"]').click();
    await pageTech.waitForURL('**/warehouse');
    await pageTech.waitForLoadState('domcontentloaded');
    await pageTech.locator('button[aria-label*="Location A1"]').waitFor({ state: 'visible', timeout: 15000 });

    // 2. Create Context B for Auditor
    const contextAuditor = await browser.newContext();
    const pageAuditor = await contextAuditor.newPage();
    await loginAs(pageAuditor, 'Auditor');
    await pageAuditor.locator('aside nav a[href="/warehouse"]').click();
    await pageAuditor.waitForURL('**/warehouse');
    await pageAuditor.waitForLoadState('domcontentloaded');
    await pageAuditor.locator('button[aria-label*="Location A1"]').waitFor({ state: 'visible', timeout: 15000 });

    // Perform two synchronization cycles to verify repeatability
    for (let iteration = 1; iteration <= 2; iteration++) {
      console.log(`\n--- Starting Cross-Session Sync Iteration ${iteration} ---`);

      // Find an actually free location in Technician's view
      const targetLocation = await findFreeLocationCode(pageTech);
      expect(targetLocation).not.toBe('A1');

      // Verify Auditor's view initially shows this slot as Free
      const auditorSlotBtn = pageAuditor.locator(
        `button[aria-label*="Location ${targetLocation}"]`
      );
      await expect(auditorSlotBtn).toHaveAttribute(
        'aria-label',
        new RegExp(`Location ${targetLocation}: Free`, 'i')
      );

      const uniqueId = `${Date.now()}_${iteration}`;
      const syncPallet = {
        pallet_number: `PLT-SYNC-${uniqueId.slice(-6)}`,
        barcode: `BC-SYNC-${uniqueId.slice(-6)}`,
        product_name: 'Telemetry Sensors',
        quantity: 25,
        destination: targetLocation,
      };

      let palletLoaded = false;

      try {
        // --- STEP 1: LOAD PALLET IN TECHNICIAN SESSION ---
        const loadStartTime = Date.now();
        await loadPalletViaUI(pageTech, syncPallet);
        palletLoaded = true;

        // --- STEP 2: MEASURE SYNC LATENCY IN AUDITOR SESSION ---
        // Auditor session MUST update via 3-second background polling without manual page refresh
        const syncDetectStart = Date.now();
        await expect(auditorSlotBtn).toHaveAttribute(
          'aria-label',
          new RegExp(`Occupied.*${syncPallet.pallet_number}`, 'i'),
          { timeout: 5000 } // Strict 5.0 second mandatory timeout!
        );
        const syncDetectEnd = Date.now();
        const loadSyncElapsedSeconds = (syncDetectEnd - syncDetectStart) / 1000;
        const totalLoadElapsedSeconds = (syncDetectEnd - loadStartTime) / 1000;

        console.log(
          `Iteration ${iteration} - Load Sync Time: ${loadSyncElapsedSeconds.toFixed(3)}s (Total from trigger: ${totalLoadElapsedSeconds.toFixed(3)}s)`
        );
        expect(loadSyncElapsedSeconds).toBeLessThan(5.0);

        // --- STEP 3: UNLOAD PALLET IN TECHNICIAN SESSION ---
        const unloadStartTime = Date.now();
        await unloadPalletViaUI(pageTech, targetLocation);
        palletLoaded = false;

        // --- STEP 4: MEASURE UNLOAD SYNC LATENCY IN AUDITOR SESSION ---
        // Auditor session MUST return to Free via background polling without refresh
        const unloadDetectStart = Date.now();
        await expect(auditorSlotBtn).toHaveAttribute(
          'aria-label',
          new RegExp(`Location ${targetLocation}: Free`, 'i'),
          { timeout: 5000 } // Strict 5.0 second mandatory timeout!
        );
        const unloadDetectEnd = Date.now();
        const unloadSyncElapsedSeconds = (unloadDetectEnd - unloadDetectStart) / 1000;
        const totalUnloadElapsedSeconds = (unloadDetectEnd - unloadStartTime) / 1000;

        console.log(
          `Iteration ${iteration} - Unload Sync Time: ${unloadSyncElapsedSeconds.toFixed(3)}s (Total from trigger: ${totalUnloadElapsedSeconds.toFixed(3)}s)`
        );
        expect(unloadSyncElapsedSeconds).toBeLessThan(5.0);
      } finally {
        if (palletLoaded) {
          try {
            await unloadPalletViaUI(pageTech, targetLocation);
          } catch {
            // cleanup fallback
          }
        }
      }
    }

    // Cleanup browser contexts
    await contextTech.close();
    await contextAuditor.close();
  });
});
