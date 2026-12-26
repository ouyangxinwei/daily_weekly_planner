// Public Planner domain facade. Keep the existing API stable for Planner Core.
// Implementation is split by concern; all modules remain pure and storage-independent.
import * as periods from './planner-domain-periods.js';
import * as lifecycle from './planner-domain-lifecycle.js';
import * as queries from './planner-domain-query.js';
import * as reminders from './planner-domain-reminders.js';
import * as normalization from './planner-domain-normalize.js';

export const PlannerDomain = Object.freeze(Object.assign({}, periods, lifecycle, queries, reminders, normalization));
export default PlannerDomain;
