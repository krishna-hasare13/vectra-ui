import { test, expect } from '@playwright/test';
import { loginAs, logout } from './helpers/auth';

test.describe('Administrator User Management & RBAC Controls', () => {
  test('Complete user provisioning, role update, deactivation/reactivation and password reset lifecycle', async ({
    page,
  }) => {
    await loginAs(page, 'Admin');
    await page.locator('aside nav a[href="/users"]').click();
    await page.waitForURL('**/users');
    await page.waitForLoadState('domcontentloaded');

    const timestamp = Date.now().toString().slice(-6);
    const testUser = {
      username: `test_tech_${timestamp}`,
      password: 'InitTestPassword123!',
      newPassword: 'UpdatedPassword123!',
      role: 'Technician' as const,
    };

    // 1. Verify Admin cannot create unauthorized administrator accounts
    const createBtn = page.getByRole('button', { name: /create user/i });
    await createBtn.click();
    const createDialog = page.locator('div[role="dialog"]');
    await expect(createDialog).toBeVisible();

    // Verify role select options strictly include only Technician and Auditor
    const roleSelect = createDialog.locator('select');
    const options = await roleSelect.locator('option').allInnerTexts();
    expect(options.some((opt) => opt.toLowerCase().includes('admin'))).toBeFalsy();

    // 2. Provision new Technician user
    await createDialog.locator('input[placeholder*="auditor_john"]').fill(testUser.username);
    await createDialog.locator('input[placeholder*="Min 8"]').fill(testUser.password);
    await roleSelect.selectOption('Technician');
    await createDialog.getByRole('button', { name: /provision account/i }).click();

    // Verify success toast and dialog close
    await expect(createDialog).not.toBeVisible({ timeout: 10000 });
    await expect(page.locator('body')).toContainText(/created with Technician role/i);

    // Verify user appears in table
    const userRow = page.locator(`tr:has-text("${testUser.username}")`);
    await expect(userRow).toBeVisible();
    await expect(userRow).toContainText('Technician');
    await expect(userRow).toContainText('Active');

    // 3. Verify newly created user can log in
    await logout(page);
    await page.locator('#username').fill(testUser.username);
    await page.locator('#password').fill(testUser.password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await expect(page.locator('body')).toContainText(testUser.username);
    await expect(page.locator('body')).toContainText('Technician');

    // 4. Log back in as Admin to edit role
    await logout(page);
    await loginAs(page, 'Admin');
    await page.locator('aside nav a[href="/users"]').click();
    await page.waitForURL('**/users');
    await page.waitForLoadState('domcontentloaded');

    const targetRow = page.locator(`tr:has-text("${testUser.username}")`);
    await targetRow.waitFor({ state: 'visible', timeout: 15000 });
    await targetRow.getByRole('button', { name: /role/i }).click();
    const roleDialog = page.locator('div[role="dialog"]');
    await expect(roleDialog).toBeVisible();
    await roleDialog.locator('input[value="Auditor"]').check();
    await roleDialog.getByRole('button', { name: /save role/i }).click();
    await expect(roleDialog).not.toBeVisible({ timeout: 10000 });
    await expect(targetRow).toContainText('Auditor');

    // 5. Deactivate user account
    await targetRow.getByRole('button', { name: /deactivate/i }).click();
    const deactDialog = page.locator('div[role="dialog"]');
    await expect(deactDialog).toBeVisible();
    await deactDialog.getByRole('button', { name: /deactivate account/i }).click();
    await expect(deactDialog).not.toBeVisible({ timeout: 10000 });
    await expect(targetRow).toContainText('Deactivated');

    // Verify deactivated user cannot log in
    await logout(page);
    await page.locator('#username').fill(testUser.username);
    await page.locator('#password').fill(testUser.password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.locator('text=/user account is deactivated|invalid credentials/i')).toBeVisible({
      timeout: 10000,
    });

    // 6. Reactivate user account (Admin)
    await loginAs(page, 'Admin');
    await page.locator('aside nav a[href="/users"]').click();
    await page.waitForURL('**/users');
    await page.waitForLoadState('domcontentloaded');

    const reactRow = page.locator(`tr:has-text("${testUser.username}")`);
    await reactRow.waitFor({ state: 'visible', timeout: 15000 });
    await reactRow.getByRole('button', { name: /reactivate/i }).click();
    const reactDialog = page.locator('div[role="dialog"]');
    await expect(reactDialog).toBeVisible();
    await reactDialog.getByRole('button', { name: /reactivate account/i }).click();
    await expect(reactDialog).not.toBeVisible({ timeout: 10000 });
    await expect(reactRow).toContainText('Active');

    // 7. Verify original password remains valid upon reactivation
    await logout(page);
    await page.locator('#username').fill(testUser.username);
    await page.locator('#password').fill(testUser.password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await expect(page.locator('body')).toContainText(testUser.username);

    // 8. Reset password (Admin)
    await logout(page);
    await loginAs(page, 'Admin');
    await page.locator('aside nav a[href="/users"]').click();
    await page.waitForURL('**/users');
    await page.waitForLoadState('domcontentloaded');

    const resetRow = page.locator(`tr:has-text("${testUser.username}")`);
    await resetRow.waitFor({ state: 'visible', timeout: 15000 });
    await resetRow.getByRole('button', { name: /reset/i }).click();
    const resetDialog = page.locator('div[role="dialog"]');
    await expect(resetDialog).toBeVisible();
    await resetDialog.locator('input[placeholder*="Min 8"]').fill(testUser.newPassword);
    await resetDialog.locator('input[placeholder*="Repeat"]').fill(testUser.newPassword);
    await resetDialog.getByRole('button', { name: /reset & invalidate/i }).click();
    await expect(resetDialog).not.toBeVisible({ timeout: 10000 });

    // 9. Verify old password is now rejected, but new password works
    await logout(page);
    await page.locator('#username').fill(testUser.username);
    await page.locator('#password').fill(testUser.password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.locator('text=/invalid credentials/i')).toBeVisible({ timeout: 10000 });

    await page.locator('#password').fill(testUser.newPassword);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await expect(page.locator('body')).toContainText(testUser.username);

    // Cleanup: deactivating disposable user
    await logout(page);
    await loginAs(page, 'Admin');
    await page.locator('aside nav a[href="/users"]').click();
    await page.waitForURL('**/users');
    const cleanupRow = page.locator(`tr:has-text("${testUser.username}")`);
    await cleanupRow.waitFor({ state: 'visible', timeout: 15000 });
    if (await cleanupRow.getByRole('button', { name: /deactivate/i }).isVisible()) {
      await cleanupRow.getByRole('button', { name: /deactivate/i }).click();
      await page.locator('div[role="dialog"]').getByRole('button', { name: /deactivate account/i }).click();
    }
  });
});
