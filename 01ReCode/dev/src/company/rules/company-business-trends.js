import { addDays, getLocalDateKey, normalizeDateKey, requireDateKey } from '../shared/company-date.js';

// Date keys stay as they are; timestamps are converted to the local calendar day.
function localDateOf(value) {
  const key = normalizeDateKey(value);
  if (!key || String(value).length === 10) return key;
  const timestamp = Date.parse(String(value));
  return Number.isFinite(timestamp) ? getLocalDateKey(new Date(timestamp)) : '';
}

function monthStart(dateKey, offset = 0) {
  const [year, month] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 10);
}

function weekStart(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return addDays(dateKey, -((weekday + 6) % 7));
}

function monthEnd(start) {
  return addDays(monthStart(start, 1), -1);
}

function makePeriods(mode, today) {
  if (mode === 'week') {
    const currentStart = weekStart(today);
    return Array.from({ length: 8 }, (_, index) => {
      const start = addDays(currentStart, (index - 7) * 7);
      return { key: start, start, end: addDays(start, 6), label: start.slice(5).replace('-', '/') };
    });
  }
  const currentStart = monthStart(today);
  return Array.from({ length: 6 }, (_, index) => {
    const start = monthStart(currentStart, index - 5);
    return { key: start, start, end: monthEnd(start), label: start.slice(0, 7) };
  });
}

function countByPeriod(records, periods, dateOf, today) {
  const counts = Object.fromEntries(periods.map(period => [period.key, 0]));
  for (const record of Array.isArray(records) ? records : []) {
    const date = localDateOf(dateOf(record));
    if (!date || date > today) continue;
    const period = periods.find(item => date >= item.start && date <= item.end);
    if (period) counts[period.key] += 1;
  }
  return counts;
}

function safeRecords(value) {
  return Array.isArray(value) ? value : [];
}

export function getBusinessTrendReport(data = {}, mode = 'month', today = '') {
  requireDateKey(today);
  const periodMode = mode === 'week' ? 'week' : 'month';
  const periods = makePeriods(periodMode, today);
  const projects = safeRecords(data.projects);
  const tasks = safeRecords(data.tasks);
  const followups = safeRecords(data.followups);
  const projectCreated = countByPeriod(projects, periods, record => record?.created_at, today);
  const projectStatusHistory = safeRecords(data.projectStatusHistory);
  const taskStatusHistory = safeRecords(data.taskStatusHistory);
  const projectCompleted = countByPeriod(projectStatusHistory.filter(event => event?.new_status === 'completed' && event?.old_status !== 'completed'), periods, event => event?.changed_at, today);
  const taskCreated = countByPeriod(tasks, periods, record => record?.created_at, today);
  const taskCompleted = countByPeriod(taskStatusHistory.filter(event => event?.new_status === 'completed' && event?.old_status !== 'completed'), periods, event => event?.changed_at, today);
  const followupRecorded = countByPeriod(followups, periods, record => localDateOf(record?.record_date) ? record.record_date : record?.created_at, today);
  const series = periods.map(period => ({
    ...period,
    projectsCreated: projectCreated[period.key],
    projectsCompleted: projectCompleted[period.key],
    tasksCreated: taskCreated[period.key],
    tasksCompleted: taskCompleted[period.key],
    followups: followupRecorded[period.key]
  }));
  const current = series[series.length - 1];
  const previous = series[series.length - 2];
  const metrics = [
    { key: 'projectsCreated', current: current.projectsCreated, previous: previous.projectsCreated },
    { key: 'projectsCompleted', current: current.projectsCompleted, previous: previous.projectsCompleted },
    { key: 'tasksCreated', current: current.tasksCreated, previous: previous.tasksCreated },
    { key: 'tasksCompleted', current: current.tasksCompleted, previous: previous.tasksCompleted },
    { key: 'followups', current: current.followups, previous: previous.followups }
  ].map(item => ({ ...item, change: item.current - item.previous }));
  return {
    mode: periodMode,
    periods: series,
    metrics,
    currentPeriod: { start: current.start, end: today },
    previousPeriod: { start: previous.start, end: previous.end },
    totals: {
      projects: projects.length,
      tasks: tasks.length,
      followups: followups.length
    }
  };
}
