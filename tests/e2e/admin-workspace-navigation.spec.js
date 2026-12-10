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
  await expect(page.locator('#admin-module-nav .admin-module-tab')).toHaveCount(5);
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
    { key: 'system', panel: '#admin-panel-system', controls: ['#open-runtime-logs', '#open-health-check', '#open-automation-tests'] },
    { key: 'version', panel: '#admin-panel-version', controls: ['#open-release'] }
  ];

  for (const module of modules) {
    await page.locator('#admin-module-nav [data-admin-module="' + module.key + '"]').click();
    await expect(page.locator(module.panel)).toBeVisible();
    await expect(page.locator('#admin-module-nav [data-admin-module="' + module.key + '"]')).toHaveAttribute('aria-pressed', 'true');
    for (const selector of module.controls) await expect(page.locator(selector)).toBeVisible();
  }

  await expect(page.locator('#admin-module-test-screens')).toHaveCount(0);
  await expect(page.locator('#backup-file')).toHaveCount(1);

  await page.locator('#admin-module-nav [data-admin-module="account"]').click();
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

  await page.locator('#admin-module-nav [data-admin-module="data"]').click();
  await page.locator('#manage-categories').click();
  await expectInlineSubworkspace(page, '#category-dialog');
  await page.locator('#admin-module-nav [data-admin-module="account"]').click();
  await expect(page.locator('#admin-subworkspace-view')).toBeHidden();
  await expect(page.locator('#admin-panel-account')).toBeVisible();

  await page.locator('#admin-module-nav [data-admin-module="data"]').click();
  await page.locator('#open-trash').click();
  await expectInlineSubworkspace(page, '#trash-dialog');
  await returnToAdminModule(page, '#admin-panel-data');

  await page.locator('#open-archive').click();
  await expectInlineSubworkspace(page, '#archive-dialog');
  await returnToAdminModule(page, '#admin-panel-data');

  await page.locator('#open-repository-management').click();
  await expectInlineSubworkspace(page, '#repository-management-dialog');
  await returnToAdminModule(page, '#admin-panel-data');

  await page.locator('#admin-module-nav [data-admin-module="account"]').click();
  await page.locator('#cloud-account').click();
  await expectInlineSubworkspace(page, '#sync-dialog');
  await returnToAdminModule(page, '#admin-panel-account');

  await page.locator('#admin-module-nav [data-admin-module="agent"]').click();
  await page.locator('#open-agent-workspace').click();
  await expectInlineSubworkspace(page, '#agent-workspace-dialog');
  await returnToAdminModule(page, '#admin-panel-agent');

  await page.locator('#admin-module-nav [data-admin-module="system"]').click();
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

  await page.locator('#admin-module-nav [data-admin-module="version"]').click();
  await page.locator('#open-release').click();
  await expectInlineSubworkspace(page, '#release-dialog');
  await returnToAdminModule(page, '#admin-panel-version');
});

test('test screens are publicly accessible from the outer entry without authentication', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#entry-screen')).toBeVisible();
  const shortcut = page.locator('.test-screen-shortcut');
  await expect(shortcut).toHaveAttribute('href', './test-screens.html');
  await shortcut.click();
  await expect(page).toHaveURL(/\/test-screens\.html$/);
  await expect(page.locator('#test-screen-list')).toBeVisible();
  await expect(page.locator('#test-screens-back')).toContainText('返回入口选择画面');
  await page.locator('#test-screens-back').click();
  await expect(page.locator('#entry-screen')).toBeVisible();
  await expect(page.locator('#access-form')).toBeHidden();
  await expect(page.locator('#app-shell')).toBeHidden();
});


for (const role of ['personal', 'admin']) {
  test(`${role} workspace returns to the outer entry after logout`, async ({ page }) => {
    await login(page, role);

    const returnButton = page.locator(role === 'admin' ? '#admin-return-entry' : '#workspace-logout');
    await expect(returnButton).toBeVisible();
    await returnButton.click();

    await expect(page.locator('#entry-screen')).toBeVisible();
    await expect(page.locator('#app-shell')).toBeHidden();
    await expect(page.locator('#access-form')).toBeHidden();
    await expect(page.locator('#gate-password')).toHaveCount(0);
    await expect(page.locator('#sync-password')).toHaveCount(0);
  });
}

test('admin-only navigation and logout controls do not appear in the personal workspace', async ({ page }) => {
  await login(page, 'personal');
  await expect(page.locator('[data-admin-workspace]')).toBeHidden();
  await expect(page.locator('#admin-return-entry')).toBeHidden();
  await expect(page.locator('#theme-toggle')).toBeVisible();
  await expect(page.locator('#workspace-switch')).toBeVisible();
  await expect(page.locator('#module-plan')).toBeVisible();
});
