// Tools and page actions shared by the AI Management tests.
import { openAgain, openApp } from '../shared/app.js';
import { noErrors } from '../shared/check.js';

export const KEY = 'planner:ai-work-management:v1';
export const ROOT = '#aiwm-app';
export const DIALOG = '#aiwm-dialog';
export const FORM = '#aiwm-tool-form';
export const OPEN = '#workspace-ai';
export const STAMP = '2026-12-01T00:00:00.000Z';

export const tool = (name, fields) => ({
  id: 'tool-' + name, shortName: name, fullName: '', url: 'https://' + name.toLowerCase() + '.example/', primaryFunction: '', category: '其他',
  voiceSupport: 'pending', note: '', rating: null, visible: true, clickCount: 0, lastClickedAt: null, createdAt: STAMP, updatedAt: STAMP, ...fields
});
export const library = (tools, fields) => ({ schemaVersion: 2, updatedAt: STAMP, categories: ['其他'], tools, ...fields });
export const backup = (tools, fields) => ({ format: 'planner-ai-work-management-backup', formatVersion: 1, exportedAt: STAMP, data: library(tools, fields) });
const asText = content => (typeof content === 'string' ? content : JSON.stringify(content));

// data: the saved tools, the whole saved data or the exact stored text. Nothing means the first use.
export async function openTools(data, options = {}) {
  const text = data && asText(Array.isArray(data) ? library(data) : data);
  const app = await openApp({ ...options, storage: { ...options.storage, ...(text ? { [KEY]: text } : {}) } });
  stayHere(app);
  await app.click(OPEN);
  return app;
}
// Links to the websites of the tools must not open anything during a test.
function stayHere(app) {
  const stop = event => { if (event.target.closest('a[target="_blank"]')) event.preventDefault(); };
  app.page.addEventListener('click', stop);
  app.page.addEventListener('auxclick', stop);
}
// Two pages with the same data, both showing the tools.
export async function twoPages(data, test) {
  const app = await openTools(data);
  const other = await openAgain();
  stayHere(other);
  try {
    await other.click(OPEN);
    await test(app, other);
    noErrors(app);
    noErrors(other);
  } finally { other.close(); }
}

export const stored = () => localStorage.getItem(KEY);
export const saved = () => JSON.parse(stored()).tools;
export const savedTool = name => saved().find(entry => entry.shortName === name);
export const savedNames = () => saved().map(entry => entry.shortName);

const rows = app => app.$$(ROOT + ' tbody tr').filter(entry => !entry.querySelector('.aiwm-empty'));
const nameOf = entry => entry.querySelector('td > :first-child').textContent;
export const names = app => rows(app).map(nameOf);
export const row = (app, name) => rows(app).find(entry => nameOf(entry) === name);
export const cells = (app, name) => [...row(app, name).cells].map(cell => cell.textContent.trim());
export const stars = (app, name) => row(app, name).querySelectorAll('.aiwm-rating .is-filled').length;
export const statistics = app => app.$$('.aiwm-stats strong').map(entry => entry.textContent);
// The message that the user can see: one behind an open window does not count.
export function message(app) {
  const place = app.$(DIALOG)?.open ? app.$(DIALOG) : app.$(ROOT);
  const box = place.querySelector('.aiwm-toast');
  return box && !box.hidden ? box.textContent : '';
}

// Presses a button of the page, or of the row of one tool.
export async function press(app, action, name) {
  const place = name ? row(app, name) : app.$(ROOT);
  await app.click(place?.querySelector('[data-ai="' + action + '"]'));
}
export const rate = (app, name, stars) => app.click(row(app, name).querySelector('[data-rating="' + stars + '"]'));
export const visit = (app, name) => app.click(row(app, name).querySelector('a'));
export function fillIn(app, values) {
  Object.entries(values).forEach(([name, value]) => { app.$(FORM).elements[name].value = value; });
}
export const filledIn = app => Object.fromEntries(new app.page.FormData(app.$(FORM)));
export async function add(app, values) {
  await press(app, 'add-tool');
  fillIn(app, values);
  await app.submit(FORM);
}
export async function edit(app, name, values) {
  await press(app, 'edit-tool', name);
  fillIn(app, values);
  await app.submit(FORM);
}
export const choose = (app, id, value) => app.type('#aiwm-' + id, value, 'change');
export const importFile = (app, content) => app.chooseFile(app.$('#aiwm-import-file'), 'backup.json', asText(content));
