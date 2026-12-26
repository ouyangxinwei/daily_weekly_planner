// Repository records: checks, changes, import, filters and statistics. No page and no network.
import { nameOf, textError, valuesOf } from './repository-text.js';

const FILE_TYPE = 'oooo.repository-management';
const MAX_RECORDS = 1000;
const PRIORITY_ORDER = ['高', '中', '低'];

const text = value => String(value ?? '').trim();
const known = (kind, value, fallback) => (valuesOf(kind).includes(value) ? value : fallback);
export const now = () => new Date().toISOString();
const sameUrl = (a, b) => a.url.toLowerCase() === b.url.toLowerCase();
export const sameList = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// A list of words, or a text with the words separated by commas, semicolons or lines.
export function wordList(value) {
  return (Array.isArray(value) ? value : text(value).split(/[,，;；\n]/)).map(text).filter(Boolean);
}

// ---------- One record ----------
// 'https://github.com/owner/name.git?x' -> 'https://github.com/owner/name'
export function normalizeUrl(value) {
  let url;
  try { url = new URL(text(value)); } catch { throw textError('errUrl'); }
  const [owner, repository] = url.pathname.split('/').filter(Boolean);
  const name = (repository || '').replace(/\.git$/i, '');
  if (url.protocol !== 'https:' || url.hostname !== 'github.com' || !name) throw textError('errUrl');
  return 'https://github.com/' + owner + '/' + name;
}

// The record as it is saved, with the names of old files (default_branch, tech_stack) replaced.
export function normalizeRepo(input, stamp = now()) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw textError('errFile');
  const name = text(input.name);
  if (!name) throw textError('errName');
  const url = normalizeUrl(input.url);
  return {
    id: text(input.id) || url.replace('https://github.com/', 'github:'),
    name,
    url,
    defaultBranch: text(input.defaultBranch || input.default_branch),
    category: text(input.category) || '待分类',
    techStack: wordList(input.techStack || input.tech_stack),
    status: known('status', input.status, '待整理'),
    priority: known('priority', input.priority, '中'),
    tags: [...new Set(wordList(input.tags))],
    notes: text(input.notes),
    createdAt: String(input.createdAt || stamp),
    updatedAt: String(input.updatedAt || stamp)
  };
}

// The cloud refuses the whole list when one record breaks these limits, without saying which one.
function checkLimits(item) {
  const limits = { id: 200, name: 120, defaultBranch: 120, category: 80, notes: 5000 };
  if (Object.entries(limits).some(([field, limit]) => item[field].length > limit)) throw textError('errLength');
  if ([item.techStack, item.tags].some(words => words.length > 30 || words.some(word => word.length > 80))) throw textError('errWords');
  if ([item.createdAt, item.updatedAt].some(time => Number.isNaN(Date.parse(time)))) throw textError('errTime');
  return item;
}

// ---------- The whole list ----------
// Returns a function that passes records on, and throws when an id or address comes a second time.
function uniqueOnly() {
  const ids = new Set(), urls = new Set();
  return item => {
    const url = item.url.toLowerCase();
    if (ids.has(item.id) || urls.has(url)) throw textError('errRepeated');
    ids.add(item.id);
    urls.add(url);
    return item;
  };
}

// data: the answer of the cloud. null means that nothing has been saved yet.
export function readCloudData(data) {
  if (data === null) return [];
  if (!Array.isArray(data?.repositories)) throw textError('errAnswer');
  const unique = uniqueOnly();
  return data.repositories.map(item => unique(normalizeRepo(item)));
}

// form: the values typed for the record `id`. before: the same values when the form was opened.
// opened: the record at that time, or null for a new one.
// Only what the user changed is put into the newest list; changes made elsewhere are kept.
export function saveForm(records, { id, form, before, opened }, stamp = now()) {
  const current = records.find(item => item.id === id);
  const base = current || opened; // deleted elsewhere: it is saved again, so nothing typed is lost
  const changes = opened ? Object.fromEntries(Object.entries(form).filter(([field, value]) => value !== before[field])) : form;
  const item = checkLimits(normalizeRepo({ ...base, ...changes, id, createdAt: base?.createdAt || stamp, updatedAt: stamp }));
  const same = records.find(other => other.id !== id && sameUrl(other, item));
  if (same) throw textError('errSameUrl', { name: same.name });
  if (current) return records.map(other => (other === current ? item : other));
  if (records.length >= MAX_RECORDS) throw textError('errTooMany');
  return [...records, item];
}

// ---------- Files ----------
export const toFile = records => ({ type: FILE_TYPE, version: 1, exportedAt: now(), repositories: records });

// Returns the records of a file, or throws when a single one is invalid.
export function parseFile(content) {
  let file = null;
  try { file = JSON.parse(content); } catch { /* reported below */ }
  if (file?.type !== FILE_TYPE || file.version !== 1 || !Array.isArray(file.repositories) || file.repositories.length > MAX_RECORDS) throw textError('errFile');
  const unique = uniqueOnly();
  return file.repositories.map((entry, index) => {
    try { return unique(checkLimits(normalizeRepo(entry))); } catch (reason) { throw textError('errRecord', { n: index + 1, reason }); }
  });
}

const contentOf = ({ id, createdAt, updatedAt, ...content }) => content;

// Merges the records of a file into the list. Nothing is removed.
// Returns the new list and the names of the records that are added, updated and skipped.
export function mergeImport(records, incoming, stamp = now()) {
  const next = [...records], added = [], updated = [], skipped = [];
  const idsInFile = new Set(incoming.map(item => item.id));
  // The id decides. The address is only used for records that the file does not contain under their own id.
  const positionOf = item => {
    const sameId = records.findIndex(record => record.id === item.id);
    return sameId >= 0 ? sameId : records.findIndex(record => sameUrl(record, item) && !idsInFile.has(record.id));
  };
  for (const item of incoming) {
    const position = positionOf(item), record = records[position];
    if (!record) {
      next.push(item);
      added.push(item.name);
    } else if (sameList(contentOf(record), contentOf(item))) {
      skipped.push(item.name);
    } else {
      next[position] = { ...item, id: record.id, createdAt: record.createdAt, updatedAt: stamp };
      updated.push(item.name);
    }
  }
  checkMerged(next);
  return { next, added, updated, skipped };
}
function checkMerged(items) {
  if (items.length > MAX_RECORDS) throw textError('errTooMany');
  const byUrl = new Map();
  for (const item of items) {
    const url = item.url.toLowerCase(), other = byUrl.get(url);
    if (other) throw textError('errConflict', { first: other.name, second: item.name });
    byUrl.set(url, item);
  }
}
export const sameMerge = (a, b) => ['added', 'updated', 'skipped'].every(part => sameList(a[part], b[part]));

// ---------- List on the page ----------
// The words that a search looks through: the saved ones, and those shown in the language of the page.
function searchText(item) {
  return [
    item.name, item.url, item.defaultBranch, item.notes, ...item.techStack,
    item.category, nameOf('category', item.category), item.status, nameOf('status', item.status),
    item.priority, nameOf('priority', item.priority), ...item.tags, ...item.tags.map(tag => nameOf('tag', tag))
  ].join(' ').toLowerCase();
}

// An empty filter shows everything. High priority comes first, then the name decides.
export function visibleRecords(records, { search = '', category = '', status = '', tag = '' } = {}) {
  const query = search.trim().toLowerCase();
  return records
    .filter(item => (!category || item.category === category) && (!status || item.status === status) && (!tag || item.tags.includes(tag)))
    .filter(item => !query || searchText(item).includes(query))
    .sort((a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) || a.name.localeCompare(b.name));
}

export function statistics(records) {
  const count = test => records.filter(test).length;
  return {
    total: records.length,
    active: count(item => item.status === '进行中'),
    paused: count(item => item.status === '已暂停'),
    done: count(item => item.status === '已完成'),
    unfinished: count(item => item.status === '未完成' || item.tags.includes('未完成'))
  };
}

const sorted = values => [...new Set(values)].sort();
export const categoriesOf = records => sorted(records.map(item => item.category));
export const tagsOf = records => sorted(records.flatMap(item => item.tags));
