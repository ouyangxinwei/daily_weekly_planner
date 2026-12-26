import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PlannerDomain } from '../../src/planner/planner-domain.js';

const { completionKey, getPagination, normalizeReferenceUrl, normalizeState, periodKey } = PlannerDomain;
const FRIDAY = new Date(2027, 0, 1), NEXT_DAY = new Date(2027, 0, 2);
const plan = (period = 'daily') => ({ id: 'a', title: 'a', period });

test('weeks start on Monday, also across the new year', () => {
  assert.equal(periodKey('weekly', FRIDAY), '2026-12-28');
  assert.equal(periodKey('weekly', new Date(2027, 0, 4)), '2027-01-04');
  assert.deepEqual(['daily', 'monthly', 'yearly', 'weekly_random'].map(period => periodKey(period, FRIDAY)), ['2027-01-01', '2027-01', '2027', '2026-12-28']);
});

test('plan and organize start again in a new period; the others stay completed', () => {
  const changes = (module, period) => completionKey(module, plan(period), FRIDAY) !== completionKey(module, plan(period), NEXT_DAY);
  assert.deepEqual([changes('plan', 'daily'), changes('plan', 'weekly'), changes('organize', 'daily')], [true, false, true]);
  for (const module of ['work', 'language', 'results', 'future', 'memo']) assert.equal(changes(module, 'daily'), false, module);
});

test('data that is not understood is refused as a whole', () => {
  const state = { schemaVersion: 1, categories: ['x'], plans: [plan()], completions: {}, trash: [] };
  assert.equal(normalizeState(state).plans.length, 1);
  for (const change of [{ schemaVersion: 2 }, { plans: null }, { plans: [plan(), { id: 1 }] }, { completions: [] }, { trash: [{}] }]) {
    assert.equal(normalizeState({ ...state, ...change }), null, JSON.stringify(change));
  }
});

test('only web addresses become links', () => {
  assert.equal(normalizeReferenceUrl('example.com'), 'https://example.com/');
  for (const value of ['javascript://example.com', 'ftp://example.com', 'no address', '', null]) assert.equal(normalizeReferenceUrl(value), '', String(value));
});

test('pagination stays inside the list', () => {
  const { page, firstItem, lastItem, firstPageButton, lastPageButton } = getPagination({ total: 95, page: 99 });
  assert.deepEqual([page, firstItem, lastItem, firstPageButton, lastPageButton], [10, 91, 95, 6, 10]);
});
