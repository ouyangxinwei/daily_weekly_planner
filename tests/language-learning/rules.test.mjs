// Reading and upgrading study data, without a page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey, upgrade } from '../../src/language-learning/language-model.js';

const TIME = '2026-12-01T00:00:00.000Z';
const data = (items = [], fields = {}) => ({ schemaVersion: 2, items, records: [], notes: [], settings: { activeTab: 'home' }, ...fields });
const item = (id, fields) => ({ id, title: 'T', createdAt: TIME, updatedAt: TIME, ...fields });
const examOf = entry => upgrade(data([entry])).items[0].exam;

test('data that cannot be understood is refused as a whole', () => {
  for (const wrong of [
    null, 'text', [], {}, data([], { schemaVersion: 3 }), data([], { schemaVersion: '2' }), data([], { records: undefined }),
    data([item('a'), null]), data([item('')]), data([], { records: ['text'] })
  ]) assert.equal(upgrade(wrong), null);
});

test('missing values get defaults, unknown fields of items and records are kept', () => {
  const { items: [entry], records: [record] } = upgrade(data([{ id: 5, type: 'new-type', status: 'new-state', extra: 1 }], { records: [{ itemId: 5, extra: 2 }] }));
  assert.deepEqual(
    [entry.id, entry.title, entry.language, entry.type, entry.category, entry.status, entry.options, entry.lastStudiedAt, entry.extra],
    ['5', '未命名内容', '其他', 'other', '未分类', 'not_started', [], null, 1]);
  assert.ok(entry.createdAt && entry.updatedAt && record.id && record.at);
  assert.deepEqual([record.action, record.status, record.extra], ['review', 'review', 2]);
});

test('records and notes still belong to an item whose id was a number', () => {
  const { records, notes, items } = upgrade({
    schemaVersion: 1, items: [item(5, { type: 'grammar' })], records: [{ itemId: 5, result: 'mistake', at: TIME }], notes: [{ id: 7, itemId: 5, text: 'n' }], settings: {}
  });
  assert.deepEqual([records[0].itemId, records[0].type, notes[0].itemId, notes[0].id, items[0].lastStudiedAt], ['5', 'grammar', '5', '7', TIME]);
});

test('an id that is used twice is changed for the later entry, always in the same way', () => {
  const twice = data([item('a'), item('a-2'), item('a'), item('a')], { notes: [{ id: 'n', itemId: 'a' }, { id: 'n', itemId: 'a' }] });
  assert.deepEqual(upgrade(twice).items.map(entry => entry.id), ['a', 'a-2', 'a-3', 'a-4']);
  assert.deepEqual(upgrade(twice).notes.map(entry => entry.id), ['n', 'n-2']);
});

test('upgrading data that is already in order changes nothing', () => {
  const once = upgrade(data([item('a', { exam: { set: 1, test: 1, part: 3, number: 33 } })], { records: [{ itemId: 'a' }], notes: [{ itemId: 'a', text: 'n' }] }));
  assert.deepEqual(upgrade(structuredClone(once)), once);
});

test('TOEIC position: from the field, or from the id of older data', () => {
  assert.deepEqual(examOf(item('x', { exam: { set: 6, test: 1, part: 1, number: 2 } })), { set: 6, test: 1, part: 1, number: 2 });
  assert.deepEqual(examOf(item('toeic-s06-t1-pt3-q044')), { set: 6, test: 1, part: 3, number: 44, groupStart: 44, groupEnd: 46 });
  assert.deepEqual(examOf(item('toeic-s06-t2-pt4-q076')), { set: 6, test: 2, part: 4, number: 76, groupStart: 74, groupEnd: 76 });
  assert.equal(examOf(item('x')), undefined);
  assert.equal(examOf(item('x', { exam: { set: 6, test: 1, part: 9, number: 2 } })), undefined);
});

test('the day in file names is the local day, also shortly after midnight', () => {
  assert.equal(dayKey(new Date(2026, 0, 5, 0, 30)), '2026-01-05');
});
