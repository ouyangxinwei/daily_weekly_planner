// Requests of the business part, the shared record cache and customer/project relations.
import { createRequest } from '../shared/company-api.js';
import { createRecordCache, fetchCompleteList } from '../shared/company-record-loader.js';
import { dataOf, state } from './business-state.js';
import { errorMessage, t } from './business-text.js';

// company-api allows 30 requests per IP per minute, so complete reads are cached for a short time.
export const ENTRY_MAX_AGE_MS = 15000;    // opening a tab
export const LOOKUP_MAX_AGE_MS = 60000;   // filters, pagination, selectors and previews
// Refresh buttons use 0; every write calls invalidateRecords().

export const request = createRequest('business', {
  loginRequired: () => t('loginRequired'),
  wrongProject: () => t('wrongProject'),
  network: () => t('networkFailed'),
  failure: errorMessage
});

const cache = createRecordCache({ request });
export const invalidateRecords = () => cache.invalidate();

// Partial data is never returned: an incomplete read becomes an error the user can understand.
// The same goes for data of an account that has signed out in the meantime.
async function complete(reading, label = '') {
  const { session } = state;
  try {
    const records = await reading;
    if (session !== state.session) throw new Error(t('loginRequired'));
    return records;
  } catch (error) {
    if (error?.code !== 'INCOMPLETE_DATA') throw error;
    const translated = new Error(t('incompleteData') + (label ? ' (' + label + ')' : ''));
    translated.code = error.code;
    throw translated;
  }
}

const RECORD_LABELS = { customer: 'customers', project: 'projects', task: 'tasks', follow_up: 'followups' };

// Complete list of one record type, optionally narrowed by the API's own q/status.
export function loadRecords(type, maxAgeMs = LOOKUP_MAX_AGE_MS, { q, status } = {}) {
  const params = new URLSearchParams({ record_type: type });
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  const label = RECORD_LABELS[type] || type;
  return complete(cache.load('/records?' + params.toString(), { label, maxAgeMs }), label);
}

export const loadRecordSets = (types, maxAgeMs) => Promise.all(types.map(type => loadRecords(type, maxAgeMs)));

// Customers and projects for names, selectors and filters.
export async function loadReferences(maxAgeMs = LOOKUP_MAX_AGE_MS) {
  [state.customers, state.projects] = await Promise.all([
    complete(cache.load('/customers', { label: 'customers', maxAgeMs }), 'customers'),
    loadRecords('project', maxAgeMs)
  ]);
}

export const loadStatusHistory = recordType =>
  complete(fetchCompleteList(request, '/status-history?' + new URLSearchParams({ record_type: recordType }).toString()));

export const loadActivityHistory = recordId =>
  complete(fetchCompleteList(request, '/activity-history?' + new URLSearchParams({ record_id: recordId }).toString()));

// The newest changes of one record; a record deleted in the meantime has none.
export async function loadRecentActivity(recordId, limit = 20) {
  try {
    const page = await request('/activity-history?' + new URLSearchParams({ record_id: recordId, limit: String(limit), offset: '0' }).toString());
    if (!Array.isArray(page?.items)) throw new Error(t('incompleteData'));
    return page.items;
  } catch (error) {
    if (error?.code === 'RECORD_NOT_FOUND') return [];
    throw error;
  }
}

// ---------- Relations ----------
const time = (value, fallback = 0) => new Date(value || fallback).getTime();
const newestFirst = (a, b) => time(b.record_date) - time(a.record_date);
const earliestDueFirst = (a, b) => time(a.due_date, '9999-12-31') - time(b.due_date, '9999-12-31');

async function loadRelationSets() {
  const [projects, tasks, followups] = await loadRecordSets(['project', 'task', 'follow_up']);
  state.projects = projects;
  return { projects, tasks, followups };
}

// { customerId: { projects, tasks, followups, failed } } for the given customers.
export async function loadCustomerRelations(customers) {
  const summaries = Object.fromEntries((customers || []).map(({ id }) => [id, { projects: [], tasks: [], followups: [], failed: false }]));
  try {
    const { projects, tasks, followups } = await loadRelationSets();
    const customerOfProject = new Map(projects.map(project => [project.id, project.parent_record_id]));
    projects.forEach(project => summaries[project.parent_record_id]?.projects.push(project));
    tasks.forEach(task => summaries[customerOfProject.get(task.parent_record_id)]?.tasks.push(task));
    followups.forEach(record => {
      const data = dataOf(record), parent = record.parent_record_id;
      const customerId = data.customer_id
        || (record.related_record_ids || []).find(id => id in summaries)
        || (parent in summaries ? parent : customerOfProject.get(data.project_id || parent));
      summaries[customerId]?.followups.push(record);
    });
    for (const summary of Object.values(summaries)) {
      summary.projects.sort(newestFirst);
      summary.tasks.sort(earliestDueFirst);
      summary.followups.sort(newestFirst);
    }
  } catch {
    // The card shows "unavailable" instead of counting the failure as 0. request() already reported it.
    for (const id of Object.keys(summaries)) summaries[id] = { projects: [], tasks: [], followups: [], failed: true };
  }
  return summaries;
}

export async function loadProjectRelations(projectId) {
  const { tasks, followups } = await loadRelationSets();
  return {
    tasks: tasks.filter(task => task.parent_record_id === projectId),
    followups: followups
      .filter(record => dataOf(record).project_id === projectId || record.parent_record_id === projectId)
      .sort(newestFirst)
  };
}
