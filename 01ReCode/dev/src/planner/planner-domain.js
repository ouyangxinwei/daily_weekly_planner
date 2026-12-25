// Pure Planner domain rules migrated from the read-only formal implementation.
// No DOM, browser storage, network, authentication, or runtime-global dependencies.
'use strict';

  const PERIODS = Object.freeze({
    daily: Object.freeze({ label: '每日', progress: '今日进度' }),
    daily_random: Object.freeze({ label: '每日随机', progress: '今日临时安排' }),
    weekly: Object.freeze({ label: '每周', progress: '本周进度' }),
    weekly_random: Object.freeze({ label: '每周随机', progress: '本周临时安排' }),
    monthly: Object.freeze({ label: '每月', progress: '本月进度' }),
    monthly_random: Object.freeze({ label: '每月随机', progress: '本月临时安排' }),
    yearly: Object.freeze({ label: '每年', progress: '今年进度' })
  });
  const RANDOM_BASE = Object.freeze({ daily_random: 'daily', weekly_random: 'weekly', monthly_random: 'monthly' });
  const GLOBAL_SEARCH_PERIODS = Object.freeze(['daily', 'daily_random', 'weekly', 'weekly_random', 'monthly', 'monthly_random', 'yearly']);
  const VALID_PERIODS = Object.freeze(Object.keys(PERIODS));

  function periodKey(period, date = new Date()) {
    const cyclePeriod = RANDOM_BASE[period] || period;
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    if (cyclePeriod === 'daily') return `${y}-${m}-${day}`;
    if (cyclePeriod === 'monthly') return `${y}-${m}`;
    if (cyclePeriod === 'yearly') return String(y);
    const start = new Date(y, date.getMonth(), date.getDate());
    const weekday = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - weekday);
    return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
  }

  const PLAN_STATUSES = Object.freeze(['待处理', '进行中', '已完成']);

  function completionKey(module, plan, date = new Date()) {
    if (!plan || typeof plan.id !== 'string' || !VALID_PERIODS.includes(plan.period)) {
      throw new TypeError('PlannerDomain.completionKey requires a valid plan.');
    }
    return module === 'plan' || module === 'organize'
      ? `${plan.id}|${plan.period}|${periodKey(plan.period, date)}`
      : `${plan.id}|${module}`;
  }

  function isCompleted(completions, key) {
    return Boolean(completions && completions[key] === true);
  }

  function updateCompletion(completions, key, completed) {
    if (typeof key !== 'string' || !key) throw new TypeError('PlannerDomain.updateCompletion requires a key.');
    const next = { ...(completions || {}) };
    if (completed === true) next[key] = true;
    else delete next[key];
    return next;
  }

  function getPlanCompletions(completions, planId) {
    if (typeof planId !== 'string' || !planId) return {};
    const prefix = `${planId}|`;
    return Object.fromEntries(Object.entries(completions || {}).filter(([key]) => key.startsWith(prefix)));
  }

  function removePlanCompletions(completions, planId) {
    if (typeof planId !== 'string' || !planId) return { ...(completions || {}) };
    const prefix = `${planId}|`;
    return Object.fromEntries(Object.entries(completions || {}).filter(([key]) => !key.startsWith(prefix)));
  }



  const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

  function movePlansToTrash(plans, completions, trash, plansToMove, deletedAt) {
    if (!Array.isArray(plans) || !Array.isArray(trash) || !Array.isArray(plansToMove) || typeof deletedAt !== 'string') {
      throw new TypeError('PlannerDomain.movePlansToTrash requires valid arrays and a deletion timestamp.');
    }
    const ids = new Set(plansToMove.map(plan => plan.id));
    const items = plansToMove.map(plan => ({
      plan: { ...plan },
      deletedAt,
      completions: getPlanCompletions(completions, plan.id)
    }));
    let remainingCompletions = { ...(completions || {}) };
    for (const id of ids) remainingCompletions = removePlanCompletions(remainingCompletions, id);
    return {
      plans: plans.filter(plan => !ids.has(plan.id)),
      completions: remainingCompletions,
      trash: [...trash, ...items]
    };
  }

  function restoreTrashEntry(plans, completions, trash, index) {
    const item = trash[index];
    if (!item || plans.some(plan => plan.id === item.plan.id)) return null;
    return {
      plans: [...plans, { ...item.plan, archivedAt: item.plan.archivedAt || '' }],
      completions: { ...(completions || {}), ...(item.completions || {}) },
      trash: trash.filter((entry, entryIndex) => entryIndex !== index)
    };
  }

  function restoreTrashEntries(plans, completions, trash, indexes) {
    let result = { plans: [...plans], completions: { ...(completions || {}) }, trash: [...trash] };
    const orderedIndexes = [...new Set(indexes)].filter(Number.isInteger).sort((a, b) => b - a);
    for (const index of orderedIndexes) {
      const restored = restoreTrashEntry(result.plans, result.completions, result.trash, index);
      if (restored) result = restored;
    }
    return result;
  }

  function removeTrashItems(trash, indexes) {
    const removed = new Set(indexes.filter(index => Number.isInteger(index) && index >= 0 && index < trash.length));
    return trash.filter((item, index) => !removed.has(index));
  }

  function cleanExpiredTrash(trash, now = Date.now(), retentionMs = TRASH_RETENTION_MS) {
    const cutoff = now - retentionMs;
    return trash.filter(item => {
      const time = Date.parse(item.deletedAt);
      return !Number.isFinite(time) || time > cutoff;
    });
  }

  function getArchivedPlans(plans) {
    return (Array.isArray(plans) ? plans : []).filter(plan => Boolean(plan && plan.archivedAt));
  }

  function updatePlanArchive(plans, planId, archivedAt) {
    if (!Array.isArray(plans) || typeof planId !== 'string' || !planId || typeof archivedAt !== 'string') {
      throw new TypeError('PlannerDomain.updatePlanArchive requires plans, a plan ID, and an archive timestamp.');
    }
    let found = false;
    const updated = plans.map(plan => {
      if (plan.id !== planId) return plan;
      found = true;
      return { ...plan, archivedAt };
    });
    if (!found) throw new Error('计划不存在');
    return updated;
  }

  function getPlanList({ plans, module = 'plan', period = 'daily', category = 'all', query = '', sort = 'priority-desc', completions = {} } = {}) {
    const allPeriodPlans = getActiveTabPlans(plans, module, period);
    const filtered = allPeriodPlans.filter(plan =>
      (category === 'all' || plan.category === category)
      && (!query || `${plan.title} ${plan.note} ${plan.referenceUrl || ''}`.toLocaleLowerCase().includes(query))
    );
    const visible = sortPlans(filtered, sort, plan => isCompleted(completions, completionKey(module, plan)));
    return { allPeriodPlans, plans: visible };
  }

  // Shared list ordering. Ties keep the input order. `tolerateMissingCreatedAt` preserves the
  // global-search behaviour, which treats a missing createdAt as an empty string; the list and
  // priority locator keep their original strict comparison.
  function sortPlans(plans, sort, isDone = () => false, { tolerateMissingCreatedAt = false } = {}) {
    const sorted = (Array.isArray(plans) ? plans : []).slice();
    const originalOrder = new Map(sorted.map((plan, index) => [plan.id, index]));
    const stableTie = (a, b) => originalOrder.get(a.id) - originalOrder.get(b.id);
    const created = plan => (tolerateMissingCreatedAt ? (plan.createdAt || '') : plan.createdAt);
    if (sort === 'priority-desc') {
      sorted.sort((a, b) => (isDone(a) ? 1 : 0) - (isDone(b) ? 1 : 0)
        || validPriority(b.priority) - validPriority(a.priority)
        || stableTie(a, b));
    }
    if (sort === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN') || stableTie(a, b));
    if (sort === 'created-desc') sorted.sort((a, b) => created(b).localeCompare(created(a)) || stableTie(a, b));
    if (sort === 'created-asc') sorted.sort((a, b) => created(a).localeCompare(created(b)) || stableTie(a, b));
    return sorted;
  }

  const GLOBAL_SEARCH_MODULES = Object.freeze(['work', 'language', 'organize', 'results', 'future', 'memo']);

  // Global search matches title, note and reference URL; missing fields count as empty strings.
  function planMatchesGlobalQuery(plan, query) {
    return `${plan.title || ''} ${plan.note || ''} ${plan.referenceUrl || ''}`.toLocaleLowerCase().includes(query);
  }

  // Searchable plans of one module in display order. For the Plan module only the given period is
  // used and random-cycle plans from an expired cycle are skipped.
  function getGlobalSearchCandidates(module, moduleState, period, sort, date = new Date()) {
    let plans = moduleState.plans.filter(plan => !plan.archivedAt && (module !== 'plan' || plan.period === period));
    if (module === 'plan') plans = plans.filter(plan => !RANDOM_BASE[plan.period] || plan.cycleId === periodKey(plan.period, date));
    const isDone = plan => isCompleted(moduleState.completions, completionKey(module, plan, date));
    return sortPlans(plans, sort, isDone, { tolerateMissingCreatedAt: true });
  }

  // First match across Plan periods (GLOBAL_SEARCH_PERIODS order), then the other modules.
  // `snapshots` maps module id to its state; `query` must already be lower-cased.
  function findGlobalSearchMatch({ snapshots, query, sort, date = new Date() }) {
    const matches = plan => planMatchesGlobalQuery(plan, query);
    for (const period of GLOBAL_SEARCH_PERIODS) {
      const plan = getGlobalSearchCandidates('plan', snapshots.plan, period, sort, date).find(matches);
      if (plan) return { module: 'plan', period, plan };
    }
    for (const module of GLOBAL_SEARCH_MODULES) {
      const plan = getGlobalSearchCandidates(module, snapshots[module], undefined, sort, date).find(matches);
      if (plan) return { module, period: 'daily', plan };
    }
    return null;
  }

  // Unfinished, unarchived plans grouped by priority 1-5.
  function buildPrioritySummary(plans, completions, keyForPlan) {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const eligible = [];
    for (const plan of plans) {
      if (plan.archivedAt || isCompleted(completions, keyForPlan(plan))) continue;
      const priority = validPriority(plan.priority);
      if (!Object.prototype.hasOwnProperty.call(counts, priority)) continue;
      counts[priority]++;
      eligible.push(plan);
    }
    return { counts, total: eligible.length, eligible };
  }

  // Star-summary rows from 5 stars down to 1. `allowedPeriods` limits the Plan module to its
  // seven list periods; other modules pass null.
  function getPriorityDistribution(plans, completions, keyForPlan, allowedPeriods = null) {
    const summary = buildPrioritySummary(plans, completions, keyForPlan);
    const eligible = allowedPeriods ? summary.eligible.filter(plan => allowedPeriods.includes(plan.period)) : summary.eligible;
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const plan of eligible) counts[validPriority(plan.priority)]++;
    const rows = [];
    for (let priority = 5; priority >= 1; priority--) {
      const count = counts[priority];
      rows.push({ priority, count, percent: eligible.length ? Math.round(count / eligible.length * 100) : 0 });
    }
    return rows;
  }

  function findFirstPriorityTarget(plans, priority, completions, keyForPlan, sortMode) {
    const isDone = plan => isCompleted(completions, keyForPlan(plan));
    const ordered = sortPlans(plans.filter(plan => !plan.archivedAt), sortMode, isDone);
    const index = ordered.findIndex(plan => validPriority(plan.priority) === priority && !isDone(plan));
    return { index, plan: index >= 0 ? ordered[index] : null };
  }

  function findFirstPriorityPeriod(plans, priority, completions, keyForPlan, sortMode, periodOrder) {
    for (const period of periodOrder) {
      const matches = findFirstPriorityTarget(plans.filter(plan => plan.period === period), priority, completions, keyForPlan, sortMode);
      if (matches.index >= 0) return { period, index: matches.index, plan: matches.plan };
    }
    return null;
  }

  function validPriority(value) {
    return Number.isInteger(value) && value >= 1 && value <= 5 ? value : 1;
  }

  function validDueAt(value) {
    return typeof value === 'string'
      && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
      && !Number.isNaN(new Date(value).getTime())
      ? value
      : '';
  }

  function normalizeReferenceUrl(value) {
    if (typeof value !== 'string') return '';
    let raw = value.trim();
    if (!raw || raw.length > 2048) return '';
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw)) raw = 'https://' + raw;
    try {
      const url = new URL(raw);
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || !url.hostname.includes('.') || /\s/.test(url.hostname)) return '';
      return url.href;
    } catch (error) {
      return '';
    }
  }

  function normalizePlan(plan, categories) {
    const fallback = categories[0] || '未分类';
    return {
      id: plan.id,
      title: plan.title.slice(0, 100),
      note: typeof plan.note === 'string' ? plan.note.slice(0, 500) : '',
      referenceUrl: typeof plan.referenceUrl === 'string' ? plan.referenceUrl.slice(0, 2048) : '',
      period: plan.period,
      category: categories.includes(plan.category) ? plan.category : fallback,
      status: PLAN_STATUSES.includes(plan.status) ? plan.status : '待处理',
      priority: validPriority(plan.priority),
      dueAt: validDueAt(plan.dueAt),
      notifiedFor: typeof plan.notifiedFor === 'string' ? plan.notifiedFor : '',
      cycleId: RANDOM_BASE[plan.period] ? (typeof plan.cycleId === 'string' ? plan.cycleId : periodKey(plan.period)) : undefined,
      createdAt: typeof plan.createdAt === 'string' ? plan.createdAt : new Date().toISOString(),
      updatedAt: typeof plan.updatedAt === 'string' ? plan.updatedAt : new Date().toISOString(),
      archivedAt: typeof plan.archivedAt === 'string' ? plan.archivedAt : '',
      memoSourceModule: ['plan', 'work', 'language', 'organize', 'results', 'future'].includes(plan.memoSourceModule) ? plan.memoSourceModule : '',
      memoSourcePeriod: VALID_PERIODS.includes(plan.memoSourcePeriod) ? plan.memoSourcePeriod : ''
    };
  }

  const PLAN_DEFAULT_CATEGORIES = Object.freeze(['学习', '生活', '健康', '财务', '兴趣', '未分类']);
  const WORK_DEFAULT_CATEGORIES = Object.freeze(['待处理', '进行中', '已完成', '工作记录', '会议', '其他']);
  const LANGUAGE_DEFAULT_CATEGORIES = Object.freeze(['英语', '德语', '俄语', '日语', '其他']);
  const ORGANIZE_DEFAULT_CATEGORIES = Object.freeze(['书籍', '电子产品', '软件/APP', '网站', '其他']);
  const RESULTS_DEFAULT_CATEGORIES = Object.freeze(['考试成绩', '资格证书', '学习成果', '其他']);
  const FUTURE_DEFAULT_CATEGORIES = Object.freeze(['短期目标', '中期目标', '长期目标', '人生愿望', '其他']);
  const MEMO_DEFAULT_CATEGORIES = Object.freeze(['待整理', '工作', '外语学习', '整理', '成绩', '未来', '计划', '其他']);

  const MODULE_CATEGORIES = Object.freeze({
    plan: PLAN_DEFAULT_CATEGORIES,
    work: WORK_DEFAULT_CATEGORIES,
    language: LANGUAGE_DEFAULT_CATEGORIES,
    organize: ORGANIZE_DEFAULT_CATEGORIES,
    results: RESULTS_DEFAULT_CATEGORIES,
    future: FUTURE_DEFAULT_CATEGORIES,
    memo: MEMO_DEFAULT_CATEGORIES
  });

  function getDefaultCategories(module) {
    return [...(MODULE_CATEGORIES[module] || PLAN_DEFAULT_CATEGORIES)];
  }

  function normalizeCategories(values, planValues = [], trashValues = [], defaults = PLAN_DEFAULT_CATEGORIES) {
    const fallback = Array.isArray(defaults) && defaults.length ? defaults : PLAN_DEFAULT_CATEGORIES;
    const source = Array.isArray(values) ? values : fallback;
    const result = [];
    for (const value of [...source, ...planValues, ...trashValues]) {
      if (typeof value !== 'string') continue;
      const name = value.trim();
      if (!name || name.length > 30 || result.some(item => item.toLocaleLowerCase() === name.toLocaleLowerCase())) continue;
      result.push(name);
    }
    return result.length ? result : [...fallback];
  }

  function normalizeState(raw, { defaults = PLAN_DEFAULT_CATEGORIES, validPeriods = VALID_PERIODS } = {}) {
    if (!Array.isArray(validPeriods)) {
      throw new TypeError('PlannerDomain.normalizeState requires validPeriods.');
    }
    if (!raw || raw.schemaVersion !== 1 || !Array.isArray(raw.plans) || !raw.completions || typeof raw.completions !== 'object' || Array.isArray(raw.completions)) return null;
    if (raw.trash !== undefined && !Array.isArray(raw.trash)) return null;

    const validPlan = plan => plan && typeof plan === 'object' && !Array.isArray(plan)
      && typeof plan.id === 'string' && typeof plan.title === 'string' && validPeriods.includes(plan.period);
    if (raw.plans.some(plan => !validPlan(plan))) return null;

    const rawTrash = raw.trash || [];
    if (rawTrash.some(item => !item || typeof item !== 'object' || !validPlan(item.plan) || typeof item.deletedAt !== 'string')) return null;
    if (Object.entries(raw.completions).some(([key, value]) => typeof key !== 'string' || typeof value !== 'boolean')) return null;

    const rawPlans = raw.plans;
    const categories = normalizeCategories(
      raw.categories,
      rawPlans.map(plan => plan.category),
      rawTrash.map(item => item.plan.category),
      defaults
    );
    const plans = rawPlans.map(plan => normalizePlan(plan, categories));
    const completions = { ...raw.completions };
    const trash = rawTrash.map(item => ({
      plan: normalizePlan(item.plan, categories),
      deletedAt: item.deletedAt,
      completions: item.completions && typeof item.completions === 'object' && !Array.isArray(item.completions)
        ? item.completions
        : {}
    }));

    return { schemaVersion: 1, categories, plans, completions, trash };
  }

  // Unarchived plans of the current tab: the selected period for the Plan module, every plan otherwise.
  function getActiveTabPlans(plans, module, period) {
    return (Array.isArray(plans) ? plans : [])
      .filter(plan => (module !== 'plan' || plan.period === period) && !plan.archivedAt);
  }

  // Completed plans of the current tab, used by "clear completed".
  function getCompletedTabPlans(plans, module, period, isDone) {
    return getActiveTabPlans(plans, module, period).filter(plan => isDone(plan));
  }

  // Random-period plans whose cycle no longer matches the current cycle key.
  function getExpiredRandomPlans(plans, date = new Date()) {
    return (Array.isArray(plans) ? plans : [])
      .filter(plan => RANDOM_BASE[plan.period] && plan.cycleId !== periodKey(plan.period, date));
  }

  // Plans plus trash entries that still use a category (blocks deleting a category in use).
  function countCategoryUsage(plans, trash, category) {
    return (Array.isArray(plans) ? plans : []).filter(plan => plan.category === category).length
      + (Array.isArray(trash) ? trash : []).filter(item => item.plan?.category === category).length;
  }

  // Progress and clear-button state for the current list. `isDone(plan)` is supplied by the caller
  // so this rule stays independent of the active module and the completion-key strategy.
  function getProgressStats({ allPeriodPlans = [], plans = [], isDone = () => false } = {}) {
    const total = plans.length;
    const done = plans.filter(plan => isDone(plan)).length;
    const periodTotal = allPeriodPlans.length;
    const periodDone = allPeriodPlans.filter(plan => isDone(plan)).length;
    return {
      total,
      done,
      percent: total ? Math.round(done / total * 100) : 0,
      periodTotal,
      periodDone,
      canClearPeriod: periodTotal > 0,
      canClearCompleted: periodDone > 0
    };
  }

  // Page clamping, slice bounds and the five-button page window used by the list pagination.
  function getPagination({ total = 0, page = 1, pageSize = 10 } = {}) {
    const pageCount = Math.ceil(total / pageSize);
    const current = Math.max(1, Math.min(page || 1, pageCount || 1));
    const startIndex = (current - 1) * pageSize;
    const endIndex = current * pageSize;
    const firstPageButton = Math.max(1, Math.min(current - 2, pageCount - 4));
    return {
      pageCount,
      page: current,
      startIndex,
      endIndex,
      firstItem: startIndex + 1,
      lastItem: Math.min(endIndex, total),
      firstPageButton,
      lastPageButton: Math.min(pageCount, firstPageButton + 4)
    };
  }

export const PlannerDomain = Object.freeze({
    PLAN_DEFAULT_CATEGORIES,
    PLAN_STATUSES,
    getArchivedPlans,
    updatePlanArchive,
    getPlanList,
    validPriority,
    validDueAt,
    normalizeReferenceUrl,
    normalizePlan,
    WORK_DEFAULT_CATEGORIES,
    LANGUAGE_DEFAULT_CATEGORIES,
    ORGANIZE_DEFAULT_CATEGORIES,
    RESULTS_DEFAULT_CATEGORIES,
    FUTURE_DEFAULT_CATEGORIES,
    MEMO_DEFAULT_CATEGORIES,
    MODULE_CATEGORIES,
    PERIODS,
    RANDOM_BASE,
    GLOBAL_SEARCH_PERIODS,
    VALID_PERIODS,
    periodKey,
    TRASH_RETENTION_MS,
    movePlansToTrash,
    restoreTrashEntry,
    restoreTrashEntries,
    removeTrashItems,
    cleanExpiredTrash,
    completionKey,
    isCompleted,
    getActiveTabPlans,
    getCompletedTabPlans,
    getExpiredRandomPlans,
    countCategoryUsage,
    getProgressStats,
    getPagination,
    sortPlans,
    buildPrioritySummary,
    getPriorityDistribution,
    findFirstPriorityTarget,
    findFirstPriorityPeriod,
    GLOBAL_SEARCH_MODULES,
    planMatchesGlobalQuery,
    getGlobalSearchCandidates,
    findGlobalSearchMatch,
    updateCompletion,
    getPlanCompletions,
    removePlanCompletions,
    getDefaultCategories,
    normalizeCategories,
    normalizeState
});

export default PlannerDomain;
