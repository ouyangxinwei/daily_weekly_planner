// Study data and page actions shared by the Language Learning tests.
import { openApp } from '../shared/app.js';

export { catchFiles, openAgain as openSecondPage, stopSaving } from '../shared/app.js';

export const ROOT = '#language-workspace-root';
export const KEY = 'personal-language-study-workspace:v1';
export const BACKUP_KEY = KEY + ':pre-v2-backup';

let clock = Date.parse('2026-12-01T00:00:00.000Z');
// Each time is one minute later than the time before.
const nextTime = () => new Date(clock += 60000).toISOString();

export function item(title, fields) {
  const time = nextTime();
  return {
    id: 'id-' + title, title, language: '英语', type: 'vocabulary', category: '未分类', unit: '', level: '', prompt: '', answer: '',
    options: [], notes: '', status: 'not_started', lastStudiedAt: null, createdAt: time, updatedAt: time, ...fields
  };
}
export const record = (title, fields) =>
  ({ id: 'record-' + clock, itemId: 'id-' + title, title, language: '英语', type: 'vocabulary', action: 'start', status: 'learning', at: nextTime(), ...fields });
export function note(text, title, fields) {
  const time = nextTime();
  return { id: 'note-' + text, itemId: 'id-' + title, text, createdAt: time, updatedAt: time, ...fields };
}
export const workspace = (items = [], fields) =>
  ({ schemaVersion: 2, items, records: [], notes: [], settings: { activeTab: 'content' }, ...fields });
export const backup = (items, fields) => JSON.stringify({ ...workspace(items, fields), moduleType: 'language-workspace' });

// data: the saved study data, as an object or as the exact stored text. storage: other saved keys.
export async function openLanguage(data, { storage = {}, ...options } = {}) {
  const text = typeof data === 'string' ? data : JSON.stringify(data);
  const app = await openApp({ ...options, storage: { ...storage, ...(data ? { [KEY]: text } : {}) } });
  await app.click('#workspace-language');
  return app;
}

export const saved = () => JSON.parse(localStorage.getItem(KEY));
export const savedItem = title => saved().items.find(entry => entry.title === title);
export const titles = app => app.$$(ROOT + ' .lw-item h4').map(title => title.textContent);
export const card = (app, title) => app.$$(ROOT + ' .lw-item').find(entry => entry.querySelector('h4').textContent === title);
export const toast = app => app.$('#lw-toast').textContent;
export const showTab = (app, tab) => app.click('[data-act="tab"][data-tab="' + tab + '"]');

// Presses the button with this label inside a selector or an element.
export async function press(app, container, label) {
  const element = typeof container === 'string' ? app.$(container) : container;
  const button = [...element.querySelectorAll('button')].find(entry => entry.textContent.includes(label));
  if (!button) throw new Error('No button "' + label + '"');
  await app.click(button);
}
export const openItem = (app, title) => press(app, card(app, title), '学习');
export function fillIn(app, values) {
  Object.entries(values).forEach(([id, value]) => { app.$('#' + id).value = value; });
}

export const importFile = (app, content) => app.chooseFile(app.$('#lw-import-file'), 'backup.json', content);
