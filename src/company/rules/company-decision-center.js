import { CURRENCIES, getMonthlyCashflow } from './company-records-rules.js';
import { next7DaysEnd, normalizeDateKey, requireDateKey } from '../shared/company-date.js';

function safeArray(value) { return Array.isArray(value) ? value : []; }
function timestamp(value) { const parsed = Date.parse(value || ''); return Number.isFinite(parsed) ? parsed : 0; }

export function getBusinessDecisionReport(data = {}, today) {
  const date = requireDateKey(today);
  const customers = safeArray(data.customers);
  const projects = safeArray(data.projects);
  const tasks = safeArray(data.tasks);
  const followups = safeArray(data.followups);
  const transactions = safeArray(data.transactions);
  const activity = safeArray(data.activity);
  const activeProjects = projects.filter(item => item.status === 'active');
  const openProjects = projects.filter(item => !['completed', 'cancelled'].includes(item.status));
  const openTasks = tasks.filter(item => item.status !== 'completed');
  const overdueProjects = openProjects.filter(item => normalizeDateKey(item.due_date) && normalizeDateKey(item.due_date) < date);
  const dueSoonProjects = openProjects.filter(item => {
    const due = normalizeDateKey(item.due_date);
    return due && due >= date && due <= next7DaysEnd(date);
  });
  const overdueTasks = openTasks.filter(item => normalizeDateKey(item.due_date) && normalizeDateKey(item.due_date) < date);
  const dueTodayTasks = openTasks.filter(item => normalizeDateKey(item.due_date) === date);
  const dueSoonTasks = openTasks.filter(item => {
    const due = normalizeDateKey(item.due_date);
    return due && due > date && due <= next7DaysEnd(date);
  });
  const blockedTasks = openTasks.filter(item => item.status === 'blocked');
  const overdueFollowups = followups.filter(item => item.status === 'pending' && normalizeDateKey(item.data?.next_follow_up_date) && normalizeDateKey(item.data.next_follow_up_date) < date);
  const unplannedFollowups = followups.filter(item => item.status === 'pending' && !normalizeDateKey(item.data?.next_follow_up_date));
  const projectIds = new Set(projects.map(item => item.id));
  const tasksWithoutProject = openTasks.filter(item => !projectIds.has(item.parent_record_id));
  const recommendations = [];
  const add = (priority, key, records, type) => {
    if (records.length) recommendations.push({ priority, key, count: records.length, type, records: records.slice(0, 8) });
  };
  add('urgent', 'overdueTasks', overdueTasks, 'tasks');
  add('urgent', 'overdueProjects', overdueProjects, 'projects');
  add('urgent', 'overdueFollowups', overdueFollowups, 'followups');
  add('high', 'blockedTasks', blockedTasks, 'tasks');
  add('high', 'dueTodayTasks', dueTodayTasks, 'tasks');
  add('normal', 'dueSoonTasks', dueSoonTasks, 'tasks');
  add('normal', 'dueSoonProjects', dueSoonProjects, 'projects');
  add('normal', 'unplannedFollowups', unplannedFollowups, 'followups');
  add('normal', 'tasksWithoutProject', tasksWithoutProject, 'tasks');
  const priorityOrder = { urgent: 0, high: 1, normal: 2 };
  recommendations.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
  const finance = Object.fromEntries(CURRENCIES.map(currency => {
    const report = getMonthlyCashflow(transactions, currency, new Date(date + 'T12:00:00'), 12);
    return [currency, report.totals];
  }));
  const recentActivity = [...activity].sort((a, b) => timestamp(b.occurred_at) - timestamp(a.occurred_at)).slice(0, 12);
  return {
    metrics: {
      customers: customers.length,
      activeProjects: activeProjects.length,
      completedProjects: projects.filter(item => item.status === 'completed').length,
      openTasks: openTasks.length,
      pendingFollowups: followups.filter(item => item.status === 'pending').length,
      transactions: transactions.length,
      overdueTasks: overdueTasks.length,
      overdueProjects: overdueProjects.length,
      overdueFollowups: overdueFollowups.length,
      blockedTasks: blockedTasks.length
    },
    finance,
    recommendations,
    recentActivity,
    recentRecords: [
      ...projects.map(item => ({ ...item, record_type: 'project', _timestamp: timestamp(item.updated_at || item.created_at) })),
      ...tasks.map(item => ({ ...item, record_type: 'task', _timestamp: timestamp(item.updated_at || item.created_at) })),
      ...followups.map(item => ({ ...item, record_type: 'follow_up', _timestamp: timestamp(item.updated_at || item.created_at) })),
      ...customers.map(item => ({ ...item, record_type: 'customer', _timestamp: timestamp(item.updated_at || item.created_at) }))
    ].sort((a, b) => b._timestamp - a._timestamp).slice(0, 8),
    generatedAt: date
  };
}
