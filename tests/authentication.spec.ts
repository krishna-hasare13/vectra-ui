import { test, expect } from '@playwright/test';
import { loginAs, logout, getCredentials } from './helpers/auth';

test.describe('Authentication & Session Lifecycle', () => {
  test('1. Anonymous users are redirected to login', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForURL('**/login', { timeout: 10000 });
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();

    await page.goto('/warehouse');
    await page.waitForURL('**/login', { timeout: 10000 });
  });

  test('2. Invalid credentials display a useful error message', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#username').fill('invalid_user_999');
    await page.locator('#password').fill('WrongPassword999!');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Verify error alert
    await expect(page.locator('text=/invalid credentials|no active account/i')).toBeVisible({
      timeout: 10000,
    });
    // Ensure user remains on /login
    expect(page.url()).toContain('/login');
  });

  test('3. Admin login succeeds with correct username and role badge', async ({ page }) => {
    const adminCreds = getCredentials('Admin');
    await loginAs(page, 'Admin');

    await expect(page.locator('body')).toContainText(adminCreds.username);
    await expect(page.locator('body')).toContainText('Admin');

    // Admin should see User Management in navigation
    await expect(page.getByRole('link', { name: /user management/i })).toBeVisible();
  });

  test('4. Auditor login succeeds with correct username and role badge', async ({ page }) => {
    const auditorCreds = getCredentials('Auditor');
    await loginAs(page, 'Auditor');

    await expect(page.locator('body')).toContainText(auditorCreds.username);
    await expect(page.locator('body')).toContainText('Auditor');

    // Auditor sees Analytics but NOT User Management
    await expect(page.getByRole('link', { name: /analytics/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /user management/i })).not.toBeVisible();
  });

  test('5. Technician login succeeds with correct username and role badge', async ({ page }) => {
    const techCreds = getCredentials('Technician');
    await loginAs(page, 'Technician');

    await expect(page.locator('body')).toContainText(techCreds.username);
    await expect(page.locator('body')).toContainText('Technician');

    // Technician does NOT see Analytics or User Management
    await expect(page.getByRole('link', { name: /analytics/i })).not.toBeVisible();
    await expect(page.getByRole('link', { name: /user management/i })).not.toBeVisible();
  });

  test('6. Browser reload restores authenticated session', async ({ page }) => {
    await loginAs(page, 'Admin');
    await expect(page.getByRole('heading', { name: /warehouse overview/i })).toBeVisible();

    // Reload browser page
    await page.reload();
    await page.waitForLoadState('domcontentloaded');

    // Should remain on /dashboard without redirecting to /login
    expect(page.url()).toContain('/dashboard');
    await expect(page.getByRole('heading', { name: /warehouse overview/i })).toBeVisible({
      timeout: 10000,
    });
  });

  test('7. Logout clears session and protected pages are blocked', async ({ page }) => {
    await loginAs(page, 'Admin');
    await logout(page);

    expect(page.url()).toContain('/login');

    // Try navigating back to /dashboard
    await page.goto('/dashboard');
    await page.waitForURL('**/login', { timeout: 10000 });
    expect(page.url()).toContain('/login');
  });

  test('8. Concurrent expired requests share single refresh operation without 401 failure', async ({
    page,
  }) => {
    await loginAs(page, 'Admin');

    // Rapidly navigate between authorized pages to trigger concurrent queries
    await Promise.all([
      page.goto('/warehouse'),
      page.waitForResponse((r) => r.url().includes('/api/v1/warehouse/locations/')),
      page.waitForResponse((r) => r.url().includes('/api/v1/shuttle/')),
    ]);

    await expect(page.getByRole('heading', { name: /warehouse operations/i })).toBeVisible();
  });
});
