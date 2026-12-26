// A fake /repositories that keeps one list per account, and page actions shared by the tests of this module.
import { openAgain, openApp, signIn, wait } from '../shared/app.js';
import { noErrors } from '../shared/check.js';
import { createCloud, json } from '../shared/fake-cloud.js';

export const ROUTE = '/company-api/repositories';
export const OPEN = '#open-repository-management';
export const DIALOG = '#repository-management-dialog';
export const EDITOR = '#repository-editor';
export const PREVIEW = '#repository-import-preview';
export const LIST = '#repository-list';
export const STAMP = '2026-12-01T00:00:00.000Z';
export const USER = 'test-user';   // the account of openApp()
export const OTHER_USER = 'other-user';

export const repo = (name, fields) => ({
  id: 'id-' + name, name, url: 'https://github.com/test/' + name, defaultBranch: '', category: '待分类', techStack: [],
  status: '待整理', priority: '中', tags: [], notes: '', createdAt: STAMP, updatedAt: STAMP, ...fields
});
export const many = (count, prefix = 'R') => Array.from({ length: count }, (_, index) => repo(prefix + index));
export const file = (repositories, fields) => ({ type: 'oooo.repository-management', version: 1, exportedAt: STAMP, repositories, ...fields });

// ---------- Cloud ----------
export const failure = (code, status) => json({ error: code }, status);
export const notJson = () => new Response('<html>Bad gateway</html>', { status: 200 });

// The checks of supabase/functions/company-api that matter here.
function accepted(repositories) {
  const text = (value, max) => typeof value === 'string' && value.length <= max;
  const words = list => list.length <= 30 && list.every(value => value.trim() && text(value, 80));
  const unique = values => new Set(values).size === values.length;
  return repositories.length <= 1000
    && unique(repositories.map(item => item.id)) && unique(repositories.map(item => item.url.toLowerCase()))
    && repositories.every(item => item.name && text(item.name, 120) && item.category && text(item.category, 80) && text(item.notes, 5000)
      && text(item.defaultBranch, 120) && text(item.id, 200) && words(item.techStack) && words(item.tags)
      && !Number.isNaN(Date.parse(item.createdAt)) && !Number.isNaN(Date.parse(item.updatedAt)));
}
const accountOf = request => atob(request.headers.Authorization.split(' ')[1]).split(':')[0];

// lists: { account: its repositories }. An account without a list has never saved anything.
export function createRepositoryCloud(lists = {}) {
  const cloud = Object.assign(createCloud(), { lists });
  cloud.on(ROUTE, request => {
    const account = accountOf(request);
    if (request.method === 'GET') return json({ data: lists[account] ? { repositories: lists[account], updated_at: STAMP } : null });
    if (!accepted(request.body.repositories)) return failure('VALIDATION_ERROR', 400);
    lists[account] = request.body.repositories;
    return json({ data: { saved: true, updated_at: STAMP } });
  });
  return cloud;
}
// Answers all following requests of this kind with `answer`, until the returned function is called.
export function answerWith(cloud, method, answer) {
  let active = true;
  cloud.on(ROUTE, request => (active && request.method === method ? answer() : undefined));
  return () => { active = false; };
}
export const requests = (app, method) => app.cloud.find(ROUTE, method);
export const saved = (app, account = USER) => app.cloud.lists[account];
export const savedNames = (app, account) => saved(app, account).map(item => item.name);
export const savedRepo = (app, name) => saved(app).find(item => item.name === name);

// ---------- Page ----------
// repositories: the list of the signed-in account, or a cloud from createRepositoryCloud().
export async function openRepositories(repositories, options) {
  const cloud = repositories?.fetch ? repositories : createRepositoryCloud({ [USER]: repositories });
  const app = await openApp({ cloud, ...options });
  await app.click(OPEN);
  return app;
}
export async function reopen(app) {
  await app.click('#repository-close');
  await app.click(OPEN);
}
export async function changeAccount(app, username) {
  await app.signOut();
  signIn(app, username);
}
// Two pages with the same account, both showing the list.
export async function twoPages(repositories, test) {
  const app = await openRepositories(repositories);
  const other = await openAgain();
  try {
    signIn(other);
    await other.click(OPEN);
    await test(app, other);
    noErrors(app);
    noErrors(other);
  } finally { other.close(); }
}

export const cards = app => app.$$(LIST + ' article');
export const names = app => cards(app).map(card => card.querySelector('h3').textContent);
export function card(app, name) {
  const found = cards(app).find(entry => entry.querySelector('h3').textContent === name);
  if (!found) throw new Error('No repository in the list: ' + name);
  return found;
}
export const editButton = (app, name) => card(app, name).querySelectorAll('button')[0];
export const deleteButton = (app, name) => card(app, name).querySelectorAll('button')[1];
export const message = app => app.text('#repository-status-message');
export const statistics = app => app.$$('#repository-stats strong').map(entry => Number(entry.textContent));
export const isShown = (app, selector) => !app.$(selector).classList.contains('rm-hidden');
export const optionTexts = (app, selector) => [...app.$(selector).options].map(option => option.textContent);

// values: { name, url, category, ... } as in the ids of the fields.
export async function fillIn(app, values) {
  for (const [name, value] of Object.entries(values)) await app.type('#repository-' + name, value);
}
export const typed = (app, name) => app.$('#repository-' + name).value;
export async function save(app) {
  await app.submit(EDITOR);
  await wait(50);
}
export async function add(app, values) {
  await app.click('#repository-add');
  await fillIn(app, values);
  await save(app);
}
export async function edit(app, name, values) {
  await app.click(editButton(app, name));
  await fillIn(app, values);
  await save(app);
}
export const remove = (app, name) => app.click(deleteButton(app, name));
export const filter = (app, name, value) => app.type('#repository-' + name + '-filter', value, 'change');
export const search = (app, text) => app.type('#repository-search', text);
export const importFile = (app, content) =>
  app.chooseFile(app.$('#repository-import-file'), 'list.json', typeof content === 'string' ? content : JSON.stringify(content));
export const confirmImport = app => app.click('#repository-import-confirm');
// Numbers of the import preview: [added, updated, skipped].
export const previewNumbers = app => app.$$('#repository-import-summary strong').map(entry => Number(entry.textContent));
