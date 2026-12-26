// Planner period keys and completion rules. Pure domain module.
// Migrated without changing the existing rule bodies.
'use strict';

export const PERIODS = Object.freeze({
  daily: Object.freeze({ label: '每日', progress: '今日进度' }),
  daily_random: Object.freeze({ label: '每日随机', progress: '今日临时安排' }),
  weekly: Object.freeze({ label: '每周', progress: '本周进度' }),
  weekly_random: Object.freeze({ label: '每周随机', progress: '本周临时安排' }),
  monthly: Object.freeze({ label: '每月', progress: '本月进度' }),
  monthly_random: Object.freeze({ label: '每月随机', progress: '本月临时安排' }),
  yearly: Object.freeze({ label: '每年', progress: '今年进度' })
});
export const RANDOM_BASE = Object.freeze({ daily_random: 'daily', weekly_random: 'weekly', monthly_random: 'monthly' });
export const GLOBAL_SEARCH_PERIODS = Object.freeze(['daily', 'daily_random', 'weekly', 'weekly_random', 'monthly', 'monthly_random', 'yearly']);
export const VALID_PERIODS = Object.freeze(Object.keys(PERIODS));

export function periodKey(period, date = new Date()) {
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

export const PLAN_STATUSES = Object.freeze(['待处理', '进行中', '已完成']);

export function completionKey(module, plan, date = new Date()) {
  if (!plan || typeof plan.id !== 'string' || !VALID_PERIODS.includes(plan.period)) {
    throw new TypeError('PlannerDomain.completionKey requires a valid plan.');
  }
  return module === 'plan' || module === 'organize'
    ? `${plan.id}|${plan.period}|${periodKey(plan.period, date)}`
    : `${plan.id}|${module}`;
}

export function isCompleted(completions, key) {
  return Boolean(completions && completions[key] === true);
}

export function updateCompletion(completions, key, completed) {
  if (typeof key !== 'string' || !key) throw new TypeError('PlannerDomain.updateCompletion requires a key.');
  const next = { ...(completions || {}) };
  if (completed === true) next[key] = true;
  else delete next[key];
  return next;
}

export function getPlanCompletions(completions, planId) {
  if (typeof planId !== 'string' || !planId) return {};
  const prefix = `${planId}|`;
  return Object.fromEntries(Object.entries(completions || {}).filter(([key]) => key.startsWith(prefix)));
}

export function removePlanCompletions(completions, planId) {
  if (typeof planId !== 'string' || !planId) return { ...(completions || {}) };
  const prefix = `${planId}|`;
  return Object.fromEntries(Object.entries(completions || {}).filter(([key]) => !key.startsWith(prefix)));
}


export function validPriority(value) {
  return Number.isInteger(value) && value >= 1 && value <= 5 ? value : 1;
}
