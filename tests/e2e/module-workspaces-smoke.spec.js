import { test, expect } from './fixtures.js';
import { MODULES, addLocalTestRecord, loginToLocalTestApp } from './helpers.js';

test('all nine plan module navigation buttons share dimensions and distinct color themes', async ({ authenticatedPage: page }) => {
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  const buttons = page.locator('.module-switch-row button');
  await expect(buttons).toHaveCount(9);

  const styles = await buttons.evaluateAll(elements => elements.map(element => {
    const style = getComputedStyle(element);
    return {
      height: Math.round(element.getBoundingClientRect().height),
      padding: style.padding,
      fontSize: style.fontSize,
      borderRadius: style.borderRadius,
      background: style.backgroundColor
    };
  }));

  for (const property of ['height', 'padding', 'fontSize', 'borderRadius']) {
    expect(new Set(styles.map(style => style[property])).size, property).toBe(1);
  }
  expect(new Set(styles.map(style => style.background)).size).toBe(9);
});

// MVP smoke coverage for the five additional personal workspaces.
// The shared fixture supplies mocked login and blocks non-login Supabase REST calls.
const TARGET_MODULES = MODULES.filter(({ id }) =>
  ['work', 'language', 'organize', 'results', 'future'].includes(id)
);

test('work, language, organize, results and future modules save and restore local records', async ({ authenticatedPage: page }) => {
  const records = TARGET_MODULES.map(module => ({
    module,
    title: `e2e-mvp-${module.id}-${Date.now()}`
  }));

  for (const { module, title } of records) {
    await addLocalTestRecord(page, module, title);
  }

  // Confirm each module writes to its own LocalStorage partition.
  const partitionTitles = await page.evaluate(keys => Object.fromEntries(
    keys.map(({ id, key }) => {
      const state = JSON.parse(localStorage.getItem(key) || 'null');
      return [id, (state?.plans || []).map(item => item.title)];
    })
  ), TARGET_MODULES);

  for (const { module, title } of records) {
    expect(partitionTitles[module.id]).toContain(title);
    for (const other of TARGET_MODULES.filter(item => item.id !== module.id)) {
      expect(partitionTitles[other.id]).not.toContain(title);
    }
  }

  // A reload creates a fresh page session; authenticate again through the mock.
  await page.reload();
  await loginToLocalTestApp(page);

  for (const { module, title } of records) {
    await page.locator(`#module-${module.id}`).click();
    await expect(page.locator(`#module-${module.id}`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#task-list .task-title')).toHaveText(title);
  }
});


test('shared workspace navigation stays on one row and exposes sign-out in every personal workspace', async ({ authenticatedPage: page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const workspaceIds = ['plan', 'language', 'company', 'ai'];
  for (const id of workspaceIds) {
    const switchButton = page.locator(`#workspace-${id}`);
    await switchButton.click();
    await expect(switchButton).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#workspace-logout')).toBeVisible();
  }

  const buttonTops = await Promise.all(workspaceIds.map(id =>
    page.locator(`#workspace-${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top))
  ));
  expect(new Set(buttonTops).size).toBe(1);

  await page.locator('#workspace-logout').click();
  await expect(page.locator('#access-gate')).toBeVisible();
  await expect(page.locator('#entry-screen')).toBeVisible();
});
