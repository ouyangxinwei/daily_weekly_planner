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

test('Planner Domain validates priority values and falls back to priority 1', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => [-1, 0, 1, 2, 5, 6, 1.5, '3', null].map(window.PlannerDomain.validPriority));
  expect(result).toEqual([1, 1, 1, 2, 5, 1, 1, 1, 1]);
});

test('Planner Domain validates due dates using the existing date parsing contract', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const valid = window.PlannerDomain.validDueAt;
    return [
      valid('2026-12-10T09:30'),
      valid('2026-02-30T09:30'),
      valid('2026-12-10 09:30'),
      valid('2026-13-40T99:99'),
      valid(null)
    ];
  });
  expect(result).toEqual([
    '2026-12-10T09:30',
    '2026-02-30T09:30',
    '',
    '',
    ''
  ]);
});

test('Planner Domain normalizes plan fields, status, category, and random cycle metadata', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const normalized = domain.normalizePlan({
      id: 'plan-domain-1',
      title: '标题'.repeat(60),
      note: '备注'.repeat(260),
      referenceUrl: 'https://example.com',
      period: 'weekly_random',
      category: '不存在的分类',
      status: '未知状态',
      priority: 6,
      dueAt: 'invalid-date',
      notifiedFor: 123,
      createdAt: 123,
      updatedAt: '2026-12-10T00:00:00.000Z',
      archivedAt: null,
      memoSourceModule: 'unknown',
      memoSourcePeriod: 'unknown'
    }, ['学习', '工作']);
    return {
      id: normalized.id,
      titleLength: normalized.title.length,
      noteLength: normalized.note.length,
      referenceUrl: normalized.referenceUrl,
      period: normalized.period,
      category: normalized.category,
      status: normalized.status,
      priority: normalized.priority,
      dueAt: normalized.dueAt,
      notifiedFor: normalized.notifiedFor,
      createdAtIsString: typeof normalized.createdAt === 'string',
      updatedAt: normalized.updatedAt,
      archivedAt: normalized.archivedAt,
      memoSourceModule: normalized.memoSourceModule,
      memoSourcePeriod: normalized.memoSourcePeriod,
      cycleIdIsString: typeof normalized.cycleId === 'string'
    };
  });
  expect(result).toMatchObject({
    id: 'plan-domain-1',
    titleLength: 100,
    noteLength: 500,
    referenceUrl: 'https://example.com',
    period: 'weekly_random',
    category: '学习',
    status: '待处理',
    priority: 1,
    dueAt: '',
    notifiedFor: '',
    createdAtIsString: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
    archivedAt: '',
    memoSourceModule: '',
    memoSourcePeriod: '',
    cycleIdIsString: true
  });
});

test('Planner Domain normalizes reference URLs using the existing HTTP and HTTPS rules', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const normalize = window.PlannerDomain.normalizeReferenceUrl;
    return [
      normalize('example.com/path'),
      normalize(' https://example.com '),
      normalize('javascript:alert(1)'),
      normalize('not a url'),
      normalize('')
    ];
  });
  expect(result[0]).toBe('https://example.com/path');
  expect(result[1]).toBe('https://example.com/');
  expect(result[2]).toBe('');
  expect(result[3]).toBe('');
  expect(result[4]).toBe('');
});

test('Planner Domain builds completion keys consistently across module types and periods', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const date = new Date(2026, 11, 10);
    const plan = { id: 'p-1', period: 'weekly' };
    const randomPlan = { id: 'p-2', period: 'weekly_random' };
    return {
      plan: domain.completionKey('plan', plan, date),
      organize: domain.completionKey('organize', plan, date),
      work: domain.completionKey('work', plan, date),
      language: domain.completionKey('language', plan, date),
      random: domain.completionKey('plan', randomPlan, date)
    };
  });
  expect(result).toEqual({
    plan: 'p-1|weekly|2026-12-07',
    organize: 'p-1|weekly|2026-12-07',
    work: 'p-1|work',
    language: 'p-1|language',
    random: 'p-2|weekly_random|2026-12-07'
  });
});

test('Planner Domain updates completion records immutably and recognizes only true as completed', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const original = { 'p-1|daily|2026-12-10': false, 'p-2|work': true };
    const completed = domain.updateCompletion(original, 'p-1|daily|2026-12-10', true);
    const reopened = domain.updateCompletion(completed, 'p-2|work', false);
    return {
      original: { ...original },
      completed: { ...completed },
      reopened: { ...reopened },
      strictTrue: domain.isCompleted({ a: true, b: 1, c: 'true' }, 'a'),
      rejectsTruthy: domain.isCompleted({ a: 1, b: 'true' }, 'a')
    };
  });
  expect(result.original).toEqual({ 'p-1|daily|2026-12-10': false, 'p-2|work': true });
  expect(result.completed).toEqual({ 'p-1|daily|2026-12-10': true, 'p-2|work': true });
  expect(result.reopened).toEqual({ 'p-1|daily|2026-12-10': true });
  expect(result.strictTrue).toBe(true);
  expect(result.rejectsTruthy).toBe(false);
});

test('Planner Domain reads and removes all completion records for one plan without touching similar IDs', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const original = {
      'plan-1|daily|2026-12-10': true,
      'plan-1|weekly|2026-12-07': true,
      'plan-10|work': true,
      'other|language': false
    };
    return {
      records: domain.getPlanCompletions(original, 'plan-1'),
      remaining: domain.removePlanCompletions(original, 'plan-1'),
      original
    };
  });
  expect(result.records).toEqual({
    'plan-1|daily|2026-12-10': true,
    'plan-1|weekly|2026-12-07': true
  });
  expect(result.remaining).toEqual({
    'plan-10|work': true,
    'other|language': false
  });
  expect(result.original['plan-1|daily|2026-12-10']).toBe(true);
});


test('Planner Domain moves plans to trash while preserving their completion records immutably', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const plans = [{ id: 'p-1', title: '保留完成记录' }, { id: 'p-2', title: '其他计划' }];
    const completions = { 'p-1|daily|2026-12-10': true, 'p-2|work': true, 'p-10|work': true };
    const trash = [{ plan: { id: 'old' }, deletedAt: '2026-12-01T00:00:00.000Z', completions: {} }];
    const result = domain.movePlansToTrash(plans, completions, trash, [plans[0]], '2026-12-10T00:00:00.000Z');
    return { result, original: { plans, completions, trash } };
  });
  expect(result.result.plans.map(plan => plan.id)).toEqual(['p-2']);
  expect(result.result.trash).toHaveLength(2);
  expect(result.result.trash[1].completions).toEqual({ 'p-1|daily|2026-12-10': true });
  expect(result.result.completions).toEqual({ 'p-2|work': true, 'p-10|work': true });
  expect(result.original.plans).toHaveLength(2);
  expect(result.original.completions['p-1|daily|2026-12-10']).toBe(true);
});

test('Planner Domain restores a trash entry and its completion records without overwriting unrelated data', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const plans = [{ id: 'existing', title: '现有计划' }];
    const completions = { 'existing|work': true, 'other|work': true };
    const trash = [{ plan: { id: 'restored', title: '恢复计划', archivedAt: '' }, deletedAt: '2026-12-10T00:00:00.000Z', completions: { 'restored|daily|2026-12-10': true } }];
    const restored = domain.restoreTrashEntry(plans, completions, trash, 0);
    const conflict = domain.restoreTrashEntry([{ id: 'restored' }], completions, trash, 0);
    return { restored, conflict, original: { plans, completions, trash } };
  });
  expect(result.restored.plans.map(plan => plan.id)).toEqual(['existing', 'restored']);
  expect(result.restored.completions).toEqual({ 'existing|work': true, 'other|work': true, 'restored|daily|2026-12-10': true });
  expect(result.restored.trash).toEqual([]);
  expect(result.conflict).toBeNull();
  expect(result.original.trash).toHaveLength(1);
});

test('Planner Domain removes selected trash entries and expires only records older than the retention window', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const trash = [
      { plan: { id: 'expired' }, deletedAt: '2026-11-01T00:00:00.000Z' },
      { plan: { id: 'recent' }, deletedAt: '2026-12-09T00:00:00.000Z' },
      { plan: { id: 'unknown' }, deletedAt: 'not-a-date' }
    ];
    return {
      selected: domain.removeTrashItems(trash, [0, 2]),
      cleaned: domain.cleanExpiredTrash(trash, Date.parse('2026-12-10T00:00:00.000Z')),
      originalLength: trash.length
    };
  });
  expect(result.selected.map(item => item.plan.id)).toEqual(['recent']);
  expect(result.cleaned.map(item => item.plan.id)).toEqual(['recent', 'unknown']);
  expect(result.originalLength).toBe(3);
});

test('Planner Domain restores multiple selected trash entries in descending index order', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const trash = [
      { plan: { id: 'first', title: '第一项' }, deletedAt: '2026-12-10T00:00:00.000Z', completions: { 'first|work': true } },
      { plan: { id: 'second', title: '第二项' }, deletedAt: '2026-12-10T00:00:00.000Z', completions: { 'second|work': true } },
      { plan: { id: 'third', title: '第三项' }, deletedAt: '2026-12-10T00:00:00.000Z', completions: { 'third|work': true } }
    ];
    return domain.restoreTrashEntries([], {}, trash, [0, 2]);
  });
  expect(result.plans.map(plan => plan.id)).toEqual(['third', 'first']);
  expect(result.completions).toEqual({ 'third|work': true, 'first|work': true });
  expect(result.trash.map(item => item.plan.id)).toEqual(['second']);
});


test('Planner Domain archives and unarchives plans immutably while preserving other plan fields', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const original = [
      { id: 'p-1', title: '待归档', archivedAt: '' },
      { id: 'p-2', title: '保持不变', archivedAt: '' }
    ];
    const archived = domain.updatePlanArchive(original, 'p-1', '2026-12-10T09:00:00.000Z');
    const restored = domain.updatePlanArchive(archived, 'p-1', '');
    return {
      archived: archived.map(plan => ({ id: plan.id, archivedAt: plan.archivedAt })),
      restored: restored.map(plan => ({ id: plan.id, archivedAt: plan.archivedAt })),
      original: original.map(plan => ({ id: plan.id, archivedAt: plan.archivedAt })),
      archivedList: domain.getArchivedPlans(archived).map(plan => plan.id)
    };
  });
  expect(result.archived).toEqual([
    { id: 'p-1', archivedAt: '2026-12-10T09:00:00.000Z' },
    { id: 'p-2', archivedAt: '' }
  ]);
  expect(result.restored).toEqual([
    { id: 'p-1', archivedAt: '' },
    { id: 'p-2', archivedAt: '' }
  ]);
  expect(result.original).toEqual([
    { id: 'p-1', archivedAt: '' },
    { id: 'p-2', archivedAt: '' }
  ]);
  expect(result.archivedList).toEqual(['p-1']);
});

test('Planner Domain rejects archive updates for missing plans', async ({ page }) => {
  await openLocalTestApp(page);
  const message = await page.evaluate(() => {
    try {
      window.PlannerDomain.updatePlanArchive([], 'missing', '2026-12-10T09:00:00.000Z');
      return '';
    } catch (error) {
      return error.message;
    }
  });
  expect(message).toBe('计划不存在');
});

test('Planner Domain filters plan lists by module period, archive status, category, and search query', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const plans = [
      { id: 'daily-a', title: '英语阅读', note: '早晨', referenceUrl: '', period: 'daily', category: '学习', archivedAt: '', priority: 2, createdAt: '2026-12-01' },
      { id: 'daily-b', title: '英语听力', note: '晚上', referenceUrl: '', period: 'daily', category: '工作', archivedAt: '', priority: 3, createdAt: '2026-12-02' },
      { id: 'weekly', title: '英语周计划', note: '', referenceUrl: '', period: 'weekly', category: '学习', archivedAt: '', priority: 5, createdAt: '2026-12-03' },
      { id: 'archived', title: '英语归档', note: '', referenceUrl: '', period: 'daily', category: '学习', archivedAt: '2026-12-04', priority: 5, createdAt: '2026-12-04' }
    ];
    const list = domain.getPlanList({ plans, module: 'plan', period: 'daily', category: '学习', query: '英语', sort: 'default' });
    const work = domain.getPlanList({ plans, module: 'work', period: 'daily', category: 'all', query: '', sort: 'default' });
    return {
      allPeriodIds: list.allPeriodPlans.map(plan => plan.id),
      filteredIds: list.plans.map(plan => plan.id),
      workIds: work.plans.map(plan => plan.id)
    };
  });
  expect(result.allPeriodIds).toEqual(['daily-a', 'daily-b']);
  expect(result.filteredIds).toEqual(['daily-a']);
  expect(result.workIds).toEqual(['daily-a', 'daily-b', 'weekly']);
});

test('Planner Domain preserves stable ordering for every supported plan-list sort mode', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const plans = [
      { id: 'b', title: '乙', note: '', referenceUrl: '', period: 'daily', category: '学习', archivedAt: '', priority: 2, createdAt: '2026-12-02' },
      { id: 'a', title: '甲', note: '', referenceUrl: '', period: 'daily', category: '学习', archivedAt: '', priority: 2, createdAt: '2026-12-01' },
      { id: 'c', title: '丙', note: '', referenceUrl: '', period: 'daily', category: '学习', archivedAt: '', priority: 5, createdAt: '2026-12-01' }
    ];
    const run = sort => domain.getPlanList({ plans, module: 'plan', period: 'daily', sort }).plans.map(plan => plan.id);
    return {
      priority: run('priority-desc'),
      default: run('default'),
      title: run('title'),
      createdDesc: run('created-desc'),
      createdAsc: run('created-asc')
    };
  });
  expect(result.priority).toEqual(['c', 'b', 'a']);
  expect(result.default).toEqual(['b', 'a', 'c']);
  // zh-CN collation orders by pinyin: 丙 (bing) < 甲 (jia) < 乙 (yi).
  expect(result.title).toEqual(['c', 'a', 'b']);
  expect(result.createdDesc).toEqual(['b', 'a', 'c']);
  expect(result.createdAsc).toEqual(['a', 'c', 'b']);
});

test('Planner Domain computes progress statistics and clear-button availability', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const done = new Set(['a', 'c']);
    const isDone = plan => done.has(plan.id);
    const allPeriodPlans = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    return {
      filtered: domain.getProgressStats({ allPeriodPlans, plans: [{ id: 'a' }, { id: 'b' }], isDone }),
      noneDone: domain.getProgressStats({ allPeriodPlans: [{ id: 'b' }], plans: [{ id: 'b' }], isDone }),
      empty: domain.getProgressStats({ allPeriodPlans: [], plans: [], isDone }),
      thirds: domain.getProgressStats({ allPeriodPlans, plans: allPeriodPlans, isDone })
    };
  });
  expect(result.filtered).toEqual({ total: 2, done: 1, percent: 50, periodTotal: 3, periodDone: 2, canClearPeriod: true, canClearCompleted: true });
  expect(result.noneDone).toMatchObject({ done: 0, percent: 0, canClearPeriod: true, canClearCompleted: false });
  expect(result.empty).toMatchObject({ total: 0, done: 0, percent: 0, canClearPeriod: false, canClearCompleted: false });
  expect(result.thirds.percent).toBe(67);
});

test('Planner Domain clamps pagination and keeps the five-button page window', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const { getPagination } = window.PlannerDomain;
    return {
      empty: getPagination({ total: 0, page: 3, pageSize: 10 }),
      tooHigh: getPagination({ total: 23, page: 9, pageSize: 10 }),
      missing: getPagination({ total: 23, page: undefined, pageSize: 10 }),
      middle: getPagination({ total: 95, page: 5, pageSize: 10 }),
      nearEnd: getPagination({ total: 95, page: 10, pageSize: 10 })
    };
  });
  expect(result.empty).toMatchObject({ pageCount: 0, page: 1, startIndex: 0, endIndex: 10, lastItem: 0 });
  expect(result.tooHigh).toMatchObject({ pageCount: 3, page: 3, startIndex: 20, firstItem: 21, lastItem: 23, firstPageButton: 1, lastPageButton: 3 });
  expect(result.missing).toMatchObject({ page: 1, firstItem: 1, lastItem: 10 });
  expect(result.middle).toMatchObject({ firstPageButton: 3, lastPageButton: 7 });
  expect(result.nearEnd).toMatchObject({ firstPageButton: 6, lastPageButton: 10, lastItem: 95 });
});

test('Planner Domain builds the star distribution from unfinished, unarchived plans', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const plans = [
      { id: 'a', priority: 5, period: 'daily' },
      { id: 'b', priority: 3, period: 'daily' },
      { id: 'c', priority: 3, period: 'weekly' },
      { id: 'd', priority: 1, period: 'daily', archivedAt: '2026-11-01' },
      { id: 'e', priority: 2, period: 'other' },
      { id: 'f', priority: 9, period: 'daily' }
    ];
    const completions = { 'b|x': true };
    const key = plan => plan.id + '|x';
    return {
      summary: domain.buildPrioritySummary(plans, completions, key),
      all: domain.getPriorityDistribution(plans, completions, key, null),
      planPeriods: domain.getPriorityDistribution(plans, completions, key, ['daily', 'weekly'])
    };
  });
  expect(result.summary.counts).toEqual({ 1: 1, 2: 1, 3: 1, 4: 0, 5: 1 });
  expect(result.summary.eligible.map(plan => plan.id)).toEqual(['a', 'c', 'e', 'f']);
  expect(result.all.map(row => row.priority)).toEqual([5, 4, 3, 2, 1]);
  expect(result.all.map(row => row.count)).toEqual([1, 0, 1, 1, 1]);
  expect(result.all[0].percent).toBe(25);
  expect(result.planPeriods.map(row => row.count)).toEqual([1, 0, 1, 0, 1]);
  expect(result.planPeriods[0].percent).toBe(33);
});

test('Planner Domain locates the first unfinished plan of a priority across ordered periods', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const plans = [
      { id: 'd1', title: '乙', priority: 4, period: 'daily', createdAt: '2026-12-02' },
      { id: 'w1', title: 'a', priority: 4, period: 'weekly', createdAt: '2026-12-01' },
      { id: 'w2', title: 'b', priority: 5, period: 'weekly', createdAt: '2026-12-03' },
      { id: 'w3', title: '丁', priority: 4, period: 'weekly', createdAt: '2026-12-04', archivedAt: '2026-12-05' }
    ];
    const completions = { 'd1|done': true };
    const key = plan => plan.id + '|done';
    const order = ['daily', 'weekly'];
    return {
      fourStar: domain.findFirstPriorityPeriod(plans, 4, completions, key, 'priority-desc', order),
      fiveStar: domain.findFirstPriorityPeriod(plans, 5, completions, key, 'priority-desc', order),
      missing: domain.findFirstPriorityPeriod(plans, 1, completions, key, 'priority-desc', order),
      target: domain.findFirstPriorityTarget(plans.filter(plan => plan.period === 'weekly'), 4, completions, key, 'title')
    };
  });
  expect(result.fourStar).toMatchObject({ period: 'weekly', index: 1, plan: { id: 'w1' } });
  expect(result.fiveStar).toMatchObject({ period: 'weekly', index: 0, plan: { id: 'w2' } });
  expect(result.missing).toBeNull();
  expect(result.target).toMatchObject({ index: 0, plan: { id: 'w1' } });
});

test('Planner Domain sortPlans keeps strict and tolerant createdAt handling separate', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const { sortPlans } = window.PlannerDomain;
    const plans = [{ id: 'a', title: 'a', createdAt: '2026-12-02' }, { id: 'b', title: 'b' }, { id: 'c', title: 'c', createdAt: '2026-12-01' }];
    let strictError = '';
    try { sortPlans([{ id: 'x', title: 'x' }, { id: 'y', title: 'y' }], 'created-desc'); } catch (error) { strictError = error.name; }
    const input = plans.slice();
    const tolerant = sortPlans(input, 'created-asc', undefined, { tolerateMissingCreatedAt: true }).map(plan => plan.id);
    return { strictError, tolerant, inputUnchanged: input.map(plan => plan.id) };
  });
  expect(result.strictError).toBe('TypeError');
  expect(result.tolerant).toEqual(['b', 'c', 'a']);
  expect(result.inputUnchanged).toEqual(['a', 'b', 'c']);
});

test('Planner Domain global search filters archived and expired random plans and keeps search ordering', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const date = new Date(2026, 11, 10, 12, 0, 0);
    const today = domain.periodKey('daily_random', date);
    const state = {
      plans: [
        { id: 'r-old', title: 'x', period: 'daily_random', cycleId: '2000-01-01', priority: 5 },
        { id: 'r-now', title: 'x', period: 'daily_random', cycleId: today, priority: 1 },
        { id: 'arch', title: 'x', period: 'daily_random', cycleId: today, priority: 5, archivedAt: '2026-12-01' },
        { id: 'daily', title: 'x', period: 'daily', priority: 5 }
      ],
      completions: {}
    };
    const work = {
      plans: [
        { id: 'w-done', title: 'w', period: 'daily', priority: 5, createdAt: '2026-12-03' },
        { id: 'w-open', title: 'w', period: 'daily', priority: 2, createdAt: '2026-12-02' },
        { id: 'w-nocreated', title: 'w', period: 'daily', priority: 2 }
      ],
      completions: { 'w-done|work': true }
    };
    return {
      random: domain.getGlobalSearchCandidates('plan', state, 'daily_random', 'priority-desc', date).map(plan => plan.id),
      workPriority: domain.getGlobalSearchCandidates('work', work, undefined, 'priority-desc', date).map(plan => plan.id),
      workCreated: domain.getGlobalSearchCandidates('work', work, undefined, 'created-desc', date).map(plan => plan.id)
    };
  });
  expect(result.random).toEqual(['r-now']);
  expect(result.workPriority).toEqual(['w-open', 'w-nocreated', 'w-done']);
  expect(result.workCreated).toEqual(['w-done', 'w-open', 'w-nocreated']);
});

test('Planner Domain global search checks plan periods first, then the other modules in order', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const empty = { plans: [], completions: {} };
    const snapshots = {
      plan: { plans: [{ id: 'p-week', title: 'Report', note: '', period: 'weekly', priority: 1 }, { id: 'p-year', title: '', note: 'annual report', period: 'yearly', priority: 1 }], completions: {} },
      work: empty, language: empty, organize: empty, results: empty, future: empty,
      memo: { plans: [{ id: 'm1', title: 'memo', period: 'daily', referenceUrl: 'https://example.com/report' }], completions: {} }
    };
    const find = query => domain.findGlobalSearchMatch({ snapshots, query, sort: 'priority-desc' });
    const memoOnly = domain.findGlobalSearchMatch({ snapshots: { ...snapshots, plan: empty }, query: 'example.com', sort: 'priority-desc' });
    return {
      report: find('report'),
      annual: find('annual'),
      memo: memoOnly,
      none: find('nothing-here'),
      matchesMissingFields: domain.planMatchesGlobalQuery({ title: 'A' }, 'undefined')
    };
  });
  expect(result.report).toMatchObject({ module: 'plan', period: 'weekly', plan: { id: 'p-week' } });
  expect(result.annual).toMatchObject({ module: 'plan', period: 'yearly', plan: { id: 'p-year' } });
  expect(result.memo).toMatchObject({ module: 'memo', period: 'daily', plan: { id: 'm1' } });
  expect(result.none).toBeNull();
  expect(result.matchesMissingFields).toBe(false);
});

test('Planner Domain selects current-tab and completed-tab plans for clearing', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const plans = [
      { id: 'd1', period: 'daily' },
      { id: 'd2', period: 'daily' },
      { id: 'd3', period: 'daily', archivedAt: '2026-12-01' },
      { id: 'w1', period: 'weekly' }
    ];
    const isDone = plan => plan.id === 'd2' || plan.id === 'd3' || plan.id === 'w1';
    return {
      planTab: domain.getActiveTabPlans(plans, 'plan', 'daily').map(plan => plan.id),
      workTab: domain.getActiveTabPlans(plans, 'work', 'daily').map(plan => plan.id),
      planDone: domain.getCompletedTabPlans(plans, 'plan', 'daily', isDone).map(plan => plan.id),
      workDone: domain.getCompletedTabPlans(plans, 'work', 'daily', isDone).map(plan => plan.id),
      invalid: domain.getActiveTabPlans(null, 'plan', 'daily')
    };
  });
  expect(result.planTab).toEqual(['d1', 'd2']);
  expect(result.workTab).toEqual(['d1', 'd2', 'w1']);
  expect(result.planDone).toEqual(['d2']);
  expect(result.workDone).toEqual(['d2', 'w1']);
  expect(result.invalid).toEqual([]);
});

test('Planner Domain finds expired random plans and counts category usage including trash', async ({ page }) => {
  await openLocalTestApp(page);
  const result = await page.evaluate(() => {
    const domain = window.PlannerDomain;
    const date = new Date(2026, 11, 10, 12, 0, 0);
    const plans = [
      { id: 'dr-old', period: 'daily_random', cycleId: '2026-12-09', category: '学习' },
      { id: 'dr-now', period: 'daily_random', cycleId: domain.periodKey('daily_random', date), category: '学习' },
      { id: 'wr-now', period: 'weekly_random', cycleId: domain.periodKey('weekly_random', date), category: '生活' },
      { id: 'mr-old', period: 'monthly_random', cycleId: '2026-11', category: '学习' },
      { id: 'daily', period: 'daily', cycleId: 'anything', category: '健康' }
    ];
    const trash = [{ plan: { category: '学习' } }, { plan: { category: '健康' } }, {}];
    return {
      expired: domain.getExpiredRandomPlans(plans, date).map(plan => plan.id),
      study: domain.countCategoryUsage(plans, trash, '学习'),
      health: domain.countCategoryUsage(plans, trash, '健康'),
      unused: domain.countCategoryUsage(plans, trash, '财务')
    };
  });
  expect(result.expired).toEqual(['dr-old', 'mr-old']);
  expect(result.study).toBe(4);
  expect(result.health).toBe(2);
  expect(result.unused).toBe(0);
});
