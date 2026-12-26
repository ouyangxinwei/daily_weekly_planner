// Reminder rules. Pure functions: storage and notifications stay in planner-core.js.
import { completionKey, isCompleted } from './planner-domain-periods.js';
import { validDueAt } from './planner-domain-normalize.js';

// Marks the due plans of one module as notified and returns them; each due time is reported once.
export function takeDuePlans(moduleState, module, now = Date.now()) {
  const due = [];
  for (const plan of moduleState.plans) {
    const dueAt = plan.archivedAt ? null : validDueAt(plan.dueAt);
    if (!dueAt || plan.notifiedFor === dueAt || new Date(dueAt).getTime() > now) continue;
    if (isCompleted(moduleState.completions, completionKey(module, plan))) continue;
    plan.notifiedFor = dueAt;
    due.push({ id: plan.id, title: plan.title, dueAt });
  }
  return due;
}
