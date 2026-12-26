// Calculation rules with fixed dates. The time zone matters only where a comment says so.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getBusinessDecisionReport } from '../../src/company/rules/company-decision-center.js';
import { getBusinessOverviewMetrics } from '../../src/company/rules/company-overview-metrics.js';
import { getCustomerRelationshipHealth } from '../../src/company/rules/company-customer-health.js';
import { getProjectDeliveryAnalysis } from '../../src/company/rules/company-project-delivery-analysis.js';
import { getTodoCenterSections } from '../../src/company/rules/company-todo-center.js';
import { matchesTaskDueDate } from '../../src/company/rules/company-task-date-filter.js';
import { formatAmountMicros, getMonthlyCashflow, isValidAmountInput, normalizeAmountInput, summarizeTransactions } from '../../src/company/rules/company-records-rules.js';
import { createRecordCache, fetchCompleteList } from '../../src/company/shared/company-record-loader.js';
import { WORDS as BUSINESS_WORDS } from '../../src/company/business/business-text.js';
import { WORDS as CUSTOMER_WORDS } from '../../src/company/customers/customers-text.js';
import { WORDS as RECORD_WORDS } from '../../src/company/records/records-text.js';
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

test('amounts are exact and never mixed between currencies', () => {
  const entry = (amount, currency = 'USD', direction = 'income', status = 'completed') => ({ amount, currency, status, record_date: '2026-12-01', data: { direction } });
  const [jpy, usd] = summarizeTransactions([entry('0.1'), entry('0.2'), entry('1', 'USD', 'expense'), entry('5', 'JPY'), entry('9', 'USD', 'income', 'cancelled')]);
  assert.deepEqual([jpy.currency, jpy.net, usd.currency, usd.income, usd.net], ['JPY', 5000000n, 'USD', 300000n, -700000n]);
  assert.deepEqual([formatAmountMicros(1234500000n, 'USD'), formatAmountMicros(1234500000n, 'JPY'), formatAmountMicros(-5000000n, 'JPY')], ['1,234.50', '1,234.5', '-5']);
  assert.deepEqual(['0', '-1', '1.1234567', '1e3', ''].map(isValidAmountInput), [false, false, false, false, false]);
  assert.equal(normalizeAmountInput('0012.500'), '12.5');
});

test('cashflow covers 12 calendar months and ignores the days outside', () => {
  const entry = (record_date, amount) => ({ record_date, amount, currency: 'JPY', status: 'completed', data: { direction: 'income' } });
  const { periods, totals } = getMonthlyCashflow([entry('2025-12-31', '1'), entry('2026-01-01', '2'), entry('2026-12-31T00:00:00.000Z', '4')], 'JPY', new Date(2026, 11, 26));
  assert.deepEqual([periods.length, periods[0].key, periods.at(-1).key], [12, '2026-01', '2026-12']);
  assert.equal(totals.income, 6000000n);
});

test('complete reads follow every page and refuse incomplete data', async () => {
  const pages = (total, size = total) => async path => {
    const params = new URLSearchParams(path.split('?')[1]), offset = Number(params.get('offset'));
    return { items: Array.from({ length: Math.max(0, Math.min(Number(params.get('limit')), size - offset)) }, (_, index) => offset + index), total };
  };
  assert.equal((await fetchCompleteList(pages(250), '/records')).length, 250);
  assert.deepEqual(await fetchCompleteList(pages(0), '/records'), []);
  await assert.rejects(fetchCompleteList(pages(250, 120), '/records'), { code: 'INCOMPLETE_DATA' });
  let total = 250;
  await assert.rejects(fetchCompleteList(path => pages(total++)(path), '/records'), { reason: 'total-changed' });
});

test('the record cache shares reads, expires, and keeps no failures', async () => {
  let time = 0, reads = 0, broken = false;
  const cache = createRecordCache({ now: () => time, request: async () => { reads++; if (broken) throw new Error('offline'); return { items: [], total: 0 }; } });
  await Promise.all([cache.load('/a'), cache.load('/a')]);
  assert.equal(reads, 1, 'shared while it is running');
  await cache.load('/a', { maxAgeMs: 100 });
  assert.equal(reads, 1, 'still fresh');
  time = 100;
  await cache.load('/a', { maxAgeMs: 100 });
  assert.equal(reads, 2, 'too old');
  cache.invalidate();
  broken = true;
  await assert.rejects(cache.load('/a', { maxAgeMs: 100 }));
  broken = false;
  await cache.load('/a', { maxAgeMs: 100 });
  assert.equal(reads, 4, 'the failure is not reused');
});

test('every text exists in all three languages, and English has no Chinese', () => {
  for (const words of [BUSINESS_WORDS, RECORD_WORDS]) {
    assert.deepEqual(Object.keys(words.en), Object.keys(words.zh));
    assert.deepEqual(Object.keys(words.ja), Object.keys(words.zh));
  }
  Object.entries(CUSTOMER_WORDS).forEach(([key, texts]) => assert.ok(texts.length === 3 && texts.every(Boolean), key));
  const english = [...Object.values(BUSINESS_WORDS.en), ...Object.values(RECORD_WORDS.en), ...Object.values(CUSTOMER_WORDS).map(texts => texts[1])];
  assert.deepEqual(english.filter(text => /[\u3040-\u30ff\u4e00-\u9fff]/.test(text)), []);
});
