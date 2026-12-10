import { test, expect } from '@playwright/test';
import { openLocalTestApp } from './helpers.js';

// Modular framework batch 2: Stock is started through window.PlannerModules and reads the language via ctx.i18n.
const pattern = 'https://kopvznygsqsheibsjjvv.supabase.co/functions/v1/stock-market-api*';
const SYMBOLS = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA'];

function fixture() {
  const dates = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'];
  const stocks = SYMBOLS.map((symbol, i) => ({
    symbol,
    name: symbol,
    currency: 'USD',
    latestClose: 100 + i,
    dayChangePercent: i % 2 ? -1.25 : 0.75,
    weekChange: 2.5,
    weekChangePercent: 1.5,
    isProvisional: false,
    days: dates.map(date => ({ date, open: 100, high: 105, low: 98, close: 100 + i, volume: 1000000, changePercent: 0.5 }))
  }));
  return { ok: true, stocks, missingSymbols: [], periodStart: dates[0], periodEnd: dates[dates.length - 1] };
}

async function routeStock(page, counter) {
  await page.route(pattern, async route => {
    counter.n++;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture()) });
  });
}

test('stock module starts through the module registry and renders seven cards', async ({ page }) => {
  const counter = { n: 0 };
  await routeStock(page, counter);
  await openLocalTestApp(page);
  const stock = page.locator('#stock-dashboard');
  await expect(stock).toBeVisible();
  await expect(page.locator('.stock-card')).toHaveCount(7);
  await expect.poll(() => counter.n).toBe(1);
  const modules = await page.evaluate(() => window.PlannerModules.list().map(m => [m.id, m.status]));
  expect(modules).toEqual(expect.arrayContaining([['weather', 'started'], ['stock', 'started']]));
});

test('stock module follows language changes through ctx.i18n', async ({ page }) => {
  const counter = { n: 0 };
  await routeStock(page, counter);
  await openLocalTestApp(page);
  await expect(page.locator('.stock-card')).toHaveCount(7);
  await expect(page.locator('[data-stock-title]')).toHaveText('美股七巨头');
  await page.evaluate(() => window.PlannerI18n.setLanguage('en'));
  await expect(page.locator('[data-stock-title]')).toHaveText('Magnificent Seven');
  await page.evaluate(() => window.PlannerI18n.setLanguage('ja'));
  await expect(page.locator('[data-stock-title]')).toHaveText('マグニフィセント・セブン');
  await page.evaluate(() => window.PlannerI18n.setLanguage('zh'));
  await expect(page.locator('[data-stock-title]')).toHaveText('美股七巨头');
});

test('stock module falls back to cached data when the API fails', async ({ page }) => {
  const cached = fixture();
  await page.addInitScript(data => {
    localStorage.setItem('planner:stock-dashboard:v1', JSON.stringify({ ...data, fetchedAt: Date.now() - 16 * 60 * 1000 }));
  }, cached);
  await page.route(pattern, route => route.abort('failed'));
  await openLocalTestApp(page);
  await expect(page.locator('.stock-card')).toHaveCount(7);
  await expect(page.locator('[data-stock-status]')).toContainText('网络请求失败');
});
