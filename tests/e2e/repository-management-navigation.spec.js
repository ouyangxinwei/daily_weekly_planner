import { test, expect } from '@playwright/test';
import { openAdminTestApp } from './helpers.js';

test('repository management remains available from the admin data workspace', async ({ page }) => {
  await openAdminTestApp(page);

  await page.route('**/functions/v1/company-api/**', async route => {
    const method = route.request().method();
    const headers = {
      'Access-Control-Allow-Origin': 'http://127.0.0.1:4173',
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization, apikey, content-type'
    };
    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    const path = new URL(route.request().url()).pathname.replace('/functions/v1/company-api', '');
    if (method === 'POST' && path === '/auth/verify') {
      await route.fulfill({ status: 200, contentType: 'application/json', headers, body: JSON.stringify({ data: { authenticated: true, username: 'oooo' } }) });
      return;
    }
    if (method === 'GET' && path === '/repositories') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers,
        body: JSON.stringify({ data: { repositories: [] } })
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers,
      body: JSON.stringify({ data: { repositories: [] } })
    });
  });

  await expect(page.locator('#admin-panel-data')).toBeVisible();
  await page.locator('#admin-module-nav [data-admin-module="data"]').click();

  const repositoryButton = page.locator('#open-repository-management');
  await expect(repositoryButton).toBeVisible();
  await repositoryButton.click();

  await expect(page.locator('#repository-management-dialog')).toBeVisible();
  await expect(page.locator('#repository-status-message')).not.toContainText('请先在计划工作区登录');
});
