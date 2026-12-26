// State shared by the business views. Kept in memory only.
export const PAGE_SIZE = 20;
export const LIST_TABS = ['projects', 'tasks', 'followups'];

export const state = {
  tab: 'customers',
  customers: [],
  projects: [],
  session: 0,           // changes on sign-in and sign-out; replies to earlier reads are then dropped
  editing: null,        // record open in the editor, null for a new one
  lists: {
    projects: { offset: 0, query: '', status: '', due: '', customerId: '' },
    tasks: { offset: 0, query: '', status: '', due: '', projectId: '' },
    followups: { offset: 0, query: '', status: '', due: '', customerId: '', projectId: '' }
  }
};

export const isListTab = (tab = state.tab) => LIST_TABS.includes(tab);
export const dataOf = record => record?.data && typeof record.data === 'object' ? record.data : {};
export const findCustomer = id => state.customers.find(customer => customer.id === id);
export const findProject = id => state.projects.find(project => project.id === id);
export const customerName = id => findCustomer(id)?.title || '—';
export const projectName = id => findProject(id)?.title || '—';

// Adds or replaces projects without losing the ones already known.
export function rememberProjects(projects) {
  state.projects = [...new Map([...state.projects, ...projects].map(project => [project.id, project])).values()];
}

// A follow-up names its customer and project in `data`; older records only have the relations.
export function followupCustomerId(record) {
  return dataOf(record).customer_id
    || (record.related_record_ids || []).find(findCustomer)
    || (findCustomer(record.parent_record_id) ? record.parent_record_id : '');
}
export const followupProjectId = record =>
  dataOf(record).project_id || (findProject(record.parent_record_id) ? record.parent_record_id : '');

export function projectProgress(project) {
  const data = dataOf(project);
  const percent = Number(data.progress_percent ?? 0);
  return {
    percent: Number.isInteger(percent) && percent >= 0 && percent <= 100 ? percent : 0,
    auto: data.progress_mode === 'auto',
    completed: Number(data.progress_task_completed ?? 0),
    total: Number(data.progress_task_total ?? 0)
  };
}
