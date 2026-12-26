import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, parseDate, weekStart } from '../../src/diary/diary-date.js';
import { checkEntry, isEntry, mergeEdit, parseTags, sameEntry } from '../../src/diary/diary-rules.js';

const mondayOf = value => weekStart(parseDate(value));

test('a week starts on Monday, also for a Sunday', () => {
  assert.equal(mondayOf('2026-12-21'), '2026-12-21');
  assert.equal(mondayOf('2026-12-27'), '2026-12-21');
  assert.equal(mondayOf('2026-12-28'), '2026-12-28');
});

test('weeks and days across a year, a month and a leap day', () => {
  assert.equal(mondayOf('2025-01-01'), '2024-12-30');
  assert.equal(addDays('2024-12-30', 6), '2025-01-05');
  assert.equal(addDays('2024-02-28', 1), '2024-02-29');
  assert.equal(addDays('2025-02-28', 1), '2025-03-01');
  assert.equal(addDays('2025-03-03', -7), '2025-02-24');
});

const form = fields => ({ date: '2026-12-01', title: 'T', category: 'other', tags: '', duration_min: '', content: '', ...fields });
const wrongField = fields => checkEntry(form(fields), '2026-12-26').field;

test('the title is required and at most 200 characters', () => {
  assert.equal(wrongField({ title: '  ' }), 'title');
  assert.equal(wrongField({ title: 'a'.repeat(201) }), 'title');
  assert.equal(wrongField({ title: 'a'.repeat(200) }), undefined);
});

test('details are at most 10000 characters', () => {
  assert.equal(wrongField({ content: 'a'.repeat(10001) }), 'content');
  assert.equal(wrongField({ content: 'a'.repeat(10000) }), undefined);
});

test('the duration is empty or a whole number from 0 to 1440', () => {
  for (const value of ['-1', '1441', '1.5', 'abc']) assert.equal(wrongField({ duration_min: value }), 'duration_min', value);
  for (const [value, saved] of [['', null], ['0', 0], ['1440', 1440]]) {
    assert.equal(checkEntry(form({ duration_min: value })).entry.duration_min, saved);
  }
});

test('tags are split at commas and spaces, counted once, at most 5', () => {
  assert.deepEqual(parseTags(' a，b,c  a '), ['a', 'b', 'c']);
  assert.equal(wrongField({ tags: 'a b c d e a' }), undefined);
  assert.equal(wrongField({ tags: 'a b c d e f' }), 'tags');
});

test('the title is trimmed, an empty date means today', () => {
  const { entry } = checkEntry(form({ date: '', title: ' T ' }), '2026-12-26');
  assert.deepEqual([entry.date, entry.title], ['2026-12-26', 'T']);
});

test('only rows that can be shown are entries', () => {
  const row = { id: '1', date: '2026-12-01', title: 'T', tags: [] };
  assert.ok(isEntry(row));
  for (const wrong of [null, {}, { ...row, id: 1 }, { ...row, date: 'x' }, { ...row, tags: 'a' }]) assert.ok(!isEntry(wrong));
});

const base = { date: '2026-12-01', title: 'A', category: 'life', tags: ['a', 'b'], duration_min: null, content: 'x\r\ny' };

test('the order of tags and the kind of line break do not make two entries different', () => {
  assert.ok(sameEntry(base, { ...base, tags: ['b', 'a'], content: 'x\ny' }));
  assert.ok(!sameEntry(base, { ...base, duration_min: 0 }));
});

test('changes of different fields are both kept', () => {
  const merged = mergeEdit(base, { ...base, content: 'x\ny', title: 'mine' }, { ...base, category: 'tech' });
  assert.deepEqual([merged.entry.title, merged.entry.category, merged.entry.content, merged.conflict], ['mine', 'tech', 'x\r\ny', false]);
});

test('one field changed in both places is a conflict, unless both made the same change', () => {
  assert.ok(mergeEdit(base, { ...base, title: 'mine' }, { ...base, title: 'theirs' }).conflict);
  assert.ok(!mergeEdit(base, { ...base, title: 'both' }, { ...base, title: 'both' }).conflict);
});
