import { getPlanCompletions, removePlanCompletions } from './planner-domain-periods.js';

// Planner archive, trash, restore, and retention rules. Pure domain module.
// Depends only on completion helpers from planner-domain-periods.js.
'use strict';

export const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export function movePlansToTrash(plans, completions, trash, plansToMove, deletedAt) {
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

export function restoreTrashEntry(plans, completions, trash, index) {
  const item = trash[index];
  if (!item || plans.some(plan => plan.id === item.plan.id)) return null;
  return {
    plans: [...plans, { ...item.plan, archivedAt: item.plan.archivedAt || '' }],
    completions: { ...(completions || {}), ...(item.completions || {}) },
    trash: trash.filter((entry, entryIndex) => entryIndex !== index)
  };
}

export function restoreTrashEntries(plans, completions, trash, indexes) {
  let result = { plans: [...plans], completions: { ...(completions || {}) }, trash: [...trash] };
  const orderedIndexes = [...new Set(indexes)].filter(Number.isInteger).sort((a, b) => b - a);
  for (const index of orderedIndexes) {
    const restored = restoreTrashEntry(result.plans, result.completions, result.trash, index);
    if (restored) result = restored;
  }
  return result;
}

export function removeTrashItems(trash, indexes) {
  const removed = new Set(indexes.filter(index => Number.isInteger(index) && index >= 0 && index < trash.length));
  return trash.filter((item, index) => !removed.has(index));
}

export function cleanExpiredTrash(trash, now = Date.now(), retentionMs = TRASH_RETENTION_MS) {
  const cutoff = now - retentionMs;
  return trash.filter(item => {
    const time = Date.parse(item.deletedAt);
    return !Number.isFinite(time) || time > cutoff;
  });
}

export function getArchivedPlans(plans) {
  return (Array.isArray(plans) ? plans : []).filter(plan => Boolean(plan && plan.archivedAt));
}

export function updatePlanArchive(plans, planId, archivedAt) {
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
