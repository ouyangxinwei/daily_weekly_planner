// Reading, checking, merging, filtering and sorting tools, without a page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allCategories, mergeData, normalizeData, parseBackup, safeUrl, seedData, toBackup, visibleTools } from '../../src/ai-management/ai-data.js';

const STAMP = '2026-12-01T00:00:00.000Z';
const tool = (name, fields) => ({
  id: name, shortName: name, fullName: '', url: 'https://x.example/', primaryFunction: '', category: '其他', voiceSupport: 'pending', note: '',
  rating: null, visible: true, clickCount: 0, lastClickedAt: null, createdAt: STAMP, updatedAt: STAMP, ...fields
});
const library = (tools, fields) => ({ schemaVersion: 2, updatedAt: STAMP, categories: ['其他'], tools, ...fields });
const read = data => parseBackup(JSON.stringify(data));
const all = { q: '', category: '', rating: '', sort: 'name', ratingDirection: -1, hidden: false };
const names = (tools, filter) => visibleTools(library(tools), { ...all, ...filter }).map(entry => entry.shortName);

test('only web addresses are accepted', () => {
  assert.equal(safeUrl('https://A.example'), 'https://a.example/');
  assert.equal(safeUrl('http://a.example/x?y=1'), 'http://a.example/x?y=1');
  for (const value of ['', 'a.example', 'ftp://a.example/', 'javascript:alert(1)', 'data:text/html,x', null, undefined]) assert.equal(safeUrl(value), '', String(value));
});

test('the ten first tools are valid data', () => {
  const data = seedData();
  assert.equal(new Set(data.tools.map(entry => entry.id)).size, 10);
  assert.deepEqual(normalizeData(data), data);
  assert.deepEqual(read(data).tools, data.tools);
});

test('version 1 keeps the tools and drops the accounts', () => {
  const { rating, ...old } = tool('A', { clickCount: 3, extra: 'keep' });
  const data = normalizeData({ schemaVersion: 1, updatedAt: STAMP, categories: ['X'], tools: [old, { ...old, id: 'B', rating: 4 }, { ...old, id: 'C', rating: 9 }], accounts: [{}] });
  assert.deepEqual(data, library([{ ...old, rating: null }, { ...old, id: 'B', rating: 4 }, { ...old, id: 'C', rating: null }], { categories: ['X'] }));
});

test('data that is not understood is refused, not repaired', () => {
  for (const data of [
    null, [], {}, 'x', library([], { schemaVersion: 3 }), library([], { schemaVersion: '2' }), library([], { categories: undefined }), library({}), library([null]), library([{}]),
    library([tool('A', { rating: undefined })]), library([tool('A', { rating: 0 })]), library([tool('A', { rating: 2.5 })]), library([tool('A', { rating: '3' })]),
    library([tool('A', { shortName: 5 })]), library([tool('A', { url: null })]), library([tool('A', { id: null })])
  ]) assert.throws(() => normalizeData(data), undefined, JSON.stringify(data));
});

test('times become ISO texts and number ids become texts', () => {
  const time = Date.parse('2026-12-09T00:00:00Z');
  const [entry] = normalizeData(library([tool('A', { id: 5, lastClickedAt: time, createdAt: '2026-12-09T09:00:00+09:00', updatedAt: '2026-12-09T00:00:00Z' })])).tools;
  assert.deepEqual([entry.id, entry.lastClickedAt, entry.createdAt, entry.updatedAt], ['5', ...Array(3).fill('2026-12-09T00:00:00.000Z')]);
  for (const value of ['yesterday', '', 0, {}, true, undefined]) assert.equal(normalizeData(library([tool('A', { lastClickedAt: value })])).tools[0].lastClickedAt, null, String(value));
  assert.equal(normalizeData(library([], { updatedAt: time })).updatedAt, '2026-12-09T00:00:00.000Z');
});

test('a backup can be read again without any change', () => {
  const data = library([
    tool('A', { fullName: 'F', primaryFunction: 'P', category: 'x'.repeat(200), voiceSupport: 'yes', note: ' n\n ', rating: 5, visible: false, clickCount: 7, lastClickedAt: STAMP }), tool('B')
  ], { categories: ['其他', 'x'.repeat(200)] });
  assert.deepEqual(read(toBackup(data)), data);
  assert.deepEqual(read(data), data, 'also without the outer part');
});

test('missing optional fields of a file get their normal values', () => {
  const [entry] = read(library([{ id: 'A', shortName: ' A ', url: 'https://a.example', rating: null }])).tools;
  assert.deepEqual({ ...entry, createdAt: '', updatedAt: '' }, tool('A', { url: 'https://a.example/', createdAt: '', updatedAt: '' }));
  assert.ok(Date.now() - Date.parse(entry.createdAt) < 5000);
});

test('one wrong tool refuses the whole file', () => {
  for (const wrong of [
    { id: 'GOOD' }, { id: '' }, { id: ' ' }, { shortName: ' ' }, { url: 'x' }, { url: 'ftp://x.example/' }, { clickCount: 1.5 }, { clickCount: -1 }, { clickCount: '1' }, { voiceSupport: 'maybe' }, { rating: 6 }
  ]) assert.throws(() => read(library([tool('GOOD'), tool('A', wrong)])), undefined, JSON.stringify(wrong));
  assert.throws(() => read(library([tool('A', { id: 5 }), tool('B', { id: '5' })])), undefined, 'the same id as a number and as a text');
  for (const categories of [[' '], [5], [null]]) assert.throws(() => read(library([], { categories })));
  for (const outer of [{ format: 'x' }, { formatVersion: 2 }]) assert.throws(() => read({ ...toBackup(library([])), ...outer }));
  for (const text of ['', '{', 'null', '5', '"x"', '[]']) assert.throws(() => parseBackup(text), undefined, text);
});

test('merging replaces the same ids, adds new ones and keeps the rest', () => {
  const data = library([tool('MINE'), tool('BOTH', { rating: 5, note: 'LOCAL' })]);
  mergeData(data, library([tool('NEW'), tool('BOTH', { rating: 1 })], { categories: ['X', '其他'] }));
  assert.deepEqual(data, library([tool('MINE'), tool('BOTH', { rating: 1 }), tool('NEW')], { categories: ['其他', 'X'] }));
});

test('categories of tools and of the list, each once', () => {
  assert.deepEqual(allCategories(library([tool('A', { category: 'Y' }), tool('B'), tool('C', { category: '' })], { categories: ['X', '其他'] })), ['X', '其他', 'Y']);
});

test('filters: hidden, search, category and rating', () => {
  const tools = [tool('A', { visible: false }), tool('B', { note: 'Some TEXT', rating: 3 }), tool('C', { category: 'text', rating: 5 }), tool('D', { url: 'https://text.example/' })];
  assert.deepEqual(names(tools), ['B', 'C', 'D']);
  assert.deepEqual(names(tools, { hidden: true }), ['A', 'B', 'C', 'D']);
  assert.deepEqual(names(tools, { q: ' Text ' }), ['B', 'C']);
  assert.deepEqual(names(tools, { q: 'text', category: 'text' }), ['C']);
  assert.deepEqual(names(tools, { rating: '3' }), ['B']);
  assert.deepEqual(names(tools, { rating: 'unrated' }), ['D']);
});

test('sorting: unrated tools are last in both directions, and the data keeps its order', () => {
  const tools = [
    tool('d'), tool('C', { rating: 3, clickCount: 2 }), tool('a', { rating: 3, clickCount: 10 }), tool('E', { rating: 5, lastClickedAt: '2026-12-02T00:00:00.000Z' }),
    tool('b', { rating: 1, lastClickedAt: '2026-12-03T00:00:00.000Z' }), tool('F')
  ];
  assert.deepEqual(names(tools), ['a', 'b', 'C', 'd', 'E', 'F']);
  assert.deepEqual(names(tools, { sort: 'rating' }), ['E', 'a', 'C', 'b', 'd', 'F']);
  assert.deepEqual(names(tools, { sort: 'rating', ratingDirection: 1 }), ['b', 'a', 'C', 'E', 'd', 'F']);
  assert.deepEqual(names(tools, { sort: 'clicks' }).slice(0, 2), ['a', 'C']);
  assert.deepEqual(names(tools, { sort: 'recent' }).slice(0, 2), ['b', 'E']);
  assert.equal(tools[0].shortName, 'd');
});
