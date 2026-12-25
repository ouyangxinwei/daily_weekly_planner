import { GLOBAL_SEARCH_PERIODS, GLOBAL_SEARCH_MODULES, RANDOM_BASE, periodKey, completionKey, isCompleted, validPriority } from './planner-domain-periods.js';

// Planner list, search, priority, progress, and pagination rules. Pure domain module.
// Depends only on other pure Planner domain modules.
'use strict';

export function getPlanList({ plans, module = 'plan', period = 'daily', category = 'all', query = '', sort = 'priority-desc', completions = {} } = {}) {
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
export function sortPlans(plans, sort, isDone = () => false, { tolerateMissingCreatedAt = false } = {}) {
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

export const GLOBAL_SEARCH_MODULES = Object.freeze(['work', 'language', 'organize', 'results', 'future', 'memo']);

// Global search matches title, note and reference URL; missing fields count as empty strings.
export function planMatchesGlobalQuery(plan, query) {
  return `${plan.title || ''} ${plan.note || ''} ${plan.referenceUrl || ''}`.toLocaleLowerCase().includes(query);
}

// Searchable plans of one module in display order. For the Plan module only the given period is
// used and random-cycle plans from an expired cycle are skipped.
export function getGlobalSearchCandidates(module, moduleState, period, sort, date = new Date()) {
  let plans = moduleState.plans.filter(plan => !plan.archivedAt && (module !== 'plan' || plan.period === period));
  if (module === 'plan') plans = plans.filter(plan => !RANDOM_BASE[plan.period] || plan.cycleId === periodKey(plan.period, date));
  const isDone = plan => isCompleted(moduleState.completions, completionKey(module, plan, date));
  return sortPlans(plans, sort, isDone, { tolerateMissingCreatedAt: true });
}

// First match across Plan periods (GLOBAL_SEARCH_PERIODS order), then the other modules.
// `snapshots` maps module id to its state; `query` must already be lower-cased.
export function findGlobalSearchMatch({ snapshots, query, sort, date = new Date() }) {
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
export function buildPrioritySummary(plans, completions, keyForPlan) {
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
export function getPriorityDistribution(plans, completions, keyForPlan, allowedPeriods = null) {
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

export function findFirstPriorityTarget(plans, priority, completions, keyForPlan, sortMode) {
  const isDone = plan => isCompleted(completions, keyForPlan(plan));
  const ordered = sortPlans(plans.filter(plan => !plan.archivedAt), sortMode, isDone);
  const index = ordered.findIndex(plan => validPriority(plan.priority) === priority && !isDone(plan));
  return { index, plan: index >= 0 ? ordered[index] : null };
}

export function findFirstPriorityPeriod(plans, priority, completions, keyForPlan, sortMode, periodOrder) {
  for (const period of periodOrder) {
    const matches = findFirstPriorityTarget(plans.filter(plan => plan.period === period), priority, completions, keyForPlan, sortMode);
    if (matches.index >= 0) return { period, index: matches.index, plan: matches.plan };
  }
  return null;
}
export function getActiveTabPlans(plans, module, period) {
  return (Array.isArray(plans) ? plans : [])
    .filter(plan => (module !== 'plan' || plan.period === period) && !plan.archivedAt);
}

// Completed plans of the current tab, used by "clear completed".
export function getCompletedTabPlans(plans, module, period, isDone) {
  return getActiveTabPlans(plans, module, period).filter(plan => isDone(plan));
}

// Random-period plans whose cycle no longer matches the current cycle key.
export function getExpiredRandomPlans(plans, date = new Date()) {
  return (Array.isArray(plans) ? plans : [])
    .filter(plan => RANDOM_BASE[plan.period] && plan.cycleId !== periodKey(plan.period, date));
}

// Plans plus trash entries that still use a category (blocks deleting a category in use).
export function countCategoryUsage(plans, trash, category) {
  return (Array.isArray(plans) ? plans : []).filter(plan => plan.category === category).length
    + (Array.isArray(trash) ? trash : []).filter(item => item.plan?.category === category).length;
}

// Progress and clear-button state for the current list. `isDone(plan)` is supplied by the caller
// so this rule stays independent of the active module and the completion-key strategy.
export function getProgressStats({ allPeriodPlans = [], plans = [], isDone = () => false } = {}) {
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
export function getPagination({ total = 0, page = 1, pageSize = 10 } = {}) {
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
