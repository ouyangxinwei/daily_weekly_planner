import { test, expect } from './fixtures.js';

test('AI workspace creates and edits tools and maintains a single 1-5 star rating per tool', async ({ authenticatedPage: page }) => {
  const toolName = `e2e-ai-tool-${Date.now()}`;
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  await expect(page.locator('#aiwm-app [data-ai="accounts"]')).toHaveCount(0);
  await expect(page.locator('#aiwm-account-form')).toHaveCount(0);
  await page.locator('#aiwm-app [data-ai="add-tool"]').click();
  await page.locator('#aiwm-tool-form [name="shortName"]').fill(toolName);
  await page.locator('#aiwm-tool-form [name="url"]').fill('https://example.com/');
  await page.locator('#aiwm-tool-form [name="primaryFunction"]').fill('E2E regression test');
  await page.locator('#aiwm-tool-form [name="rating"]').selectOption('4');
  await page.locator('#aiwm-tool-form button.primary').click();
  const row = page.locator('#aiwm-app tbody tr').filter({ hasText: toolName });
  await expect(row).toBeVisible();
  await expect(row.locator('[data-ai="set-rating"][data-rating="4"]')).toHaveAttribute('aria-pressed', 'true');

  await row.locator('[data-ai="set-rating"][data-rating="5"]').click();
  await expect(row.locator('[data-ai="set-rating"][data-rating="5"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(row.locator('[data-ai="set-rating"][data-rating="4"]')).toHaveAttribute('aria-pressed', 'false');

  await row.locator('[data-ai="edit-tool"]').click();
  await expect(page.locator('#aiwm-tool-form [name="rating"]')).toHaveValue('5');
  await page.locator('#aiwm-tool-form [name="rating"]').selectOption('');
  await page.locator('#aiwm-tool-form button.primary').click();
  await expect(row).toContainText('未评价');
  await page.locator('#aiwm-rating').selectOption('unrated');
  await expect(row).toBeVisible();
  await expect(page.locator('#aiwm-app tbody tr')).toHaveCount(11);
  await page.locator('#aiwm-sort').selectOption('rating');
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

test('AI workspace migrates legacy local accounts to an account-free rating schema without losing tool data', async ({ authenticatedPage: page }) => {
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  const stamp = new Date().toISOString();
  await page.evaluate(stamp => {
    const key = 'planner:ai-work-management:v1';
    const old = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({
      schemaVersion: 1, updatedAt: stamp, categories: old.categories,
      tools: old.tools.map(tool => ({ ...tool, rating: undefined })),
      accounts: [{ id: 'old-account', toolId: old.tools[0].id, username: 'legacy-secret-name', status: 'limited' }]
    }));
  }, stamp);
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
  const migrated = await page.evaluate(() => JSON.parse(localStorage.getItem('planner:ai-work-management:v1')));
  expect(migrated.schemaVersion).toBe(2);
  expect(migrated.accounts).toBeUndefined();
  expect(migrated.tools[0].rating).toBeNull();
  expect(migrated.tools[0].shortName).toBe('ChatGPT');
});

test('AI workspace exports account-free JSON and imports legacy JSON while ignoring its account records', async ({ authenticatedPage: page }) => {
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#aiwm-app [data-ai="export-json"]').click()
  ]);
  const fs = await import('node:fs/promises');
  const path = await download.path();
  const exported = JSON.parse(await fs.readFile(path, 'utf8'));
  expect(exported.data.schemaVersion).toBe(2);
  expect(exported.data.accounts).toBeUndefined();
  expect(exported.data.tools.every(tool => tool.rating === null || (tool.rating >= 1 && tool.rating <= 5))).toBe(true);

  const stamp = new Date().toISOString();
  const backup = {format:'planner-ai-work-management-backup',formatVersion:1,exportedAt:stamp,data:{
    schemaVersion:1,updatedAt:stamp,categories:['E2E'],
    tools:[{id:'e2e-import-tool',shortName:'Imported AI',fullName:'',url:'https://example.org/',primaryFunction:'Imported by E2E',category:'E2E',voiceSupport:'pending',note:'',visible:true,clickCount:2,lastClickedAt:null,createdAt:stamp,updatedAt:stamp}],
    accounts:[{id:'e2e-import-account',toolId:'e2e-import-tool',username:'legacy-account-name',accountType:'free',status:'available'}]
  }};
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#aiwm-import-file').setInputFiles({name:'ai-work-management-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await expect(page.locator('#aiwm-app tbody tr').filter({hasText:'Imported AI'})).toContainText('未评价');
  const imported = await page.evaluate(() => JSON.parse(localStorage.getItem('planner:ai-work-management:v1')));
  expect(imported.accounts).toBeUndefined();
  expect(imported.tools.find(tool => tool.id === 'e2e-import-tool').rating).toBeNull();
  expect(JSON.stringify(imported)).not.toContain('legacy-account-name');

  const beforeInvalidImport = await page.evaluate(() => localStorage.getItem('planner:ai-work-management:v1'));
  const invalid = {format:'planner-ai-work-management-backup',formatVersion:1,exportedAt:stamp,data:{
    schemaVersion:2,updatedAt:stamp,categories:[],
    tools:[{id:'invalid-rating',shortName:'Invalid Rating',url:'https://example.net/',rating:6}]
  }};
  await page.locator('#aiwm-import-file').setInputFiles({name:'invalid-rating.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))});
  await expect(page.locator('#aiwm-toast')).toBeVisible();
  const afterInvalidImport = await page.evaluate(() => localStorage.getItem('planner:ai-work-management:v1'));
  expect(afterInvalidImport).toBe(beforeInvalidImport);
});

test('AI workspace compares timestamps and uploads rating-only snapshots without changing the business timestamp', async ({ authenticatedPage: page }) => {
  const remoteUpdatedAt = '2026-11-28T00:00:00.000Z';
  const serverUpdatedAt = '2026-11-29T00:00:00.000Z';
  let gets = 0;
  let uploaded = null;
  await page.route('**/functions/v1/ai-work-management-api/snapshot', async route => {
    if (route.request().method() === 'GET') {
      gets += 1;
      await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{payload:{schemaVersion:2,updatedAt:remoteUpdatedAt,categories:[],tools:[]},updated_at:remoteUpdatedAt}})});
      return;
    }
    uploaded = route.request().postDataJSON();
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{saved:true,updated_at:serverUpdatedAt}})});
  });
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  await expect(page.locator('#aiwm-app [data-ai="cloud-upload"]')).toBeEnabled();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#aiwm-app [data-ai="cloud-upload"]').click();
  await expect.poll(() => uploaded).not.toBeNull();
  expect(gets).toBe(2);
  expect(uploaded.expected_updated_at).toBe(remoteUpdatedAt);
  expect(uploaded.payload.schemaVersion).toBe(2);
  expect(uploaded.payload.accounts).toBeUndefined();
  expect(uploaded.payload.updatedAt).not.toBe(serverUpdatedAt);
});

test('AI workspace downloads legacy cloud snapshots, discards old account data, and preserves the original timestamp', async ({ authenticatedPage: page }) => {
  const remoteUpdatedAt = '2026-11-28T12:34:56.000Z';
  let gets = 0;
  await page.route('**/functions/v1/ai-work-management-api/snapshot', async route => {
    gets += 1;
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{payload:{schemaVersion:1,updatedAt:remoteUpdatedAt,categories:['Cloud'],tools:[],accounts:[{id:'legacy',username:'old-cloud-account'}]},updated_at:'2026-11-29T00:00:00.000Z'}})});
  });
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#aiwm-app [data-ai="cloud-download"]').click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('planner:ai-work-management:v1') || 'null')?.updatedAt)).toBe(remoteUpdatedAt);
  expect(gets).toBe(2);
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('planner:ai-work-management:v1')));
  expect(restored.schemaVersion).toBe(2);
  expect(restored.accounts).toBeUndefined();
  expect(restored.categories).toContain('Cloud');
});

test('AI workspace sorts by clicking the overall rating column header in both directions', async ({ authenticatedPage: page }) => {
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  const chatgpt = page.locator('#aiwm-app tbody tr').filter({ hasText: 'ChatGPT' });
  const claude = page.locator('#aiwm-app tbody tr').filter({ hasText: 'Claude' });
  await chatgpt.locator('[data-ai="set-rating"][data-rating="2"]').click();
  const claudeAfterRender = page.locator('#aiwm-app tbody tr').filter({ hasText: 'Claude' });
  await claudeAfterRender.locator('[data-ai="set-rating"][data-rating="5"]').click();

  const header = page.locator('#aiwm-app [data-ai="sort-rating"]');
  await header.click();
  let rows = await page.locator('#aiwm-app tbody tr').allTextContents();
  expect(rows.findIndex(row => row.includes('Claude'))).toBeLessThan(rows.findIndex(row => row.includes('ChatGPT')));
  expect(await page.locator('#aiwm-app thead th').nth(3).getAttribute('aria-sort')).toBe('descending');
  expect(rows.findIndex(row => row.includes('Gemini'))).toBeGreaterThan(rows.findIndex(row => row.includes('ChatGPT')));

  await page.locator('#aiwm-app [data-ai="sort-rating"]').click();
  rows = await page.locator('#aiwm-app tbody tr').allTextContents();
  expect(rows.findIndex(row => row.includes('ChatGPT'))).toBeLessThan(rows.findIndex(row => row.includes('Claude')));
  expect(await page.locator('#aiwm-app thead th').nth(3).getAttribute('aria-sort')).toBe('ascending');
  expect(rows.findIndex(row => row.includes('Gemini'))).toBeGreaterThan(rows.findIndex(row => row.includes('Claude')));
});


test('AI workspace defaults to overall rating descending with unrated tools last', async ({ authenticatedPage: page }) => {
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  await expect(page.locator('#aiwm-sort')).toHaveValue('rating');

  const chatgpt = page.locator('#aiwm-app tbody tr').filter({ hasText: 'ChatGPT' });
  await chatgpt.locator('[data-ai="set-rating"][data-rating="2"]').click();
  const claude = page.locator('#aiwm-app tbody tr').filter({ hasText: 'Claude' });
  await claude.locator('[data-ai="set-rating"][data-rating="5"]').click();

  const rows = await page.locator('#aiwm-app tbody tr').allTextContents();
  const claudeIndex = rows.findIndex(row => row.includes('Claude'));
  const chatgptIndex = rows.findIndex(row => row.includes('ChatGPT'));
  const geminiIndex = rows.findIndex(row => row.includes('Gemini'));
  expect(claudeIndex).toBeLessThan(chatgptIndex);
  expect(geminiIndex).toBeGreaterThan(chatgptIndex);
});
