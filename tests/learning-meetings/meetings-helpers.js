// Meetings and page actions shared by the Learning Meetings tests.
import { openApp, wait } from '../shared/app.js';
import { dayInJapan } from '../shared/data.js';

export const KEY = 'planner:learning_meetings';
export const ROOT = '#learning-meetings-root';
export const FORM = '.lm-form';
export const OPEN = '#open-learning-meetings';

export const meeting = (title, fields) => ({
  id: 'lm-' + title, title, startDate: dayInJapan(3), startTime: '', endDate: '', endTime: '', location: '', cost: '', feeType: 'unknown',
  description: '', url: '', region: 'tokyo', format: 'offline', reminderMinutes: 15,
  createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', ...fields
});

// data: the saved meetings, as an array or as the exact stored text.
export async function openMeetings(data, options = {}) {
  const text = typeof data === 'string' ? data : JSON.stringify(data);
  const app = await openApp({ ...options, storage: { ...options.storage, ...(data ? { [KEY]: text } : {}) } });
  await app.click(OPEN);
  return app;
}

export const stored = () => localStorage.getItem(KEY);
export const saved = () => JSON.parse(stored() || '[]');
export const savedTitles = () => saved().map(entry => entry.title);
export const titles = app => app.$$(ROOT + ' .lm-item strong').map(title => title.textContent);
export const card = (app, title) => app.$$(ROOT + ' .lm-item').find(entry => entry.querySelector('strong').textContent === title);
export const message = app => app.text(ROOT + ' .lm-message');
// Titles by section, for example { '即将举行（1）': ['A'] }.
export const sections = app => Object.fromEntries(app.$$(ROOT + ' .lm-section').map(section =>
  [section.querySelector('h3').textContent, [...section.querySelectorAll('.lm-item strong')].map(title => title.textContent)]));

// Presses the button with this label inside a selector or an element.
export async function press(app, label, container = ROOT) {
  const element = typeof container === 'string' ? app.$(container) : container;
  const button = [...element.querySelectorAll('button')].find(entry => entry.textContent.includes(label));
  if (!button) throw new Error('No button "' + label + '"');
  await app.click(button);
}
export function fillIn(app, values) {
  Object.entries(values).forEach(([name, value]) => { app.$(FORM).elements[name].value = value; });
}
export async function add(app, values) {
  await press(app, '新增会议');
  fillIn(app, values);
  await app.submit(FORM);
}
export const filter = async (app, index, value) => {
  const select = app.$$('.lm-filters select')[index];
  select.value = value;
  select.dispatchEvent(new app.page.Event('change'));
  await wait(20);
};
export const [FORMAT, FEE, REGION] = [0, 1, 2]; // places of the filters

// Opens the import page and shows the preview of a pasted text.
export async function preview(app, content, month) {
  if (!app.$('.lm-paste')) await press(app, 'AI 解析助手');
  if (month) await app.type('#meeting-filter-month', month);
  await app.type('.lm-paste', typeof content === 'string' ? content : JSON.stringify(content));
  await press(app, '预览');
}
export const previewed = app => app.$$('.lm-preview div').map(line => line.textContent);
export const importError = app => app.text('#parse-error-area');

// Chooses a file as soon as the page asks for one.
export async function chooseImportFile(app, content, label = '导入 JSON 文件') {
  let chosen = null;
  app.page.HTMLInputElement.prototype.click = function () {
    chosen = app.chooseFile(this, 'backup.json', typeof content === 'string' ? content : JSON.stringify(content));
  };
  await press(app, label);
  await chosen;
}
export async function importFile(app, content) {
  await chooseImportFile(app, content);
  await press(app, '导入', app.$$(ROOT + ' .dialog-actions').at(-1));
}
