import { test, expect } from './fixtures.js';

test('AI workspace creates and edits tools, creates accounts, and filters by account status', async ({ authenticatedPage: page }) => {
  const toolName = `e2e-ai-tool-${Date.now()}`;

  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  await page.locator('#aiwm-app [data-ai="add-tool"]').click();
  await page.locator('#aiwm-tool-form [name="shortName"]').fill(toolName);
  await page.locator('#aiwm-tool-form [name="url"]').fill('https://example.com/');
  await page.locator('#aiwm-tool-form [name="primaryFunction"]').fill('E2E regression test');
  await page.locator('#aiwm-tool-form button.primary').click();
  await expect(page.locator('#aiwm-app tbody tr').filter({ hasText: toolName })).toBeVisible();

  await page.locator('#aiwm-app tbody tr').filter({ hasText: toolName }).locator('[data-ai="edit-tool"]').click();
  await page.locator('#aiwm-tool-form [name="primaryFunction"]').fill('Edited by E2E');
  await page.locator('#aiwm-tool-form button.primary').click();
  await expect(page.locator('#aiwm-app tbody tr').filter({ hasText: 'Edited by E2E' })).toBeVisible();

  await page.locator('#aiwm-app tbody tr').filter({ hasText: toolName }).locator('[data-ai="accounts"]').click();
  await page.locator('#aiwm-dialog [data-ai="add-account"]').click();
  await page.locator('#aiwm-account-form [name="username"]').fill('e2e-limited-account');
  await page.locator('#aiwm-account-form [name="status"]').selectOption('limited');
  await page.locator('#aiwm-account-form button.primary').click();
  await expect(page.locator('#aiwm-dialog')).toContainText('e2e-limited-account');
  await page.locator('#aiwm-dialog [data-ai="close"]').click();

  await page.locator('#aiwm-status').selectOption('limited');
  await expect(page.locator('#aiwm-app tbody tr').filter({ hasText: toolName })).toBeVisible();
  await expect(page.locator('#aiwm-app tbody tr').filter({ hasText: 'ChatGPT' })).toHaveCount(0);
});

test('AI workspace does not render unsafe stored URLs as clickable links', async ({ authenticatedPage: page }) => {
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  await page.evaluate(() => {
    const key = 'planner:ai-work-management:v1';
    const state = JSON.parse(localStorage.getItem(key));
    state.tools[0].url = 'javascript:alert(1)';
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload();
  await expect(page.locator('#access-gate')).toBeVisible();
  const personalEntry = page.locator('#choose-personal');
  if (await personalEntry.isVisible().catch(() => false)) await personalEntry.click();
  await page.locator('#gate-key').fill('playwright-test-public-key');
  await page.locator('#gate-password').fill('not-a-real-password');
  await page.locator('#access-form button[type="submit"]').click();
  await expect(page.locator('#app-shell')).toBeVisible();
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  await expect(page.locator('#aiwm-app [data-ai-tool-link="chatgpt"]')).toHaveCount(0);
  await expect(page.locator('#aiwm-app a[href^="javascript:"]')).toHaveCount(0);
});
