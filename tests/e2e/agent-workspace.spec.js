import { test, expect } from '@playwright/test';
import { openAdminTestApp } from './helpers.js';

// Dedicated Agent spec (baseline gap D6). Agent keeps its own sign-in and talks to agent-api with
// HTTP Basic auth; every request is answered by page.route, so no real credentials or cloud data are used.
const API = 'https://kopvznygsqsheibsjjvv.supabase.co/functions/v1/agent-api';
const USER = 'zz-test-agent';
const PASSWORD = 'not-a-real-password';
const BASIC = 'Basic ' + Buffer.from(USER + ':' + PASSWORD).toString('base64');

function task(id, title) {
  return { id, title, target_repository: 'example/repo', status: 'open' };
}

async function routeAgent(page, { tasks = [], rejectLogin = false } = {}) {
  const calls = [];
  const list = [...tasks];
  await page.route(API + '/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const call = { method: request.method(), path: url.pathname.replace('/functions/v1/agent-api', ''), auth: request.headers().authorization || '', body: request.postDataJSON?.() ?? null };
    calls.push(call);
    if (rejectLogin) {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'AUTHENTICATION_FAILED' }) });
      return;
    }
    if (call.method === 'GET' && call.path === '/agent/tasks') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { items: list } }) });
      return;
    }
    if (call.method === 'POST' && call.path === '/agent/tasks') {
      const created = task('task-new', call.body.title);
      list.unshift(created);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: created }) });
      return;
    }
    await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'NOT_FOUND' }) });
  });
  return calls;
}

async function openAgent(page) {
  await page.locator('#admin-module-nav [data-admin-module="agent"]').click();
  await page.locator('#open-agent-workspace').click();
  await expect(page.locator('#agent-workspace-dialog')).toBeVisible();
  await expect(page.locator('#agent-login-panel')).toBeVisible();
  await expect(page.locator('#agent-main-panel')).toBeHidden();
}

async function connect(page) {
  await page.locator('#agent-username').fill(USER);
  await page.locator('#agent-password').fill(PASSWORD);
  await page.locator('#agent-connect').click();
}

test('agent module starts through the registry and only calls the API after connecting', async ({ page }) => {
  const calls = await routeAgent(page);
  await openAdminTestApp(page);
  const agent = await page.evaluate(() => window.PlannerModules.list().find(m => m.id === 'agent'));
  expect(agent).toMatchObject({ status: 'started', mount: '#agent-workspace-dialog', workspace: null });
  await openAgent(page);
  await page.locator('#agent-connect').click();
  await expect(page.locator('#agent-status')).toHaveText('请输入账号和密码。');
  await expect(page.locator('#agent-status')).toHaveAttribute('data-error', 'true');
  expect(calls).toHaveLength(0);
});

test('agent shows a clear message for wrong credentials and stays on the login panel', async ({ page }) => {
  const calls = await routeAgent(page, { rejectLogin: true });
  await openAdminTestApp(page);
  await openAgent(page);
  await connect(page);
  await expect(page.locator('#agent-status')).toHaveText('账号或密码错误。');
  await expect(page.locator('#agent-login-panel')).toBeVisible();
  await expect(page.locator('#agent-main-panel')).toBeHidden();
  expect(calls).toHaveLength(1);
  expect(calls[0].auth).toBe(BASIC);
});

test('agent lists tasks, escapes task text and creates a task', async ({ page }) => {
  const calls = await routeAgent(page, { tasks: [task('task-1', '<b>ZZ-TEST-2026-12-10 audit</b>')] });
  await openAdminTestApp(page);
  await openAgent(page);
  await connect(page);
  await expect(page.locator('#agent-main-panel')).toBeVisible();
  await expect(page.locator('#agent-login-panel')).toBeHidden();
  await expect(page.locator('#agent-status')).toHaveText('连接成功。密码仅保留在当前页面内存中。');
  const items = page.locator('#agent-task-list .agent-task-item');
  await expect(items).toHaveCount(1);
  await expect(items.first().locator('strong')).toHaveText('<b>ZZ-TEST-2026-12-10 audit</b>');
  await expect(page.locator('#agent-task-list b')).toHaveCount(0);

  await page.locator('#agent-task-title').fill('ZZ-TEST-2026-12-10 new task');
  await page.locator('#agent-target-repository').fill('example/repo');
  await page.locator('#agent-task-description').fill('created by agent-workspace.spec.js');
  await page.locator('#agent-create-task button[type="submit"]').click();
  await expect(page.locator('#agent-status')).toHaveText('Task 已创建：task-new');
  await expect(items).toHaveCount(2);
  await expect(page.locator('#agent-standard-repository')).toHaveValue('ouyangxinwei/oooo_Dev_Standard');

  const post = calls.find(c => c.method === 'POST' && c.path === '/agent/tasks');
  expect(post.body).toMatchObject({ title: 'ZZ-TEST-2026-12-10 new task', task_type: 'repository_audit', target_repository: 'example/repo' });
  expect(calls.every(c => c.auth === BASIC)).toBe(true);
});

test('closing agent clears the password and asks to connect again', async ({ page }) => {
  const calls = await routeAgent(page, { tasks: [] });
  await openAdminTestApp(page);
  await openAgent(page);
  await connect(page);
  await expect(page.locator('#agent-main-panel')).toBeVisible();
  await expect(page.locator('#agent-task-list')).toContainText('还没有任务。');

  await page.locator('#admin-subworkspace-back').click();
  await expect(page.locator('#admin-panel-agent')).toBeVisible();
  const before = calls.length;
  await page.locator('#open-agent-workspace').click();
  await expect(page.locator('#agent-login-panel')).toBeVisible();
  await expect(page.locator('#agent-main-panel')).toBeHidden();
  await expect(page.locator('#agent-password')).toHaveValue('');
  await expect(page.locator('#agent-status')).toHaveText('已断开连接，密码已从页面内存清除。');
  expect(calls.length).toBe(before);
});
