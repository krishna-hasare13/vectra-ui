import { Page, expect } from '@playwright/test';

export interface UserCredentials {
  username: string;
  password: string;
  role: 'Admin' | 'Auditor' | 'Technician';
}

/**
 * Resolves test credentials from evaluator environment variables.
 * Throws a descriptive error if any credentials are missing or empty.
 */
export function getCredentials(role: 'Admin' | 'Auditor' | 'Technician'): UserCredentials {
  let username = '';
  let password = '';

  if (role === 'Admin') {
    username = (process.env.EVAL_ADMIN_USERNAME || '').trim();
    password = (process.env.EVAL_ADMIN_PASSWORD || '').trim();
  } else if (role === 'Auditor') {
    username = (process.env.EVAL_AUDITOR_USERNAME || '').trim();
    password = (process.env.EVAL_AUDITOR_PASSWORD || '').trim();
  } else if (role === 'Technician') {
    username = (process.env.EVAL_TECHNICIAN_USERNAME || '').trim();
    password = (process.env.EVAL_TECHNICIAN_PASSWORD || '').trim();
  }

  if (!username || !password) {
    throw new Error(
      `Missing test credentials for role '${role}'. Set EVAL_${role.toUpperCase()}_USERNAME and EVAL_${role.toUpperCase()}_PASSWORD environment variables before running tests.`
    );
  }

  return { username, password, role };
}

/**
 * Logs into the VECTRA application via the UI login form.
 */
export async function loginAs(page: Page, role: 'Admin' | 'Auditor' | 'Technician') {
  const creds = getCredentials(role);

  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  // Fill in credentials using explicit accessible inputs
  await page.locator('#username').fill(creds.username);
  await page.locator('#password').fill(creds.password);

  // Click Sign In button
  await page.getByRole('button', { name: /sign in/i }).click();

  // Wait for successful navigation to /dashboard
  await page.waitForURL('**/dashboard', { timeout: 15000 });
  await page.waitForLoadState('domcontentloaded');

  // Assert user header shows correct username and role badge
  await expect(page.locator('body')).toContainText(creds.username);
  await expect(page.locator('body')).toContainText(creds.role);
}

/**
 * Logs out of the current session using the sidebar navigation.
 */
export async function logout(page: Page) {
  const signOutButton = page.getByRole('button', { name: /sign out/i }).first();
  if (await signOutButton.isVisible()) {
    await signOutButton.click();
  } else {
    // If mobile viewport, open menu drawer first
    const menuButton = page.locator('button[aria-label="Toggle navigation menu"]');
    if (await menuButton.isVisible()) {
      await menuButton.click();
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: /sign out/i }).first().click();
    }
  }

  await page.waitForURL('**/login', { timeout: 10000 });
}
