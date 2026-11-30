import { test, expect } from '@playwright/test';
import { openLocalTestApp } from './helpers.js';

test('learning meetings opens as an in-page workspace and produces visual evidence', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  page.setDefaultTimeout(10_000);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await test.step('Open the app and capture its initial state', async () => {
    await openLocalTestApp(page);
    await expect(page.locator('#app-shell')).toBeVisible();
    const screenshot = await page.screenshot({ fullPage: true });
    await testInfo.attach('01-app-loaded.png', { body: screenshot, contentType: 'image/png' });
  });

  await test.step('Open the Learning Meetings workspace', async () => {
    await page.locator('#open-learning-meetings').click();
    const workspace = page.locator('#learning-meetings-workspace');
    await expect(workspace).toBeVisible();
    await expect(workspace.locator('#learning-meetings-title')).toHaveText('学习会议');
    await expect(page.locator('#open-learning-meetings')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#learning-meetings-dialog')).toHaveCount(0);

    const screenshot = await page.screenshot({ fullPage: true });
    await testInfo.attach('02-learning-meetings-workspace.png', { body: screenshot, contentType: 'image/png' });
  });

  await test.step('Verify the page is in workspace mode without planner action controls', async () => {
    await expect(page.locator('body')).toHaveClass(/learning-meetings-mode/);
    await expect(page.locator('.module-action-row')).toBeHidden();
    await expect(page.locator('.planner-card')).toBeHidden();
    expect(pageErrors, 'Uncaught browser page errors').toEqual([]);
  });
});
