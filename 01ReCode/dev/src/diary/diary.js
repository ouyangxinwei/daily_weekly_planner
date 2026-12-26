// Entry: state, user actions and lifecycle. Shared capabilities come only from the registry ctx.
import { addDays, formatDiaryDate, parseDate, toDateString, weekStart } from './diary-date.js';
import { createDiaryApi } from './diary-api.js';
import { dayHtml, emptyHtml, mountDialog, mountShell } from './diary-view.js';

const MAX_TAGS = 5;
const state = {
  week: weekStart(new Date()), day: toDateString(new Date()), mode: 'week',
  entries: [], keyword: '', category: 'all', error: '', loading: false
};
let host = null;
let dialog = null;
let form = null;
let i18n = null;
let api = null;
let editing = null;
let formSession = 0; // changes each time the form opens, so a late save cannot close a newer form
let opened = false;
let loadId = 0;

const t = text => i18n?.t(text) || text;
const $ = selector => host.querySelector(selector);
const submitButton = () => form.querySelector('[type="submit"]');
const weekEnd = () => addDays(state.week, 6);

function formatDate(value, options = {}) {
  return formatDiaryDate(value, i18n?.getLanguage?.() || 'zh', options);
}

function render() {
  const full = { year: 'numeric', month: '2-digit', day: '2-digit' };
  $('[data-week]').textContent = formatDate(state.week, full) + ' – ' + formatDate(weekEnd(), full);
  $('[data-mode-week]').setAttribute('aria-pressed', String(state.mode === 'week'));
  $('[data-mode-day]').setAttribute('aria-pressed', String(state.mode === 'day'));
  $('[data-keyword]').value = state.keyword;
  $('[data-category]').value = state.category;
  $('[data-status]').textContent = state.error || (state.loading ? t('正在读取日记…') : '');
  $('[data-retry]').hidden = !state.error;

  const rows = state.entries.filter(entry => state.category === 'all' || entry.category === state.category);
  const tools = { t, formatDate };
  const rowsOf = date => rows.filter(entry => entry.date === date);
  if (state.keyword) {
    $('[data-days]').innerHTML = rows.length
      ? rows.map(entry => dayHtml(entry.date, [entry], tools)).join('')
      : emptyHtml(t('没有找到符合条件的日记。'));
    $('[data-label]').textContent = t('搜索结果（最多显示 50 条）');
  } else if (state.mode === 'day') {
    $('[data-days]').innerHTML = dayHtml(state.day, rowsOf(state.day), tools);
    $('[data-label]').textContent = t('日视图') + ' · ' + state.day;
  } else {
    const dates = Array.from({ length: 7 }, (_, index) => addDays(state.week, index));
    $('[data-days]').innerHTML = dates.map(date => dayHtml(date, rowsOf(date), tools)).join('');
    $('[data-label]').textContent = t('本周记录');
  }
}

function fetchEntries() {
  if (state.keyword) return api.search(state.keyword, state.category === 'all' ? null : state.category);
  if (state.mode === 'day') return api.listDay(state.day);
  return api.listWeek(state.week, weekEnd());
}

// Only the latest request may update the page: an earlier one that answers late belongs to another week or view.
async function load() {
  const id = ++loadId;
  let entries = [];
  let failure = '';
  state.loading = true;
  state.error = '';
  render();
  try {
    entries = await fetchEntries();
  } catch (error) {
    failure = error.message || t('日记加载失败，请重试。');
  }
  if (id !== loadId) return;
  Object.assign(state, { entries, error: failure, loading: false });
  render();
}

// Changes the view state, then reloads.
function show(changes) {
  Object.assign(state, changes);
  return load();
}

function openForm(entry = null) {
  editing = entry;
  formSession += 1;
  submitButton().disabled = false;
  const fields = form.elements;
  form.reset();
  fields.date.value = entry?.date || toDateString(new Date());
  fields.title.value = entry?.title || '';
  fields.category.value = entry?.category || 'other';
  fields.tags.value = (entry?.tags || []).join(', ');
  fields.duration_min.value = entry?.duration_min ?? '';
  fields.content.value = entry?.content || '';
  dialog.querySelector('[data-dialog-title]').textContent = t(entry ? '编辑日记' : '记一笔');
  dialog.showModal();
}

function reject(field, message) {
  field.setCustomValidity(t(message));
  field.reportValidity();
  field.setCustomValidity('');
  return null;
}

// Returns the entry to save, or null after showing the validation message.
function readForm() {
  const fields = form.elements;
  const title = fields.title.value.trim();
  const duration = fields.duration_min.value.trim();
  if (!title) return reject(fields.title, '标题不能为空。');
  if (title.length > 200) return reject(fields.title, '标题最多 200 个字符。');
  if (duration !== '' && (!Number.isInteger(+duration) || +duration < 0 || +duration > 1440)) {
    return reject(fields.duration_min, '时长请输入 0 到 1440 的整数。');
  }
  const tags = [...new Set(fields.tags.value.split(/[，,\s]+/).filter(Boolean))];
  if (tags.length > MAX_TAGS) return reject(fields.tags, '标签最多 5 个。');
  return {
    date: fields.date.value || toDateString(new Date()),
    title,
    category: fields.category.value,
    tags,
    duration_min: duration === '' ? null : +duration,
    content: fields.content.value
  };
}

async function save(event) {
  event.preventDefault();
  const button = submitButton();
  if (button.disabled) return; // a save is already running: a second one would create a duplicate entry
  const entry = readForm();
  if (!entry) return;
  const session = formSession;
  button.disabled = true;
  try {
    const row = await api.save(entry, editing?.id);
    if (session === formSession) {
      button.disabled = false;
      dialog.close();
    }
    await show({ day: row.date, week: weekStart(parseDate(row.date)), mode: 'week', keyword: '' });
  } catch (error) {
    alert(error.message || t('保存日记失败。'));
  } finally {
    if (session === formSession) button.disabled = false;
  }
}

async function remove(id) {
  if (!confirm(t('确定删除这条日记吗？此操作无法撤销。'))) return;
  try {
    await api.remove(id);
    await load();
  } catch (error) {
    alert(error.message || t('删除日记失败。'));
  }
}

function onListClick(event) {
  const hit = name => event.target.closest('[data-' + name + ']');
  const toggle = hit('toggle');
  if (toggle) {
    const detail = $('[data-detail="' + CSS.escape(toggle.dataset.toggle) + '"]');
    detail.hidden = !detail.hidden;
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

function bind() {
  const moveWeek = days => {
    const week = addDays(state.week, days);
    show({ week, day: week });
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
}

// The only place that touches host page elements: the diary button, the other navigation
// buttons and the body class the host stylesheet uses to switch views.
function bindNavigation() {
  const button = document.getElementById('module-diary');
  button?.addEventListener('click', () => {
    document.body.classList.add('diary-mode');
    button.setAttribute('aria-pressed', 'true');
    if (!opened) {
      opened = true;
      bind();
    }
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
  api = createDiaryApi({ auth: ctx.auth, t, reportError: ctx.reportError });
  mountShell(host);
  dialog = mountDialog();
  form = dialog.querySelector('#diary-form');
  bindNavigation();
  window.addEventListener('planner-language-change', render);
  window.addEventListener('planner-auth-change', () => { if (document.body.classList.contains('diary-mode')) load(); });
}

window.PlannerModules.register({ id: 'diary', name: '开发日记', owner: '项目所有者', mount: '#development-diary', init });
