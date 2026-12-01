import { test, expect } from '@playwright/test';
import { installCloudIsolation } from './helpers.js';

async function login(page, role = 'admin') {
  await installCloudIsolation(page);
  await page.goto(role === 'admin' ? '/?entry=admin' : '/');
  if (role === 'personal') await page.locator('#choose-personal').click();
  await expect(page.locator('#access-form')).toBeVisible();
  await page.locator('#gate-key').fill('playwright-test-public-key');
  await expect(page.locator('#sync-key')).toHaveValue('');
  await page.locator('#gate-password').fill('not-a-real-password');
  await page.locator('#access-form button[type="submit"]').click();
  await expect(page.locator('#app-shell')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-role', role);
}

test('admin workspace switches modules and preserves existing action entrypoints', async ({ page }) => {
  await login(page, 'admin');

  const root = page.locator('[data-admin-workspace]');
  await expect(root).toBeVisible();
  await expect(page.locator('#admin-module-nav [data-admin-module]')).toHaveCount(5);
  await expect(page.locator('#admin-panel-data')).toBeVisible();
  await expect(page.locator('#admin-return-entry')).toBeVisible();
  await expect(page.locator('#theme-toggle')).toBeVisible();
  const initialTheme = await page.locator('html').getAttribute('data-theme');
  await page.locator('#theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', initialTheme === 'dark' ? 'light' : 'dark');

  const modules = [
    { key: 'data', panel: '#admin-panel-data', controls: ['#open-repository-management', '#manage-categories', '#open-trash', '#open-archive'] },
    { key: 'account', panel: '#admin-panel-account', controls: ['#cloud-account', '#export-backup', '#export-full-backup', '#import-backup'] },
    { key: 'agent', panel: '#admin-panel-agent', controls: ['#open-agent-workspace'] },
    { key: 'system', panel: '#admin-panel-system', controls: ['#open-runtime-logs', '#open-health-check', '#open-automation-tests', '#open-test-screens'] },
    { key: 'version', panel: '#admin-panel-version', controls: ['#open-release'] }
  ];

  for (const module of modules) {
    await page.locator('[data-admin-module="' + module.key + '"]').click();
    await expect(page.locator(module.panel)).toBeVisible();
    await expect(page.locator('[data-admin-module="' + module.key + '"]')).toHaveAttribute('aria-pressed', 'true');
    for (const selector of module.controls) await expect(page.locator(selector)).toBeVisible();
  }

  await expect(page.locator('#open-test-screens')).toHaveAttribute('href', './test-screens.html');
  await expect(page.locator('#backup-file')).toHaveCount(1);

  await page.locator('[data-admin-module="account"]').click();
  const [moduleBackup] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export-backup').click()
  ]);
  expect(moduleBackup.suggestedFilename().endsWith('.json')).toBe(true);
  const [fullBackup] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export-full-backup').click()
  ]);
  expect(fullBackup.suggestedFilename().endsWith('.json')).toBe(true);
  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.locator('#import-backup').click();
  await fileChooserPromise;

  await page.locator('[data-admin-module="data"]').click();
  await page.locator('#manage-categories').click();
  await expect(page.locator('#category-dialog')).toBeVisible();
  await page.locator('#category-close').click();

  await page.locator('#open-trash').click();
  await expect(page.locator('#trash-dialog')).toBeVisible();
  await page.locator('#trash-done').click();

  await page.locator('#open-archive').click();
  await expect(page.locator('#archive-dialog')).toBeVisible();
  await page.locator('#archive-done').click();

  await page.locator('#open-repository-management').click();
  await expect(page.locator('#repository-management-dialog')).toBeVisible();
  await page.locator('#repository-close').click();

  await page.locator('[data-admin-module="account"]').click();
  await page.locator('#cloud-account').click();
  await expect(page.locator('#sync-dialog')).toBeVisible();
  await page.locator('#sync-done').click();

  await page.locator('[data-admin-module="agent"]').click();
  await page.locator('#open-agent-workspace').click();
  await expect(page.locator('#agent-workspace-dialog')).toBeVisible();
  await page.locator('#agent-close').click();

  await page.locator('[data-admin-module="system"]').click();
  await page.locator('#open-runtime-logs').click();
  await expect(page.locator('#runtime-log-dialog')).toBeVisible();
  await page.locator('#runtime-log-close').click();

  await page.locator('#open-health-check').click();
  await expect(page.locator('#health-check-dialog')).toBeVisible();
  await page.locator('#health-check-close').click();

  await page.locator('#open-automation-tests').click();
  await expect(page.locator('#automation-dialog')).toBeVisible();
  await page.locator('#automation-done').click();

  await page.locator('[data-admin-module="version"]').click();
  await page.locator('#open-release').click();
  await expect(page.locator('#release-dialog')).toBeVisible();
  await page.locator('#release-done').click();
});

test('admin-only navigation and logout controls do not appear in the personal workspace', async ({ page }) => {
  await login(page, 'personal');
  await expect(page.locator('[data-admin-workspace]')).toBeHidden();
  await expect(page.locator('#admin-return-entry')).toBeHidden();
  await expect(page.locator('#theme-toggle')).toBeVisible();
  await expect(page.locator('#workspace-switch')).toBeVisible();
  await expect(page.locator('#module-plan')).toBeVisible();
});
