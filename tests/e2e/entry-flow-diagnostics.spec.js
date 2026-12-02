import { test, expect } from '@playwright/test';
import { installCloudIsolation } from './helpers.js';

async function captureEntryDiagnostics(page) {
  await page.addInitScript(() => {
    window.__plannerEntryDiagnostics = [];
    const originalInfo = console.info.bind(console);
    console.info = (...args) => {
      if (args[0] === '[Planner Entry Diagnostic]') {
        window.__plannerEntryDiagnostics.push(args[1]);
      }
      originalInfo(...args);
    };
  });
}

async function loginAndAssert(page, role) {
  await installCloudIsolation(page);
  await captureEntryDiagnostics(page);
  await page.goto(role === 'admin' ? '/?entry=admin' : '/');

  if (role === 'personal') await page.locator('#choose-personal').click();

  await expect(page.locator('#access-form')).toBeVisible();
  await page.locator('#gate-key').fill('playwright-test-public-key');
  await page.locator('#gate-password').fill('not-a-real-password');
  await page.locator('#access-form button[type="submit"]').click();

  await expect(page.locator('#app-shell')).toBeVisible();
  await expect(page.locator('#access-gate')).toBeHidden();
  await expect(page.locator('#entry-screen')).toBeHidden();
  await expect(page.locator('#access-form')).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-role', role);

  const events = await page.evaluate(() => window.__plannerEntryDiagnostics || []);
  const stages = events.map(event => event.stage);
  expect(stages).toContain('login-submit');
  expect(stages).toContain('login-rpc-success');
  expect(stages).toContain('dispatch-cloud-authenticated');
  expect(stages).toContain('cloud-authenticated-received');
  expect(stages).toContain('workspace-entry-start');
  expect(stages).toContain('workspace-entry-complete');
  expect(stages).not.toContain('logout-click');
  expect(stages).not.toContain('auth-change-received');
}

test('personal login enters the personal workspace without an unexpected logout', async ({ page }) => {
  await loginAndAssert(page, 'personal');
});

test('admin login enters the admin workspace without an unexpected logout', async ({ page }) => {
  await loginAndAssert(page, 'admin');
});
