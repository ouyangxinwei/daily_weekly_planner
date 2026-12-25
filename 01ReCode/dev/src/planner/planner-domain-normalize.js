import { PLAN_STATUSES, RANDOM_BASE, VALID_PERIODS, periodKey, validPriority } from './planner-domain-periods.js';

// Planner categories and state normalization rules. Pure domain module.
// No browser storage, DOM, network, or authentication dependencies.
'use strict';

export function validDueAt(value) {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
    && !Number.isNaN(new Date(value).getTime())
    ? value
    : '';
}

export function normalizeReferenceUrl(value) {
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

export function normalizePlan(plan, categories) {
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

export const PLAN_DEFAULT_CATEGORIES = Object.freeze(['学习', '生活', '健康', '财务', '兴趣', '未分类']);
export const WORK_DEFAULT_CATEGORIES = Object.freeze(['待处理', '进行中', '已完成', '工作记录', '会议', '其他']);
export const LANGUAGE_DEFAULT_CATEGORIES = Object.freeze(['英语', '德语', '俄语', '日语', '其他']);
export const ORGANIZE_DEFAULT_CATEGORIES = Object.freeze(['书籍', '电子产品', '软件/APP', '网站', '其他']);
export const RESULTS_DEFAULT_CATEGORIES = Object.freeze(['考试成绩', '资格证书', '学习成果', '其他']);
export const FUTURE_DEFAULT_CATEGORIES = Object.freeze(['短期目标', '中期目标', '长期目标', '人生愿望', '其他']);
export const MEMO_DEFAULT_CATEGORIES = Object.freeze(['待整理', '工作', '外语学习', '整理', '成绩', '未来', '计划', '其他']);

export const MODULE_CATEGORIES = Object.freeze({
  plan: PLAN_DEFAULT_CATEGORIES,
  work: WORK_DEFAULT_CATEGORIES,
  language: LANGUAGE_DEFAULT_CATEGORIES,
  organize: ORGANIZE_DEFAULT_CATEGORIES,
  results: RESULTS_DEFAULT_CATEGORIES,
  future: FUTURE_DEFAULT_CATEGORIES,
  memo: MEMO_DEFAULT_CATEGORIES
});

export function getDefaultCategories(module) {
  return [...(MODULE_CATEGORIES[module] || PLAN_DEFAULT_CATEGORIES)];
}

export function normalizeCategories(values, planValues = [], trashValues = [], defaults = PLAN_DEFAULT_CATEGORIES) {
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

export function normalizeState(raw, { defaults = PLAN_DEFAULT_CATEGORIES, validPeriods = VALID_PERIODS } = {}) {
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
