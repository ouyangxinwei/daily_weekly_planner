// Entry: state, user actions and lifecycle. Shared capabilities come only from the registry ctx.
import { addDays, formatDiaryDate, parseDate, toDateString, weekStart } from './diary-date.js';
import { createDiaryApi } from './diary-api.js';
import { checkEntry, mergeEdit, sameEntry } from './diary-rules.js';
import { TEXTS } from './diary-texts.js';
import { dayHtml, emptyHtml, mountDialog, mountShell, translate } from './diary-view.js';

// entries: null until the current view has been read. error: a Chinese source text.
const startState = () => ({
  week: weekStart(new Date()), day: toDateString(new Date()), mode: 'week', keyword: '', category: 'all',
  entries: null, shownView: '', error: '', loading: false, expanded: new Set()
});
let state = startState();
let host = null;
let dialog = null;
let form = null;
let i18n = null;
let api = null;
let loadId = 0;
let account = 0;       // changes at sign-out: a late answer then belongs to someone else and is dropped
let editing = null;    // the entry in the form, or null for a new one
let formSession = 0;   // changes each time the form opens, so a late save cannot close a newer form
let unanswered = false; // the form was sent as a new entry and no answer arrived
const removing = new Set();

const t = text => i18n?.t(text) || text;
const $ = selector => host.querySelector(selector);
const submitButton = () => form.querySelector('[type="submit"]');
const inDiary = () => document.body.classList.contains('diary-mode');
const weekEnd = () => addDays(state.week, 6);
const warn = error => alert(t(error.message));
const formatDate = (value, options) => formatDiaryDate(value, i18n?.getLanguage?.() || 'zh', options);

// ---------- Page ----------
function daysHtml() {
  if (!state.entries) return ''; // not read: nothing may be called blank
  const rows = state.entries.filter(entry => state.category === 'all' || entry.category === state.category);
  const tools = { t, formatDate, expanded: state.expanded };
  const rowsOf = date => rows.filter(entry => entry.date === date);
  if (state.keyword) {
    return rows.length ? rows.map(entry => dayHtml(entry.date, [entry], tools)).join('') : emptyHtml(t('没有找到符合条件的日记。'));
  }
  const dates = state.mode === 'day' ? [state.day] : Array.from({ length: 7 }, (_, index) => addDays(state.week, index));
  return dates.map(date => dayHtml(date, rowsOf(date), tools)).join('');
}

function viewLabel() {
  if (state.keyword) return t('搜索结果（最多显示 50 条）');
  return state.mode === 'day' ? t('日视图') + ' · ' + state.day : t('本周记录');
}

function render() {
  const full = { year: 'numeric', month: '2-digit', day: '2-digit' };
  $('[data-week]').textContent = formatDate(state.week, full) + ' – ' + formatDate(weekEnd(), full);
  $('[data-mode-week]').setAttribute('aria-pressed', String(state.mode === 'week'));
  $('[data-mode-day]').setAttribute('aria-pressed', String(state.mode === 'day'));
  $('[data-category]').value = state.category;
  $('[data-label]').textContent = viewLabel();
  $('[data-status]').textContent = state.error ? t(state.error) : state.loading ? t('正在读取日记…') : '';
  $('[data-retry]').hidden = !state.error;
  $('[data-days]').innerHTML = daysHtml();
}

function showLanguage() {
  host.setAttribute('aria-label', t('开发日记'));
  translate(host, t);
  translate(dialog, t);
  render();
}

// ---------- Reading ----------
function fetchEntries() {
  if (state.keyword) return api.search(state.keyword, state.category === 'all' ? null : state.category);
  if (state.mode === 'day') return api.listDay(state.day);
  return api.listWeek(state.week, weekEnd());
}

// Only the latest request may update the page: an earlier one that answers late belongs to another week or view.
async function load() {
  const id = ++loadId;
  const view = state.keyword ? 'search ' + state.category + ' ' + state.keyword
    : state.mode + ' ' + (state.mode === 'day' ? state.day : state.week);
  if (view !== state.shownView) Object.assign(state, { entries: null, shownView: view });
  Object.assign(state, { error: '', loading: true });
  render();
  let entries = null;
  let error = '';
  try {
    entries = await fetchEntries();
  } catch (failure) {
    error = failure.message;
  }
  if (id !== loadId) return;
  Object.assign(state, { entries, error, loading: false });
  render();
}

// Changes the view, then reads it. A changed keyword is also put into the search field;
// otherwise the field is left alone, so that a text not yet searched for stays.
function show(changes) {
  Object.assign(state, changes);
  if ('keyword' in changes) $('[data-keyword]').value = changes.keyword;
  return load();
}

// ---------- Form ----------
function openForm(entry = null) {
  editing = entry;
  formSession += 1;
  unanswered = false;
  submitButton().disabled = false;
  const fields = form.elements;
  form.reset();
  fields.date.value = entry?.date || toDateString(new Date());
  fields.title.value = entry?.title || '';
  fields.category.value = entry?.category || 'other';
  fields.tags.value = (entry?.tags || []).join(', ');
  fields.duration_min.value = entry?.duration_min ?? '';
  fields.content.value = entry?.content || '';
  const heading = dialog.querySelector('[data-dialog-title]');
  heading.dataset.t = entry ? '编辑日记' : '记一笔';
  translate(dialog, t);
  dialog.showModal();
}

// Returns the entry to save, or null after showing the validation message.
function readForm() {
  const values = Object.fromEntries(['date', 'title', 'category', 'tags', 'duration_min', 'content']
    .map(name => [name, form.elements[name].value]));
  const { entry, field, message } = checkEntry(values, toDateString(new Date()));
  if (entry) return entry;
  const input = form.elements[field];
  input.setCustomValidity(t(message));
  input.reportValidity();
  input.setCustomValidity('');
  return null;
}

// ---------- Saving ----------
// task: { account, session } of the moment "save" was pressed. Both functions return the saved row,
// or null when nothing was written.

// After a save without an answer the entry may already be in the cloud: look before writing again.
async function createEntry(entry, task) {
  if (unanswered) {
    const twin = (await api.listDay(entry.date)).find(row => sameEntry(row, entry));
    if (task.account !== account) return null;
    if (twin && !confirm(t('上次保存没有收到回应，但云端已经有一条内容相同的日记。要再保存一条吗？'))) return twin;
  }
  try {
    return await api.create(entry);
  } catch (error) {
    if (error.lost && task.session === formSession) unanswered = true;
    throw error;
  }
}

// The entry may have been changed elsewhere since the form opened: read it again and keep what was
// changed there. A save made between this reading and the writing is still overwritten.
async function updateEntry(base, entry, task) {
  const latest = (await api.listDay(base.date)).find(row => row.id === base.id);
  if (task.account !== account) return null;
  let next = entry;
  let question = '';
  if (!latest) question = '这条日记在别处被删除或改了日期。仍要按现在的内容保存吗？';
  else {
    const merged = mergeEdit(base, entry, latest);
    next = merged.entry;
    if (merged.conflict) question = '这条日记在别处已经修改过。要用这次修改的内容覆盖吗？';
  }
  if (question && !confirm(t(question))) {
    if (inDiary()) load(); // show what is in the cloud; the form keeps the input
    return null;
  }
  const row = await api.update(base.id, next);
  if (!row && task.account === account) {
    if (inDiary()) load();
    throw Error('这条日记已经不存在，可能在其他地方删除了。输入的内容还在，需要保留请复制后新建。');
  }
  return row;
}

async function save(event) {
  event.preventDefault();
  const button = submitButton();
  if (button.disabled) return; // a save is already running: a second one would create a duplicate entry
  const entry = readForm();
  if (!entry) return;
  const task = { account, session: formSession };
  button.disabled = true;
  try {
    const row = editing ? await updateEntry(editing, entry, task) : await createEntry(entry, task);
    if (!row || task.account !== account) return;
    if (task.session === formSession) dialog.close();
    if (!inDiary()) return; // the next visit reads again
    if (state.category !== 'all' && state.category !== row.category) state.category = 'all'; // the entry must be seen
    await show({ day: row.date, week: weekStart(parseDate(row.date)), mode: 'week', keyword: '' });
  } catch (error) {
    if (task.account === account) warn(error); // also after leaving the diary: the entry was not saved
  } finally {
    if (task.session === formSession) button.disabled = false;
  }
}

async function remove(id) {
  if (removing.has(id) || !confirm(t('确定删除这条日记吗？此操作无法撤销。'))) return;
  const owner = account;
  removing.add(id);
  try {
    const found = await api.remove(id);
    if (owner !== account) return;
    if (!found) alert(t('这条日记已经不存在，可能在其他地方删除了。'));
    if (inDiary()) await load();
  } catch (error) {
    if (owner !== account) return;
    warn(error);
    if (error.lost && inDiary()) await load(); // it may have been deleted
  } finally {
    removing.delete(id);
  }
}

// ---------- Events ----------
function onListClick(event) {
  const hit = name => event.target.closest('[data-' + name + ']');
  const toggle = hit('toggle');
  if (toggle) {
    const id = toggle.dataset.toggle;
    if (!state.expanded.delete(id)) state.expanded.add(id);
    const detail = $('[data-detail="' + CSS.escape(id) + '"]');
    detail.hidden = !state.expanded.has(id);
    toggle.setAttribute('aria-expanded', String(!detail.hidden));
    return;
  }
  const edit = hit('edit');
  if (edit) return openForm(state.entries.find(entry => entry.id === edit.dataset.edit));
  const del = hit('delete');
  if (del) return remove(del.dataset.delete);
  const day = hit('day');
  if (day) return show({ day: day.dataset.day, mode: 'day', keyword: '' });
}

// Everything of the account leaves the page, whether the diary is shown or not.
function signedOut() {
  account += 1;
  loadId += 1;
  formSession += 1;
  state = startState();
  editing = null;
  removing.clear();
  dialog.close(); // an open window would block the sign-in page
  form.reset();
  $('[data-keyword]').value = '';
  if (inDiary()) load(); // says that signing in is needed
  else render();
}

function bind() {
  // A week in the day view starts at its Monday, as before. Moving leaves the search results.
  const moveWeek = days => {
    const week = addDays(state.week, days);
    show({ week, day: week, keyword: '' });
  };
  $('[data-prev]').onclick = () => moveWeek(-7);
  $('[data-next]').onclick = () => moveWeek(7);
  $('[data-today]').onclick = () => show({ week: weekStart(new Date()), day: toDateString(new Date()), mode: 'week', keyword: '' });
  $('[data-mode-week]').onclick = () => show({ mode: 'week', keyword: '' });
  $('[data-mode-day]').onclick = () => show({ mode: 'day', keyword: '' });
  $('[data-category]').onchange = event => {
    state.category = event.target.value;
    if (state.keyword) load(); else render();
  };
  $('[data-search]').onsubmit = event => {
    event.preventDefault();
    show({ keyword: $('[data-keyword]').value.trim() });
  };
  $('[data-clear]').onclick = () => show({ keyword: '' });
  $('[data-retry]').onclick = load;
  host.addEventListener('click', onListClick);
  form.onsubmit = save;
  dialog.querySelectorAll('[data-close-diary]').forEach(button => { button.onclick = () => dialog.close(); });
  document.getElementById('diary-new-entry')?.addEventListener('click', () => openForm());
  window.addEventListener('planner-language-change', showLanguage);
  window.addEventListener('planner-auth-change', signedOut);
  window.addEventListener('planner-cloud-authenticated', () => { if (inDiary()) load(); });
}

// The only place that touches host page elements for navigation: the diary button, the other
// navigation buttons and the body class the host stylesheet uses to switch views.
function bindNavigation() {
  const button = document.getElementById('module-diary');
  button?.addEventListener('click', () => {
    document.body.classList.add('diary-mode');
    button.setAttribute('aria-pressed', 'true');
    load(); // every visit shows the latest entries
  });
  document.querySelectorAll('[id^="module-"]:not(#module-diary),[id^="workspace-"]').forEach(other => {
    other.addEventListener('click', () => {
      document.body.classList.remove('diary-mode');
      button?.setAttribute('aria-pressed', 'false');
    });
  });
}

function init(ctx) {
  host = ctx.root;
  i18n = ctx.i18n;
  api = createDiaryApi({ auth: ctx.auth, reportError: ctx.reportError });
  i18n?.addTexts?.(TEXTS);
  mountShell(host);
  dialog = mountDialog();
  form = dialog.querySelector('#diary-form');
  showLanguage();
  bind();
  bindNavigation();
}

window.PlannerModules.register({ id: 'diary', name: '开发日记', owner: '项目所有者', mount: '#development-diary', init });
