// Checking, merging, filtering and sorting repositories, without a page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  categoriesOf, mergeImport, normalizeRepo, normalizeUrl, parseFile, readCloudData, sameMerge, saveForm, statistics, tagsOf, toFile, visibleRecords, wordList
} from '../../src/repository-management/repository-model.js';
import { followLanguage, nameOf, setI18n, show, valueFromName, valuesOf } from '../../src/repository-management/repository-text.js';

const OLD = '2025-01-02T03:04:05.678Z', STAMP = '2026-12-01T00:00:00.000Z', NOW = '2026-12-26T00:00:00.000Z';
const repo = (name, fields) => ({
  id: 'id-' + name, name, url: 'https://github.com/test/' + name, defaultBranch: '', category: '待分类', techStack: [], status: '待整理', priority: '中',
  tags: [], notes: '', createdAt: OLD, updatedAt: STAMP, ...fields
});
const many = count => Array.from({ length: count }, (_, index) => repo('R' + index));
const error = key => found => found.key === key;
const names = records => records.map(item => item.name);
const read = records => parseFile(JSON.stringify(toFile(records)));

test('addresses are reduced to owner and name', () => {
  for (const url of ['https://github.com/Me/App', ' https://GITHUB.com/Me/App.git ', 'https://github.com/Me/App/tree/main?x=1#y', 'https://user:secret@github.com/Me/App/']) {
    assert.equal(normalizeUrl(url), 'https://github.com/Me/App', url);
  }
});

test('other addresses are refused with a text that can be translated', () => {
  for (const url of ['', null, undefined, 'x', 'github.com/a/b', 'http://github.com/a/b', 'https://github.com/a', 'https://github.com/a/.git', 'https://gist.github.com/a/b', 'https://github.com.example/a/b', 'javascript:alert(1)']) {
    assert.throws(() => normalizeUrl(url), error('errUrl'), String(url));
  }
});

test('words are separated by commas, semicolons and lines', () => {
  assert.deepEqual(wordList(' a, b，c;d；e\n f ,,'), ['a', 'b', 'c', 'd', 'e', 'f']);
  assert.deepEqual(wordList(['a, b', ' ', ' c ']), ['a, b', 'c']);
  assert.deepEqual(wordList(undefined), []);
});

test('a record gets default values, and unknown fields are dropped', () => {
  assert.deepEqual(normalizeRepo({ name: ' N ', url: 'https://github.com/me/n', status: 'x', priority: 1, tags: 'a,a', extra: 1 }, NOW),
    repo('N', { id: 'github:me/n', url: 'https://github.com/me/n', tags: ['a'], createdAt: NOW, updatedAt: NOW }));
  assert.throws(() => normalizeRepo({ url: 'https://github.com/me/n' }), error('errName'));
  for (const value of [null, 'x', []]) assert.throws(() => normalizeRepo(value), error('errFile'));
});

test('the answer of the cloud: null is an empty list, everything else needs a valid list', () => {
  assert.deepEqual(readCloudData(null), []);
  assert.deepEqual(readCloudData({ repositories: [repo('A')], updated_at: NOW }), [repo('A')]);
  for (const data of [undefined, {}, [], 'x', { repositories: {} }, { repositories: [null] }, { repositories: [repo('A'), repo('A')] }]) assert.throws(() => readCloudData(data));
});

test('a file that was exported is read without a change', () => {
  const records = [repo('A', { tags: ['x, y'], techStack: ['JS', 'JS'], notes: 'L1\nL2' }), repo('B')];
  assert.deepEqual(read(records), records);
  assert.equal(read(many(1000)).length, 1000);
  assert.throws(() => read(many(1001)), error('errFile'));
});

test('limits of the cloud are checked for every record of a file, and the record is named by its number', () => {
  const cases = {
    errLength: [{ name: 'x'.repeat(121) }, { category: 'x'.repeat(81) }, { notes: 'x'.repeat(5001) }, { defaultBranch: 'x'.repeat(121) }, { id: 'x'.repeat(201) }],
    errWords: [{ tags: many(31).map(item => item.name) }, { techStack: ['x'.repeat(81)] }],
    errTime: [{ createdAt: 'yesterday' }, { updatedAt: 1700000000000 }],
    errRepeated: [{ id: 'id-A' }, { url: 'https://github.com/TEST/a' }]
  };
  for (const [key, list] of Object.entries(cases)) {
    for (const fields of list) assert.throws(() => read([repo('A'), repo('B', fields)]), found => found.key === 'errRecord' && found.vars.n === 2 && found.vars.reason.key === key, JSON.stringify(fields).slice(0, 60));
  }
  const longest = repo('A', { name: 'x'.repeat(120), category: 'x'.repeat(80), notes: 'x'.repeat(5000), tags: many(30).map(item => item.name), techStack: ['x'.repeat(80)] });
  assert.deepEqual(read([longest]), [longest]);
});

test('import: added, updated and skipped; id and creation time are kept; nothing is removed', () => {
  const records = [repo('MINE'), repo('BY-ID'), repo('BY-URL'), repo('SAME')], before = structuredClone(records);
  const merge = mergeImport(records, [
    repo('X', { id: 'id-BY-ID', createdAt: NOW }), repo('Y', { id: 'y', url: 'https://github.com/TEST/by-url', createdAt: NOW }), repo('SAME', { createdAt: NOW, updatedAt: NOW }), repo('NEW')
  ], NOW);
  assert.deepEqual([merge.added, merge.updated, merge.skipped], [['NEW'], ['X', 'Y'], ['SAME']]);
  assert.deepEqual(merge.next, [
    repo('MINE'), repo('X', { id: 'id-BY-ID', updatedAt: NOW }), repo('Y', { id: 'id-BY-URL', url: 'https://github.com/TEST/by-url', updatedAt: NOW }), repo('SAME'), repo('NEW')
  ]);
  assert.deepEqual(records, before, 'the list itself is not changed');
});

test('import: the order of the file does not matter when an address moved to another record', () => {
  const file = [repo('OTHER', { url: repo('A').url }), repo('MOVED', { id: 'id-A' })];
  for (const incoming of [file, [...file].reverse()]) {
    const { next } = mergeImport([repo('A')], incoming, NOW);
    assert.deepEqual(next.map(item => [item.id, item.name]), [['id-A', 'MOVED'], ['id-OTHER', 'OTHER']]);
  }
  const swapped = [repo('A', { url: repo('B').url }), repo('B', { url: repo('A').url })];
  assert.deepEqual(mergeImport([repo('A'), repo('B')], swapped, NOW).updated, ['A', 'B']);
});

test('import: two records with the same address or more than 1000 records are refused', () => {
  assert.throws(() => mergeImport([repo('A'), repo('B')], [repo('A', { url: 'https://github.com/TEST/b' })]), error('errConflict'));
  assert.throws(() => mergeImport(many(1000), [repo('NEW')]), error('errTooMany'));
  assert.equal(mergeImport(many(1000), [repo('R1', { notes: 'N' })]).next.length, 1000);
});

test('two merges are the same when they have the same names', () => {
  const merge = mergeImport([repo('A')], [repo('B')]);
  assert.ok(sameMerge(merge, mergeImport([repo('A'), repo('C')], [repo('B')])));
  assert.ok(!sameMerge(merge, mergeImport([repo('B', { notes: 'N' })], [repo('B')])));
});

test('the form: only what was changed is put into the newest list', () => {
  const opened = repo('A', { tags: ['x, y'], notes: 'OLD' });
  const before = { name: 'A', tags: 'x, y', notes: 'OLD', status: '待整理' }, form = { ...before, notes: 'TYPED' };
  const entry = { id: 'id-A', opened, before, form };
  const newest = [repo('B'), { ...opened, status: '已完成', notes: 'THERE' }];
  assert.deepEqual(saveForm(newest, entry, NOW), [repo('B'), { ...opened, status: '已完成', notes: 'TYPED', updatedAt: NOW }]);
  assert.deepEqual(saveForm([repo('B')], entry, NOW), [repo('B'), { ...opened, notes: 'TYPED', updatedAt: NOW }], 'deleted elsewhere');
});

test('the form: a new record, the same address and a full list', () => {
  const form = { name: 'NEW', url: 'https://github.com/test/new' }, entry = { id: 'n', opened: null, before: form, form };
  const once = saveForm([repo('A')], entry, NOW);
  assert.deepEqual(once[1], repo('NEW', { id: 'n', url: form.url, createdAt: NOW, updatedAt: NOW }));
  assert.equal(saveForm(once, entry, NOW).length, 2, 'saved again after a lost answer');
  assert.throws(() => saveForm([repo('A')], { ...entry, form: { ...form, url: 'https://github.com/TEST/a' } }), found => found.key === 'errSameUrl' && found.vars.name === 'A');
  assert.throws(() => saveForm(many(1000), entry), error('errTooMany'));
});

test('search, filters, order and statistics', () => {
  const records = [
    repo('low', { priority: '低', status: '已完成', category: 'C' }), repo('b', { status: '进行中', tags: ['T'] }), repo('a', { status: '已暂停', tags: ['T', '未完成'], techStack: ['Rust'] }),
    repo('high', { priority: '高', status: '未完成', tags: ['未完成'] })
  ];
  const shown = filter => names(visibleRecords(records, filter));
  assert.deepEqual(shown(), ['high', 'a', 'b', 'low']);
  assert.deepEqual([shown({ search: ' RUST ' }), shown({ category: 'C' }), shown({ status: '进行中', tag: 'T' }), shown({ search: 'rust', tag: 'T', status: '已完成' })], [['a'], ['low'], ['b'], []]);
  assert.deepEqual(statistics(records), { total: 4, active: 1, paused: 1, done: 1, unfinished: 2 });
  assert.deepEqual([categoriesOf(records), tagsOf(records)], [['C', '待分类'], ['T', '未完成']]);
  assert.deepEqual(names(records), ['low', 'b', 'a', 'high'], 'the list itself keeps its order');
});

test('built-in names can be read back in every language; names of the user stay the same', () => {
  let language = 'zh';
  setI18n({ getLanguage: () => language });
  for (language of ['zh', 'en', 'ja']) {
    followLanguage();
    for (const kind of ['category', 'tag', 'status', 'priority']) {
      const shown = valuesOf(kind).map(value => nameOf(kind, value));
      assert.equal(new Set(shown).size, shown.length, 'names of ' + kind + ' in ' + language);
      assert.deepEqual(shown.map(name => valueFromName(kind, name)), valuesOf(kind));
      for (const own of ['工作', 'Work', 'constructor']) assert.deepEqual([nameOf(kind, own), valueFromName(kind, own)], [own, own]);
    }
  }
  language = 'en';
  followLanguage();
  assert.match(show({ key: 'errRecord', vars: { n: 2, reason: { key: 'errName' } } }), /^Entry 2 .*Repository name is required\.$/);
});
