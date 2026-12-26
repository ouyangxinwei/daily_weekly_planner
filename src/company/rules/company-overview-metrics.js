import { next7DaysEnd, normalizeDateKey } from '../shared/company-date.js';

export function getBusinessOverviewMetrics(data, today) {
  const customers = Array.isArray(data?.customers) ? data.customers : [];
  const projects = Array.isArray(data?.projects) ? data.projects : [];
  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];
  const followups = Array.isArray(data?.followups) ? data.followups : [];
  const taskDue = tasks.filter(task => task.status !== 'completed' && normalizeDateKey(task.due_date));
  const overdueTasks = taskDue.filter(task => normalizeDateKey(task.due_date) < today);
  const dueTodayTasks = taskDue.filter(task => normalizeDateKey(task.due_date) === today);
  const next7Tasks = taskDue.filter(task => {
    const due = normalizeDateKey(task.due_date);
    return due >= today && due <= next7DaysEnd(today);
  });
  const overdueFollowups = followups.filter(record => {
    const nextDate = normalizeDateKey(record?.data?.next_follow_up_date);
    return record.status === 'pending' && nextDate && nextDate < today;
  });
  return {
    customers: customers.length,
    activeProjects: projects.filter(project => project.status === 'active').length,
    unfinishedTasks: tasks.filter(task => task.status !== 'completed').length,
    pendingFollowups: followups.filter(record => record.status === 'pending').length,
    overdueTasks: overdueTasks.length,
    dueTodayTasks: dueTodayTasks.length,
    next7Tasks: next7Tasks.length,
    overdueFollowups: overdueFollowups.length
  };
}

export function getRecentBusinessRecords(records, limit = 3) {
  return [...(Array.isArray(records) ? records : [])]
    .sort((a, b) => {
      const date = record => Date.parse(record?.updated_at || record?.created_at || record?.record_date || '') || 0;
      return date(b) - date(a);
    })
    .slice(0, limit);
}
