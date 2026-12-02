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

async function expectInlineSubworkspace(page, selector) {
  const feature = page.locator(selector);
  await expect(feature).toBeVisible();
  await expect(feature).toHaveAttribute('open', '');
  expect(await feature.evaluate(element => element.matches(':modal'))).toBe(false);
  await expect(page.locator('#admin-subworkspace-view')).toBeVisible();
  await expect(page.locator('#admin-subworkspace-back')).toBeVisible();
}

async function returnToAdminModule(page, panel) {
  await page.locator('#admin-subworkspace-back').click();
  await expect(page.locator('#admin-subworkspace-view')).toBeHidden();
  await expect(page.locator(panel)).toBeVisible();
}

test('admin workspace switches modules and preserves existing action entrypoints', async ({ page }) => {
  await login(page, 'admin');

  const root = page.locator('[data-admin-workspace]');
  await expect(root).toBeVisible();
  await expect(page.locator('#admin-module-nav [data-admin-module]')).toHaveCount(6);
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
    { key: 'system', panel: '#admin-panel-system', controls: ['#open-runtime-logs', '#open-health-check', '#open-automation-tests'] },
    { key: 'version', panel: '#admin-panel-version', controls: ['#open-release'] },
    { key: 'test-screens', panel: '#admin-panel-test-screens', controls: ['#open-test-screens'] }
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
  await expectInlineSubworkspace(page, '#category-dialog');
  await page.locator('[data-admin-module="account"]').click();
  await expect(page.locator('#admin-subworkspace-view')).toBeHidden();
  await expect(page.locator('#admin-panel-account')).toBeVisible();

  await page.locator('[data-admin-module="data"]').click();
  await page.locator('#open-trash').click();
  await expectInlineSubworkspace(page, '#trash-dialog');
  await returnToAdminModule(page, '#admin-panel-data');

  await page.locator('#open-archive').click();
  await expectInlineSubworkspace(page, '#archive-dialog');
  await returnToAdminModule(page, '#admin-panel-data');

  await page.locator('#open-repository-management').click();
  await expectInlineSubworkspace(page, '#repository-management-dialog');
  await returnToAdminModule(page, '#admin-panel-data');

  await page.locator('[data-admin-module="account"]').click();
  await page.locator('#cloud-account').click();
  await expectInlineSubworkspace(page, '#sync-dialog');
  await returnToAdminModule(page, '#admin-panel-account');

  await page.locator('[data-admin-module="agent"]').click();
  await page.locator('#open-agent-workspace').click();
  await expectInlineSubworkspace(page, '#agent-workspace-dialog');
  await returnToAdminModule(page, '#admin-panel-agent');

  await page.locator('[data-admin-module="system"]').click();
  await page.locator('#open-runtime-logs').click();
  await expectInlineSubworkspace(page, '#runtime-log-dialog');
  await expect(page.locator('#runtime-log-dialog #runtime-log-detail-dialog')).toBeHidden();
  await returnToAdminModule(page, '#admin-panel-system');

  await page.locator('#open-health-check').click();
  await expectInlineSubworkspace(page, '#health-check-dialog');
  await returnToAdminModule(page, '#admin-panel-system');

  await page.locator('#open-automation-tests').click();
  await expectInlineSubworkspace(page, '#automation-dialog');
  await returnToAdminModule(page, '#admin-panel-system');

  await page.locator('[data-admin-module="version"]').click();
  await page.locator('#open-release').click();
  await expectInlineSubworkspace(page, '#release-dialog');
  await returnToAdminModule(page, '#admin-panel-version');
});

test('test screens are an independent sixth admin module and return to the same logged-in workspace', async ({ page }) => {
  await login(page, 'admin');
  await page.locator('[data-admin-module="test-screens"]').click();
  await expect(page.locator('#admin-panel-test-screens')).toBeVisible();
  await expect(page.locator('#admin-panel-system')).toBeHidden();
  const adminUrl = page.url();
  await page.locator('#open-test-screens').click();
  await expect(page).toHaveURL(/\/test-screens\.html$/);
  await expect(page.locator('#test-screen-list')).toBeVisible();
  await expect(page.locator('#test-screens-back')).toHaveAttribute('data-return-parent', '');
  await page.locator('[data-test-screen="testNisa"]').click();
  await expect(page.locator('h1')).toHaveText('技术预研实验室');
  await page.locator('a[href="./api/currency.html"]').click();
  await expect(page.locator('h1')).toContainText('汇率');
  await page.locator('a[data-return-parent]').click();
  await expect(page.locator('h1')).toHaveText('技术预研实验室');
  await page.locator('footer a[data-return-parent]').click();
  await expect(page.locator('#test-screen-list')).toBeVisible();
  await page.locator('#test-screens-back').click();
  await expect(page).toHaveURL(adminUrl);
  await expect(page.locator('#app-shell')).toBeVisible();
  await expect(page.locator('#access-form')).toBeHidden();
  await expect(page.locator('#admin-panel-test-screens')).toBeVisible();
  await expect(page.locator('[data-admin-module="test-screens"]')).toHaveAttribute('aria-pressed', 'true');
});
test('admin-only navigation and logout controls do not appear in the personal workspace', async ({ page }) => {
  await login(page, 'personal');
  await expect(page.locator('[data-admin-workspace]')).toBeHidden();
  await expect(page.locator('#admin-return-entry')).toBeHidden();
  await expect(page.locator('#theme-toggle')).toBeVisible();
  await expect(page.locator('#workspace-switch')).toBeVisible();
  await expect(page.locator('#module-plan')).toBeVisible();
});
