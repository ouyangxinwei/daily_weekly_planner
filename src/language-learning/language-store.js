// Local storage and study records. Unreadable data is never overwritten: the module opens read-only.
import { ACTIONS, fresh, SCHEMA, stamp, uid, upgrade } from './language-model.js';
import { state } from './language-state.js';
import { toast } from './language-dom.js';

export const KEY = 'personal-language-study-workspace:v1';
export const BACKUP_KEY = KEY + ':pre-v2-backup';

let reportError = () => {};
export function setReportError(handler) { reportError = handler; }

let lastRaw = null;   // the stored text this page last read or wrote

export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { state.readOnly = true; reportError(e, 'load'); return; }
  if (!raw) { state.data = fresh(); return; }
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
  lastRaw = raw;
  const upgraded = upgrade(parsed);
  if (!upgraded) {
    state.readOnly = true;
    reportError(new Error('Stored language data could not be read; kept read-only'), 'load');
    state.rawUnreadable = raw;
    state.data = fresh();
    return;
  }
  state.data = upgraded;
  if (parsed.schemaVersion === 1) {
    try {
      if (localStorage.getItem(BACKUP_KEY) === null) localStorage.setItem(BACKUP_KEY, raw);
      write();
    } catch (e) {
      // 写入失败：按只读方式使用迁移后的内存数据，原数据未修改
      state.readOnly = true;
      reportError(e, 'migrate');
    }
  }
}

// Another page may have saved since this one last read or wrote the data. Take over that version
// before acting, so that saving here never overwrites it. This also ends the read-only state when the
// other page has restored the data. Returns true when the data changed.
export function syncFromStorage() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { return false; }
  if (raw === null || raw === lastRaw) return false;
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
  lastRaw = raw;
  const latest = parsed?.schemaVersion === SCHEMA ? upgrade(parsed) : null;
  if (!latest) {
    state.readOnly = true;
    state.rawUnreadable = raw;
    reportError(new Error('Language data saved by another page could not be read; kept read-only'), 'load');
    return true;
  }
  state.data = latest;
  state.readOnly = false;
  state.rawUnreadable = null;
  return true;
}

function write() {
  const text = JSON.stringify(state.data);
  localStorage.setItem(KEY, text);
  lastRaw = text;
}

export function save() {
  if (state.readOnly) { toast('当前为只读模式，更改未保存。请先在「数据管理」导出原始数据。'); return false; }
  try { write(); return true; }
  catch (e) { reportError(e, 'save'); toast('保存失败：请检查浏览器存储空间。'); return false; }
}

export const items = () => state.data.items;
export const findItem = id => state.data.items.find(x => x.id === id);

export function act(item, action, silent) {
  const [, status] = ACTIONS[action];
  const prev = { status: item.status, lastStudiedAt: item.lastStudiedAt };
  const at = stamp();
  item.status = status;
  item.lastStudiedAt = at;
  const record = { id: uid(), itemId: item.id, title: item.title, language: item.language, type: item.type, action, status, at };
  state.data.records.push(record);
  if (!save()) {
    item.status = prev.status; item.lastStudiedAt = prev.lastStudiedAt;
    state.data.records.pop();
    return false;
  }
  if (!silent) toast('已记录：' + ACTIONS[action][0]);
  return true;
}

// 首次打开未学习的内容时自动进入「学习中」
export function ensureStarted(item) {
  if (item && item.status === 'not_started' && !state.readOnly) act(item, 'start', true);
}

// 练习中心：保持当前题目；没有时从未掌握的内容中抽取一题，需要复习的优先
export function drawQuestion() {
  const pool = items().filter(x => x.status !== 'mastered');
  if (pool.some(x => x.id === state.quizId)) return;
  const review = pool.filter(x => x.status === 'review');
  const from = review.length ? review : pool;
  const item = from[Math.floor(Math.random() * from.length)];
  state.quizId = item?.id || null;
  state.reveal = false;
  ensureStarted(item);
}

export function hasMigrationBackup() {
  try { return localStorage.getItem(BACKUP_KEY) !== null; } catch (e) { return false; }
}
