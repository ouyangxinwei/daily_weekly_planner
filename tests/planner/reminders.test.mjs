import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PlannerDomain } from '../../src/planner/planner-domain.js';

const { completionKey, takeDuePlans } = PlannerDomain;
const DUE = '2026-12-26T10:00', NOW = new Date('2026-12-26T11:00').getTime();
const plan = (id, fields = {}) => ({ id, title: id, period: 'daily', createdAt: DUE, dueAt: DUE, ...fields });

test('only plans that are due, open and not yet notified are taken', () => {
  const done = plan('done');
  const state = {
    plans: [
      plan('due'), done, plan('archived', { archivedAt: DUE }), plan('notified', { notifiedFor: DUE }),
      plan('later', { dueAt: '2026-12-27T10:00' }), plan('without time', { dueAt: '' })
    ],
    completions: { [completionKey('work', done)]: true }
  };
  assert.deepEqual(takeDuePlans(state, 'work', NOW), [{ id: 'due', title: 'due', dueAt: DUE }]);
  assert.deepEqual(takeDuePlans(state, 'work', NOW), [], 'each due time is reported once');
});

test('a new due time is reported again', () => {
  const state = { plans: [plan('moved', { notifiedFor: '2026-12-25T10:00' })], completions: {} };
  assert.equal(takeDuePlans(state, 'plan', NOW).length, 1);
});
