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


test('AI workspace exports a JSON backup and imports records by ID without deleting local-only records', async ({ authenticatedPage: page }) => {
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#aiwm-app [data-ai="export-json"]').click()
  ]);
  expect(download.suggestedFilename()).toMatch(/^ai-work-management-.*\.json$/);
  const stamp = new Date().toISOString();
  const backup = {format:'planner-ai-work-management-backup',formatVersion:1,exportedAt:stamp,data:{
    schemaVersion:1,updatedAt:stamp,categories:['E2E'],
    tools:[{id:'e2e-import-tool',shortName:'Imported AI',fullName:'',url:'https://example.org/',primaryFunction:'Imported by E2E',category:'E2E',voiceSupport:'pending',note:'',visible:true,clickCount:2,lastClickedAt:null,createdAt:stamp,updatedAt:stamp}],
    accounts:[{id:'e2e-import-account',toolId:'e2e-import-tool',username:'imported-account',accountType:'free',models:'',status:'available',limitUntil:'',limitNote:'',priority:'medium',note:'',createdAt:stamp,updatedAt:stamp}]
  }};
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#aiwm-import-file').setInputFiles({name:'ai-work-management-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await expect(page.locator('#aiwm-app tbody tr').filter({hasText:'Imported AI'})).toBeVisible();
  await expect(page.locator('#aiwm-app tbody tr').filter({hasText:'ChatGPT'})).toBeVisible();
  await page.locator('#aiwm-app tbody tr').filter({hasText:'Imported AI'}).locator('[data-ai="accounts"]').click();
  await expect(page.locator('#aiwm-dialog')).toContainText('imported-account');
});


test('AI workspace compares local and cloud modification times before manual upload and preserves the data timestamp', async ({ authenticatedPage: page }) => {
  const serverUpdatedAt = '2026-11-29T00:00:00.000Z';
  const remoteUpdatedAt = '2026-11-28T00:00:00.000Z';
  let gets = 0;
  let uploaded = null;
  await page.route('**/functions/v1/ai-work-management-api/snapshot', async route => {
    if (route.request().method() === 'GET') {
      gets += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({data:{payload:{schemaVersion:1,updatedAt:remoteUpdatedAt,categories:[],tools:[],accounts:[]},updated_at:remoteUpdatedAt}})
      });
      return;
    }
    uploaded = route.request().postDataJSON();
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{saved:true,updated_at:stamp}})});
  });
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  await expect(page.locator('#aiwm-app [data-ai="cloud-upload"]')).toBeEnabled();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#aiwm-app [data-ai="cloud-upload"]').click();
  await expect.poll(() => uploaded).not.toBeNull();
  expect(gets).toBe(2);
  expect(uploaded.expected_updated_at).toBe(remoteUpdatedAt);
  expect(uploaded.payload.updatedAt).toBeTruthy();
  expect(uploaded.payload.updatedAt).not.toBe(serverUpdatedAt);
});

test('AI workspace warns before downloading an older cloud snapshot and leaves local data unchanged when cancelled', async ({ authenticatedPage: page }) => {
  const remoteUpdatedAt = '2026-11-27T00:00:00.000Z';
  let gets = 0;
  await page.route('**/functions/v1/ai-work-management-api/snapshot', async route => {
    gets += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({data:{payload:{schemaVersion:1,updatedAt:remoteUpdatedAt,categories:[],tools:[],accounts:[]},updated_at:remoteUpdatedAt}})
    });
  });
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  const before = await page.evaluate(() => localStorage.getItem('planner:ai-work-management:v1'));
  page.once('dialog', async dialog => {
    expect(dialog.message()).toContain('本地数据较新');
    await dialog.dismiss();
  });
  await page.locator('#aiwm-app [data-ai="cloud-download"]').click();
  await expect.poll(() => gets).toBe(1);
  const after = await page.evaluate(() => localStorage.getItem('planner:ai-work-management:v1'));
  expect(after).toBe(before);
});


test('AI workspace downloads a cloud snapshot while preserving its original last-modified timestamp', async ({ authenticatedPage: page }) => {
  const remoteUpdatedAt = '2026-11-28T12:34:56.000Z';
  let gets = 0;
  await page.route('**/functions/v1/ai-work-management-api/snapshot', async route => {
    gets += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({data:{payload:{schemaVersion:1,updatedAt:remoteUpdatedAt,categories:['Cloud'],tools:[],accounts:[]},updated_at:'2026-11-29T00:00:00.000Z'}})
    });
  });
  await page.locator('#workspace-ai').click();
  await expect(page.locator('#ai-management-workspace-root')).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#aiwm-app [data-ai="cloud-download"]').click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('planner:ai-work-management:v1') || 'null')?.updatedAt)).toBe(remoteUpdatedAt);
  expect(gets).toBe(2);
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('planner:ai-work-management:v1')));
  expect(restored.categories).toContain('Cloud');
  expect(restored.tools).toHaveLength(0);
});
