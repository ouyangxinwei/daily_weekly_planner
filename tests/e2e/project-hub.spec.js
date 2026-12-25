import { test, expect } from '@playwright/test';

async function openHub(page, { recovery = false } = {}) {
  await page.goto('/project-hub.html');
  await expect(page.locator('h1')).toHaveText('Project Hub');
  if (recovery) {
    await expect(page.locator('#ph-recovery')).toBeVisible();
    await expect(page.locator('#ph-new')).toBeDisabled();
  } else {
    await expect(page.locator('#ph-project-list')).toBeVisible();
  }
}

async function createProject(page, { type = 'app', name, repoMode = 'none', repoUrl = '', projectPath = '' }) {
  await page.locator('#ph-new').click();
  await page.locator('#ph-type').selectOption(type);
  await page.locator('#ph-name').fill(name);
  await page.locator('#ph-repo-mode').selectOption(repoMode);
  if (repoMode !== 'none') await page.locator('#ph-repo-url').fill(repoUrl);
  if (repoMode === 'monorepo') await page.locator('#ph-path').fill(projectPath);
  await page.locator('#ph-form button[type="submit"]').click();
  await expect(page.locator('.ph-project-card').filter({ hasText: name })).toHaveCount(1);
}

test('personal navigation exposes the standalone Project Hub route', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#open-project-hub')).toHaveAttribute('href', './project-hub.html');
  await expect(page.locator('#open-project-hub')).toContainText('项目中心');
});

test('creates independent APP/GAME records, manages status and exports JSON', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await openHub(page);

  await createProject(page, { type: 'app', name: 'First APP' });
  await expect(page.locator('.ph-project-id').filter({ hasText: 'ooooApp01' })).toHaveCount(1);

  await createProject(page, {
    type: 'game', name: 'First Game', repoMode: 'monorepo',
    repoUrl: 'https://github.com/octocat/workspace', projectPath: 'games/first-game'
  });
  await expect(page.locator('.ph-project-id').filter({ hasText: 'ooooGame01' })).toHaveCount(1);

  await createProject(page, {
    type: 'app', name: 'Second APP', repoMode: 'standalone',
    repoUrl: 'https://github.com/octocat/second-app'
  });
  await expect(page.locator('.ph-project-id').filter({ hasText: 'ooooApp02' })).toHaveCount(1);

  page.on('dialog', dialog => dialog.accept());
  const firstCard = page.locator('.ph-project-card').filter({ hasText: 'ooooApp01' });
  await firstCard.getByRole('button', { name: '归档' }).click();
  await expect(firstCard.locator('.ph-status-tag')).toHaveText('已归档');
  await firstCard.getByRole('button', { name: '恢复' }).click();
  await expect(firstCard.locator('.ph-status-tag')).toHaveText('规划中');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#ph-export').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('project-hub-registry.json');
  const registry = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), 'planner:project-hub:registry:v1');
  expect(registry.projects.map(item => item.id)).toEqual(['ooooApp01', 'ooooGame01', 'ooooApp02']);
  expect(registry.numbering).toEqual({ nextApp: 3, nextGame: 2 });
  expect(errors).toEqual([]);
  await testInfo.attach('project-hub-registry.json', { body: Buffer.from(JSON.stringify(registry, null, 2)), contentType: 'application/json' });
});

test('rejects invalid import without changing existing data and imports valid registry with backup', async ({ page }) => {
  await openHub(page);
  await createProject(page, { type: 'app', name: 'Keep Existing' });
  const before = await page.evaluate(() => localStorage.getItem('planner:project-hub:registry:v1'));

  await page.locator('#ph-import-file').setInputFiles({
    name: 'invalid.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: '9.0.0' }))
  });
  await expect(page.locator('#ph-message')).toContainText('JSON 无效');
  expect(await page.evaluate(() => localStorage.getItem('planner:project-hub:registry:v1'))).toBe(before);

  page.on('dialog', dialog => dialog.accept());
  const valid = {
    schemaVersion: '1.0.0', registryId: 'personal-project-hub', revision: 0,
    updatedAt: new Date().toISOString(), numbering: { nextApp: 1, nextGame: 2 },
    projects: [{
      id: 'ooooGame01', type: 'game', name: 'Imported Game', description: '',
      status: 'planned', repository: null, techStack: [], tags: [], priority: 'normal',
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), notes: ''
    }]
  };
  const backupPromise = page.waitForEvent('download');
  await page.locator('#ph-import-file').setInputFiles({
    name: 'valid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(valid))
  });
  const backup = await backupPromise;
  expect(backup.suggestedFilename()).toBe('project-hub-before-import.json');
  await expect(page.locator('#ph-message')).toContainText('JSON 导入成功');
  await expect(page.locator('.ph-project-card')).toContainText('Imported Game');
  await expect(page.locator('.ph-project-card')).not.toContainText('Keep Existing');
});

test('can recover invalid stored JSON while downloading the original raw value first', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('planner:project-hub:registry:v1', '{invalid json'));
  await openHub(page, { recovery: true });
  await expect(page.locator('#ph-new')).toBeDisabled();

  page.on('dialog', dialog => dialog.accept());
  const valid = {
    schemaVersion: '1.0.0', registryId: 'personal-project-hub', revision: 0,
    updatedAt: new Date().toISOString(), numbering: { nextApp: 1, nextGame: 1 }, projects: []
  };
  const backupPromise = page.waitForEvent('download');
  await page.locator('#ph-import-file').setInputFiles({
    name: 'recovery.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(valid))
  });
  const backup = await backupPromise;
  expect(backup.suggestedFilename()).toBe('project-hub-before-recovery.txt');
  await expect(page.locator('#ph-recovery')).toBeHidden();
  await expect(page.locator('#ph-project-list')).toBeVisible();
  await expect(page.locator('.ph-empty')).toBeVisible();
  await expect(page.locator('#ph-new')).toBeEnabled();
  await expect(page.locator('#ph-message')).toContainText('JSON 导入成功');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('planner:project-hub:registry:v1')));
  expect(stored.projects).toEqual([]);
});
