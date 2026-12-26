// Stored partitions and page actions shared by the Planner tests.
import { openApp } from '../shared/app.js';

export const KEYS = {
  plan: 'personal-planner:v1', work: 'personal-work:v1', language: 'personal-language:v1', organize: 'personal-organizer:v1',
  results: 'personal-results:v1', future: 'personal-future:v1', memo: 'personal-memo:v1'
};
export const MODULES = Object.keys(KEYS);

let clock = Date.parse('2026-12-01T00:00:00.000Z');
// Each plan is one minute newer than the plan before.
export function plan(title, fields = {}) {
  const time = new Date(clock += 60000).toISOString();
  return { id: 'id-' + title, title, note: '', referenceUrl: '', category: '其他', period: 'daily', status: '待处理', priority: 1, dueAt: '', createdAt: time, updatedAt: time, ...fields };
}
export const partition = (plans, fields = {}) => ({ schemaVersion: 1, categories: ['其他', '未分类'], plans, completions: {}, trash: [], ...fields });
export const inTrash = (item, daysAgo = 0) => ({ plan: item, deletedAt: new Date(Date.now() - daysAgo * 86400000).toISOString(), completions: {} });

// partitions: { work: partition([...]) } or a text for damaged data.
export function storageOf(partitions) {
  return Object.fromEntries(Object.entries(partitions).map(([module, data]) => [KEYS[module], typeof data === 'string' ? data : JSON.stringify(data)]));
}
export const stored = module => JSON.parse(localStorage.getItem(KEYS[module]));
export const storedTitles = module => stored(module).plans.map(item => item.title);

export async function openPlanner(partitions = {}, { module = 'plan', storage = {}, ...options } = {}) {
  const app = await openApp({ storage: { ...storageOf(partitions), ...storage }, ...options });
  if (module !== 'plan') await app.click('#module-' + module);
  return app;
}
export const titles = app => app.$$('#task-list .task-title').map(node => node.textContent);
export const task = (app, title) => app.$$('#task-list .task').find(node => node.querySelector('.task-title').textContent === title);
export const taskButton = (app, title, label) => [...task(app, title).querySelectorAll('button')].find(button => button.textContent === label);
export const notice = app => app.text('#notice-text');
export const undo = app => app.click('#notice-undo');
export async function quickAdd(app, title) {
  await app.type('#quick-add-title', title);
  await app.submit('#quick-add-form');
}
export const savePlan = app => app.submit('#plan-form');
