// Calculation rules with fixed dates. The time zone matters only where a comment says so.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBusinessDecisionReport } from '../../src/company/rules/company-decision-center.js';
import { getBusinessOverviewMetrics } from '../../src/company/rules/company-overview-metrics.js';
import { getCustomerRelationshipHealth } from '../../src/company/rules/company-customer-health.js';
import { getProjectDeliveryAnalysis } from '../../src/company/rules/company-project-delivery-analysis.js';
import { getTodoCenterSections } from '../../src/company/rules/company-todo-center.js';
import { matchesTaskDueDate } from '../../src/company/rules/company-task-date-filter.js';
import { getLocalDateKey, normalizeDateKey, toLocalDateKey } from '../../src/company/shared/company-date.js';

const TODAY = '2026-12-26';
const task = (id, due_date, status = 'todo') => ({ id, title: id, status, due_date, parent_record_id: 'p1' });
const ids = records => records.map(record => record.id);

test('the next 7 days include today and mean the same everywhere', () => {
  const tasks = [task('yesterday', '2026-12-25'), task('today', TODAY), task('day 7', '2027-01-01'), task('day 8', '2027-01-02')];
  const sections = Object.fromEntries(getTodoCenterSections(tasks, [], TODAY).map(section => [section.key, ids(section.records)]));
  assert.deepEqual(sections.todoOverdueTasks, ['yesterday']);
  assert.deepEqual(sections.todoTodayTasks, ['today']);
  assert.deepEqual(sections.todoUpcomingTasks, ['day 7']);
  assert.equal(getBusinessOverviewMetrics({ tasks }, TODAY).next7Tasks, 2);
  assert.deepEqual(ids(tasks.filter(item => matchesTaskDueDate(item, 'next7', TODAY))), ['today', 'day 7']);
  const { recommendations } = getBusinessDecisionReport({ projects: [{ id: 'p1', status: 'active' }], tasks }, TODAY);
  assert.deepEqual(ids(recommendations.find(item => item.key === 'dueSoonTasks').records), ['day 7']);
});

test('delivery analysis compares progress with the time since record_date', () => {
  const project = (fields, progress = 20) => ({ id: 'p', title: 'p', status: 'active', data: { progress_percent: progress }, ...fields });
  const analyse = (fields, progress) => getProjectDeliveryAnalysis({ projects: [project(fields, progress)] }, TODAY).rows[0];
  const half = analyse({ record_date: '2026-12-16', due_date: '2027-01-05' });
  assert.deepEqual([half.plannedProgress, half.variance, half.risk], [50, -30, 'high']);
  assert.equal(analyse({ record_date: '2026-12-16', due_date: '2027-01-05' }, 50).risk, 'onTrack');
  assert.equal(analyse({ due_date: '2027-01-05' }).dateIssue, 'missing_dates');
  assert.equal(analyse({ record_date: '2027-01-06', due_date: '2027-01-05' }).dateIssue, 'date_order');
  assert.equal(getProjectDeliveryAnalysis({ projects: [project({ status: 'cancelled' })] }, TODAY).rows.length, 0);
});

test('customer health uses the local day of the last contact', () => {
  const contact = new Date(2026, 11, 20, 0, 30); // half past midnight, local time
  const customers = [{ id: 'c1', title: 'C', created_at: '2026-01-01T00:00:00Z' }];
  const followups = [{ id: 'f1', status: 'pending', parent_record_id: 'c1', record_date: contact.toISOString(), data: { next_follow_up_date: '2026-12-25' } }];
  const [row] = getCustomerRelationshipHealth({ customers, followups }, TODAY).rows;
  assert.equal(row.lastContact, '2026-12-20');
  assert.equal(row.priority, 'urgent', 'the next follow-up is overdue');
});

test('date helpers', () => {
  assert.equal(normalizeDateKey('2026-02-30'), '', 'not a real day');
  assert.equal(toLocalDateKey('2026-12-26'), '2026-12-26', 'date keys stay as they are');
  assert.equal(getLocalDateKey(new Date(2026, 0, 5)), '2026-01-05');
});
