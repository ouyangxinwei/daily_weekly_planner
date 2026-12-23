// Local storage and study records. Unreadable data is never overwritten: the module opens read-only.
import { ACTIONS, fresh, stamp, uid, upgrade } from './language-model.js';
import { state } from './language-state.js';
import { toast } from './language-dom.js';

export const KEY = 'personal-language-study-workspace:v1';
export const BACKUP_KEY = KEY + ':pre-v2-backup';

let reportError = () => {};
export function setReportError(handler) { reportError = handler; }

export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { state.readOnly = true; reportError(e, 'load'); return; }
  if (!raw) { state.data = fresh(); return; }
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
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
    if (upgraded.items.length !== parsed.items.length || upgraded.records.length !== parsed.records.length) {
      state.readOnly = true; state.rawUnreadable = raw; state.data = fresh(); return;
    }
    try {
      if (localStorage.getItem(BACKUP_KEY) === null) localStorage.setItem(BACKUP_KEY, raw);
      localStorage.setItem(KEY, JSON.stringify(state.data));
    } catch (e) {
      // 写入失败：按只读方式使用迁移后的内存数据，原数据未修改
      state.readOnly = true;
      reportError(e, 'migrate');
    }
  }
}

export function save() {
  if (state.readOnly) { toast('当前为只读模式，更改未保存。请先在「数据管理」导出原始数据。'); return false; }
  try { localStorage.setItem(KEY, JSON.stringify(state.data)); return true; }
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

export function hasMigrationBackup() {
  try { return localStorage.getItem(BACKUP_KEY) !== null; } catch (e) { return false; }
}
