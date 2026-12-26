// Study data and page actions shared by the Language Learning tests.
import { openApp, until, wait } from '../shared/app.js';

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

// Opens the app a second time, next to the first and with the same storage. Call close() at the end.
export async function openSecondPage() {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'height:900px;width:1200px';
  frame.src = '../index.html?test';
  document.getElementById('app-frame').append(frame);
  await new Promise(resolve => { frame.onload = resolve; });
  const page = frame.contentWindow;
  await until(() => page.document.querySelector(ROOT + ' .lw-nav'), 'the second page', 15000);
  const $ = selector => page.document.querySelector(selector);
  return {
    page, $,
    $$: selector => [...page.document.querySelectorAll(selector)],
    async click(selector) { $(selector).click(); await wait(80); },
    async submit(selector) { $(selector).requestSubmit(); await wait(120); },
    close: () => frame.remove()
  };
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

// Every save of the page fails, as with a full storage. Returns a function that ends this.
export function stopSaving(app) {
  const { prototype } = app.page.Storage, original = prototype.setItem;
  prototype.setItem = () => { throw new Error('storage is full'); };
  return () => { prototype.setItem = original; };
}

// Keeps downloads instead of saving files: [{ name, text }].
export function catchFiles(app) {
  const files = [], blobs = new Map();
  app.page.URL.createObjectURL = blob => { const url = 'blob:' + blobs.size; blobs.set(url, blob); return url; };
  app.page.HTMLAnchorElement.prototype.click = function () {
    const file = { name: this.download };
    files.push(file);
    blobs.get(this.href)?.text().then(text => { file.text = text; });
  };
  return files;
}
export const importFile = (app, content) => app.chooseFile(app.$('#lw-import-file'), 'backup.json', content);
