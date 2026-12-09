import { test, expect } from '@playwright/test';
import { MODULES, openLocalTestApp } from './helpers.js';

const DEFAULT_CATEGORIES = {
  plan: ['学习', '生活', '健康', '财务', '兴趣', '未分类'],
  work: ['待处理', '进行中', '已完成', '工作记录', '会议', '其他'],
  language: ['英语', '德语', '俄语', '日语', '其他'],
  organize: ['书籍', '电子产品', '软件/APP', '网站', '其他'],
  results: ['考试成绩', '资格证书', '学习成果', '其他'],
  future: ['短期目标', '中期目标', '长期目标', '人生愿望', '其他'],
  memo: ['待整理', '工作', '外语学习', '整理', '成绩', '未来', '计划', '其他']
};

async function seedModuleStates(page, createState) {
  const entries = MODULES.map(module => [module.key, createState(module.id)]);
  await page.addInitScript(items => {
    for (const [key, value] of items) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  }, entries);
}

function emptyState(overrides = {}) {
  return {
    schemaVersion: 1,
    plans: [],
    completions: {},
    trash: [],
    ...overrides
  };
}

async function readCategoryOptions(page) {
  return page.locator('#plan-category option').allTextContents();
}

test('each of the seven modules uses its own default categories when categories are absent', async ({ page }) => {
  await seedModuleStates(page, () => emptyState());
  await openLocalTestApp(page);

  for (const module of MODULES) {
    const button = page.locator(`#module-${module.id}`);
    if (module.id !== 'plan') await button.click();

    await expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(await readCategoryOptions(page)).toEqual(DEFAULT_CATEGORIES[module.id]);
  }
});

test('an empty categories array falls back to the active module defaults', async ({ page }) => {
  await seedModuleStates(page, module => emptyState({ categories: [] }));
  await openLocalTestApp(page);

  expect(await readCategoryOptions(page)).toEqual(DEFAULT_CATEGORIES.plan);

  const workButton = page.locator('#module-work');
  await workButton.click();
  await expect(workButton).toHaveAttribute('aria-pressed', 'true');
  expect(await readCategoryOptions(page)).toEqual(DEFAULT_CATEGORIES.work);
});

test('category normalization trims names, filters invalid values, and deduplicates case-insensitively', async ({ page }) => {
  const tooLong = '超'.repeat(31);
  await seedModuleStates(page, module => module === 'work'
    ? emptyState({
      categories: [' 自定义 ', '自定义', '', null, tooLong, 'Alpha', 'alpha'],
      plans: [{
        id: 'plan-category-reference',
        title: '计划引用分类',
        period: 'daily',
        category: '计划引用'
      }],
      trash: [{
        plan: {
          id: 'trash-category-reference',
          title: '回收站引用分类',
          period: 'daily',
          category: '回收站引用'
        },
        deletedAt: '2026-12-01T00:00:00.000Z'
      }]
    })
    : emptyState());
  await openLocalTestApp(page);

  const workButton = page.locator('#module-work');
  await workButton.click();
  await expect(workButton).toHaveAttribute('aria-pressed', 'true');

  expect(await readCategoryOptions(page)).toEqual([
    '自定义',
    'Alpha',
    '计划引用',
    '回收站引用'
  ]);
});

test('normalizing one module does not leak its custom categories into another module', async ({ page }) => {
  await seedModuleStates(page, module => module === 'work'
    ? emptyState({ categories: ['仅工作模块'] })
    : emptyState());
  await openLocalTestApp(page);

  const workButton = page.locator('#module-work');
  await workButton.click();
  await expect(workButton).toHaveAttribute('aria-pressed', 'true');
  expect(await readCategoryOptions(page)).toEqual(['仅工作模块']);

  const languageButton = page.locator('#module-language');
  await languageButton.click();
  await expect(languageButton).toHaveAttribute('aria-pressed', 'true');
  expect(await readCategoryOptions(page)).toEqual(DEFAULT_CATEGORIES.language);
});

test('invalid plan periods remain fail-closed and preserve the original local payload', async ({ page }) => {
  const rawState = emptyState({
    plans: [{
      id: 'invalid-period',
      title: '非法周期',
      period: 'not-a-period',
      category: '学习'
    }]
  });
  await seedModuleStates(page, module => module === 'plan' ? rawState : emptyState());
  await openLocalTestApp(page);

  await expect(page.locator('#storage-error')).toBeVisible();
  const stored = await page.evaluate(key => localStorage.getItem(key), 'personal-planner:v1');
  expect(JSON.parse(stored)).toEqual(rawState);
});

test('invalid completion records remain fail-closed and preserve the original local payload', async ({ page }) => {
  const rawState = emptyState({ completions: { 'plan-1|daily': 'completed' } });
  await seedModuleStates(page, module => module === 'plan' ? rawState : emptyState());
  await openLocalTestApp(page);

  await expect(page.locator('#storage-error')).toBeVisible();
  const stored = await page.evaluate(key => localStorage.getItem(key), 'personal-planner:v1');
  expect(JSON.parse(stored)).toEqual(rawState);
});

test('invalid trash containers remain fail-closed and preserve the original local payload', async ({ page }) => {
  const rawState = emptyState({ trash: { invalid: true } });
  await seedModuleStates(page, module => module === 'plan' ? rawState : emptyState());
  await openLocalTestApp(page);

  await expect(page.locator('#storage-error')).toBeVisible();
  const stored = await page.evaluate(key => localStorage.getItem(key), 'personal-planner:v1');
  expect(JSON.parse(stored)).toEqual(rawState);
});

test('Planner Domain exposes immutable period definitions and random-period mappings', async ({ page }) => {
  await openLocalTestApp(page);

  const result = await page.evaluate(() => ({
    periods: window.PlannerDomain.VALID_PERIODS,
    globalSearchPeriods: window.PlannerDomain.GLOBAL_SEARCH_PERIODS,
    randomBase: window.PlannerDomain.RANDOM_BASE,
    periodsFrozen: Object.isFrozen(window.PlannerDomain.PERIODS),
    validPeriodsFrozen: Object.isFrozen(window.PlannerDomain.VALID_PERIODS),
    randomBaseFrozen: Object.isFrozen(window.PlannerDomain.RANDOM_BASE)
  }));

  expect(result.periods).toEqual([
    'daily', 'daily_random', 'weekly', 'weekly_random',
    'monthly', 'monthly_random', 'yearly'
  ]);
  expect(result.globalSearchPeriods).toEqual(result.periods);
  expect(result.randomBase).toEqual({
    daily_random: 'daily',
    weekly_random: 'weekly',
    monthly_random: 'monthly'
  });
  expect(result.periodsFrozen).toBe(true);
  expect(result.validPeriodsFrozen).toBe(true);
  expect(result.randomBaseFrozen).toBe(true);
});

test('Planner Domain calculates daily, weekly, monthly, and yearly period keys', async ({ page }) => {
  await openLocalTestApp(page);

  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const date = new Date(2026, 11, 10);
    return {
      daily: domain.periodKey('daily', date),
      dailyRandom: domain.periodKey('daily_random', date),
      weekly: domain.periodKey('weekly', date),
      weeklyRandom: domain.periodKey('weekly_random', date),
      monthly: domain.periodKey('monthly', date),
      monthlyRandom: domain.periodKey('monthly_random', date),
      yearly: domain.periodKey('yearly', date)
    };
  });

  expect(result).toEqual({
    daily: '2026-12-10',
    dailyRandom: '2026-12-10',
    weekly: '2026-12-07',
    weeklyRandom: '2026-12-07',
    monthly: '2026-12',
    monthlyRandom: '2026-12',
    yearly: '2026'
  });
});

test('Planner Domain keeps Monday as the first day of a weekly period across year boundaries', async ({ page }) => {
  await openLocalTestApp(page);

  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    return {
      sunday: domain.periodKey('weekly', new Date(2027, 0, 3)),
      monday: domain.periodKey('weekly', new Date(2027, 0, 4))
    };
  });

  expect(result).toEqual({
    sunday: '2026-12-28',
    monday: '2027-01-04'
  });
});
