// A fake cloud that keeps diary entries per account, and page actions shared by the tests of this module.
import { addDays, toDateString, weekStart } from '../../src/diary/diary-date.js';
import { openAgain, openApp, signIn, wait } from '../shared/app.js';
import { noErrors } from '../shared/check.js';
import { createCloud, json } from '../shared/fake-cloud.js';

export const RPC = 'planner_diary';
export const DIALOG = '#diary-dialog';
export const FORM = '#diary-form';
export const PAGE = '#development-diary';
export const USER = 'test-user';   // the account of openApp()
export const OTHER_USER = 'other-user';
export const TODAY = toDateString(new Date());
export const MONDAY = weekStart(new Date());
export const dayOfWeek = index => addDays(MONDAY, index);
export { addDays };

let serial = 0;
const nextId = () => '00000000-0000-4000-8000-' + String(++serial).padStart(12, '0');
export const entry = (title, fields) => ({
  id: nextId(), date: TODAY, title, content: '', category: 'other', tags: [], duration_min: null, ...fields
});

// ---------- Cloud ----------
export const rejected = (message, status = 400) => json({ code: 'P0001', message }, status);
export const notJson = () => new Response('<html>Bad gateway</html>', { status: 200 });

// The rules of supabase/migrations/20261121000357_development_diary_v1.sql that matter here.
function cleaned(body) {
  const title = (body.p_title || '').trim();
  const tags = [...new Set((body.p_tags || []).map(tag => tag.trim()).filter(Boolean))].sort();
  if (!body.p_date) return { error: 'Diary date is required' };
  if (!title || [...title].length > 200) return { error: 'Title must contain 1 to 200 characters' };
  if (body.p_duration_min !== null && body.p_duration_min < 0) return { error: 'Duration cannot be negative' };
  if (tags.length > 5) return { error: 'A maximum of 5 tags is allowed' };
  return { row: { date: body.p_date, title, content: body.p_content || '', category: body.p_category, tags, duration_min: body.p_duration_min } };
}
const newestFirst = rows => [...rows].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

function answer(name, body, rows) {
  if (name === 'list_day') return json(newestFirst(rows.filter(row => row.date === body.p_date)));
  if (name === 'list_week') return json(newestFirst(rows.filter(row => row.date >= body.p_week_start && row.date <= body.p_week_end)));
  if (name === 'search') {
    const keyword = body.p_keyword.trim().toLowerCase();
    if (!keyword) return rejected('Search keyword is required');
    return json(newestFirst(rows.filter(row => (!body.p_category || row.category === body.p_category)
      && [row.title, row.content, ...row.tags].join(' ').toLowerCase().includes(keyword))).slice(0, 50));
  }
  const index = rows.findIndex(row => row.id === body.p_id);
  if (name === 'delete') {
    if (index >= 0) rows.splice(index, 1);
    return json(index >= 0);
  }
  const { row, error } = cleaned(body);
  if (error) return rejected(error);
  if (name === 'create') {
    const created = { id: nextId(), ...row };
    rows.push(created);
    return json([created]);
  }
  if (index < 0) return json([]);
  rows[index] = { ...rows[index], ...row };
  return json([rows[index]]);
}

// accounts: { account: its entries }.
export function createDiaryCloud(accounts = {}) {
  const cloud = Object.assign(createCloud(), { accounts });
  cloud.on(RPC, request => {
    const rows = accounts[request.body.p_username] ||= [];
    return answer(request.url.split(RPC + '_')[1], request.body, rows);
  });
  return cloud;
}
// Answers the following requests to `part` with `answer`, until the returned function is called.
export function answerWith(cloud, part, respond) {
  let active = true;
  cloud.on(part, request => (active ? respond(request) : undefined));
  return () => { active = false; };
}
// Does what the request asks for and then loses the answer, as when the connection breaks.
export function loseAnswer(cloud, part) {
  let active = true;
  cloud.on(part, request => {
    if (!active) return undefined;
    active = false;
    answer(part.split(RPC + '_')[1], request.body, cloud.accounts[request.body.p_username] ||= []);
    throw new TypeError('connection lost');
  });
}
export const stored = (app, account = USER) => app.cloud.accounts[account] || [];
export const storedTitles = (app, account) => stored(app, account).map(row => row.title);
export const storedEntry = (app, title) => stored(app).find(row => row.title === title);
export const requests = (app, name) => app.cloud.find(RPC + '_' + name);

// ---------- Page ----------
// entries: those of the signed-in account, or a cloud from createDiaryCloud().
export async function openDiary(entries = [], options) {
  const cloud = entries.fetch ? entries : createDiaryCloud({ [USER]: entries });
  const app = await openApp({ cloud, ...options });
  await app.click('#module-diary');
  return app;
}
export async function changeAccount(app, username) {
  await app.signOut();
  signIn(app, username);
}
export async function twoPages(entries, test) {
  const app = await openDiary(entries);
  const other = await openAgain();
  try {
    signIn(other);
    await other.click('#module-diary');
    await test(app, other);
    noErrors(app);
    noErrors(other);
  } finally { other.close(); }
}

export const days = app => app.$$('[data-days] .diary-day');
export const dates = app => app.$$('[data-days] [data-day]').map(button => button.dataset.day);
export const articles = app => app.$$('[data-days] article');
export const titles = app => articles(app).map(article => article.querySelector('b').textContent);
export function article(app, title) {
  const found = articles(app).find(item => item.querySelector('b').textContent === title);
  if (!found) throw new Error('No entry in the list: ' + title);
  return found;
}
export const toggle = (app, title) => app.click(article(app, title).querySelector('[data-toggle]'));
export const isExpanded = (app, title) => !article(app, title).querySelector('[data-detail]').hidden;
export const status = app => app.text(PAGE + ' [data-status]');
export const label = app => app.text(PAGE + ' [data-label]');
export const isOpen = app => app.$(DIALOG).open;
export const inDiary = app => app.doc.body.classList.contains('diary-mode');

export async function search(app, keyword) {
  await app.type(PAGE + ' [data-keyword]', keyword);
  await app.submit(PAGE + ' [data-search]');
}
export const category = (app, value) => app.type(PAGE + ' [data-category]', value, 'change');
export const typedKeyword = app => app.$(PAGE + ' [data-keyword]').value;

// values: { date, title, category, tags, duration_min, content } as in the names of the fields.
export function fillIn(app, values) {
  for (const [name, value] of Object.entries(values)) app.$(FORM).elements[name].value = value;
}
export const typed = (app, name) => app.$(FORM).elements[name].value;
export async function save(app) {
  await app.click(FORM + ' [type="submit"]');
  await wait(50);
}
export const cancel = app => app.click(FORM + ' .diary-form-actions [data-close-diary]');
export async function openNew(app, values = {}) {
  await app.click('#diary-new-entry');
  fillIn(app, values);
}
export async function add(app, values) {
  await openNew(app, values);
  await save(app);
}
export const openEdit = (app, title) => app.click(article(app, title).querySelector('[data-edit]'));
export async function edit(app, title, values) {
  await openEdit(app, title);
  fillIn(app, values);
  await save(app);
}
export const remove = (app, title) => app.click(article(app, title).querySelector('[data-delete]'));
