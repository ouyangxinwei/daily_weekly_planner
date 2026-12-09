// Loads src/planner/planner-domain.js in an isolated VM and returns window.PlannerDomain, so
// validators can exercise the real Domain rules instead of searching the source text.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function loadPlannerDomain() {
  const source = readFileSync(new URL('../../src/planner/planner-domain.js', import.meta.url), 'utf8');
  const window = {};
  vm.runInNewContext(source, { window });
  if (!window.PlannerDomain) throw new Error('planner-domain.js did not define window.PlannerDomain');
  return window.PlannerDomain;
}
