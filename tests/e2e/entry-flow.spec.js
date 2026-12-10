import { test, expect } from '@playwright/test';
import { installCloudIsolation } from './helpers.js';

test('login credentials are created on demand and removed when returning to the chooser', async ({ page }) => {
  await installCloudIsolation(page);
  await page.goto('/');

  await expect(page.locator('#gate-password')).toHaveCount(0);
  await expect(page.locator('#sync-password')).toHaveCount(0);

  await page.locator('#choose-personal').click();
  await expect(page.locator('#gate-password')).toHaveCount(1);
  await page.locator('#personal-back').click();

  await expect(page.locator('#entry-screen')).toBeVisible();
  await expect(page.locator('#access-form')).toBeHidden();
  await expect(page.locator('#gate-password')).toHaveCount(0);
});

test('startup chooser routes admin and personal sign-in', async ({ page }) => {
  await installCloudIsolation(page);
  await page.goto('/');

  await expect(page.locator('#entry-screen')).toBeVisible();
  await expect(page.locator('#access-form')).toBeHidden();
  await expect(page.locator('#gate-password')).toHaveCount(0);
  await expect(page.locator('#sync-password')).toHaveCount(0);
  await expect(page.locator('.entry-options .entry-choice')).toHaveCount(2);
  const testShortcut = page.locator('.test-screen-shortcut');
  await expect(testShortcut).toHaveText('测试画面');
  await expect(testShortcut).toHaveAttribute('href', './test-screens.html');

  await page.locator('#choose-admin').click();
  await expect(page.locator('#access-form')).toBeVisible();
  await expect(page.locator('#login-entry-title')).toHaveText('管理员入口');
  await expect(page.locator('#gate-password')).toHaveCount(1);

  await page.locator('#personal-back').click();
  await expect(page.locator('#entry-screen')).toBeVisible();
  await page.locator('#choose-personal').click();
  await expect(page.locator('#access-form')).toBeVisible();
  await expect(page.locator('#gate-password')).toHaveCount(1);

  await page.locator('#gate-key').fill('playwright-test-public-key');
  await page.locator('#gate-password').fill('not-a-real-password');
  await page.locator('#access-form button[type="submit"]').click();
  await expect(page.locator('#app-shell')).toBeVisible();
});


test('runtime version is visible on the entry chooser and login page', async ({ page }) => {
  await installCloudIsolation(page);
  await page.goto('/');

  const version = page.locator('#runtime-version');
  await expect(version).toBeVisible();
  await expect(version).toHaveText('V10.73.35');

  await page.locator('#choose-personal').click();
  await expect(page.locator('#access-form')).toBeVisible();
  await expect(version).toBeVisible();
  await expect(version).toHaveText('V10.73.35');
});

test('runtime version is visible in the personal workspace', async ({ page }) => {
  await installCloudIsolation(page);
  await page.goto('/');
  await page.locator('#choose-personal').click();
  await page.locator('#gate-key').fill('playwright-test-public-key');
  await page.locator('#gate-password').fill('not-a-real-password');
  await page.locator('#access-form button[type="submit"]').click();

  await expect(page.locator('#app-shell')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-role', 'personal');
  await expect(page.locator('#runtime-version')).toBeVisible();
  await expect(page.locator('#runtime-version')).toHaveText('V10.73.35');
});

test('runtime version is visible in the admin workspace', async ({ page }) => {
  await installCloudIsolation(page);
  await page.goto('/?entry=admin');
  await expect(page.locator('#access-form')).toBeVisible();
  await page.locator('#gate-key').fill('playwright-test-public-key');
  await page.locator('#gate-password').fill('not-a-real-password');
  await page.locator('#access-form button[type="submit"]').click();

  await expect(page.locator('#app-shell')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-role', 'admin');
  await expect(page.locator('#runtime-version')).toBeVisible();
  await expect(page.locator('#runtime-version')).toHaveText('V10.73.35');
});


test('runtime version is read dynamically from the deployed VERSION file', async ({ page }) => {
  await installCloudIsolation(page);
  await page.route(/\/VERSION\?runtime=/, route => route.fulfill({
    status: 200,
    contentType: 'text/plain',
    body: '10.73.22'
  }));
  await page.goto('/');

  await expect(page.locator('#runtime-version')).toHaveText('V10.73.22');
  await expect(page.locator('#release-current-version')).toHaveText('V10.73.22');
});
