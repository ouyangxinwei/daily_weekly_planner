// Entry: storage, actions and lifecycle. Shared capabilities come only from the registry ctx.
// Data stays in this browser's localStorage and moves between devices with JSON export / import.
import { T, setI18n } from './meetings-text.js';
import { aiPrompt, normalize, parseImport, todayJst, withUniqueId } from './meetings-model.js';
import { toIcs } from './meetings-ics.js';
import { state } from './meetings-state.js';
import { createViews, h, mountShell } from './meetings-view.js';

const STORAGE_KEY = 'planner:learning_meetings';
const views = createViews({ render, setMessage, download, exportJson, importJsonFile, submitForm, removeMeeting, clearAll, importPending });
const $ = id => document.getElementById(id); // host page elements only
let workspace = null;
let reportError = () => {};

// ---------- local storage ----------
function load() {
  if (state.loaded) return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(list)) throw new TypeError('stored data must be a JSON array');
    const ids = new Set();
    state.meetings = list.map((m, index) => {
      const n = normalize(m, m && m.id ? m : null);
      if (!n) throw new TypeError('invalid meeting record at index ' + index);
      if (n && typeof m.updatedAt === 'string') n.updatedAt = m.updatedAt; // keep stored timestamp on load
      return withUniqueId(n, ids);
    });
    state.loaded = true;
    state.messageDanger = false;
  } catch (e) {
    // Fail closed: do not mark the store as loaded or allow an empty-list save.
    // Keeping the original localStorage value intact gives the user a chance to recover it.
    state.message = T('errLoad', { m: e.message });
    state.messageDanger = true;
    reportError(e, 'load');
  }
}
async function persist(next, okMessage, options = {}) {
  if (!state.loaded && options.recovery !== true) {
    setMessage(T('errLoad', { m: '请先通过有效 JSON 导入恢复原始数据' }), true);
    return false;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    state.meetings = next;
    state.loaded = true;
    state.messageDanger = false;
    setMessage(okMessage);
    return true;
  } catch (e) {
    reportError(e, 'save');
    setMessage(T('errSave', { m: e.message }), true);
    return false;
  }
}
function saveFile(text, name, type) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportJson() {
  if (!state.meetings.length) { setMessage(T('exportNone'), true); return; }
  saveFile(JSON.stringify(state.meetings, null, 2), 'learning-meetings-' + todayJst() + '.json', 'application/json;charset=utf-8');
}
function importJsonFile() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const text = await file.text();
    state.view = 'ai';
    state.aiPaste = text;
    try { state.pendingImport = Object.assign({ text }, parseImport(text, null, state.meetings)); state.message = ''; state.importError = ''; render(); }
    catch (e) { state.pendingImport = null; state.importError = e.message; state.message = ''; render(); }
  };
  input.click();
}
function setMessage(text, danger) {
  state.message = text || ''; state.messageDanger = Boolean(danger);
  if (!showFormMessage()) render();
}
// While the form is open only the message changes: a full render would discard what the user typed.
function showFormMessage() {
  const root = workspace.querySelector('#learning-meetings-root');
  const form = state.view === 'form' ? root.querySelector('.lm-form') : null;
  if (!form) return false;
  root.querySelector('.lm-message')?.remove();
  if (state.message) form.before(messageNode());
  if (state.messageDanger) root.querySelector('.lm-message')?.scrollIntoView({ block: 'nearest' });
  return true;
}
const messageNode = () => h('p', { className: 'lm-message' + (state.messageDanger ? ' lm-danger-text' : ''), role: 'status', text: state.message });
function download(list, name) {
  if (!list.length) { setMessage(T('exportNone'), true); return; }
  const url = URL.createObjectURL(new Blob([toIcs(list)], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- rendering ----------
function render() {
  if (state.view !== state.renderedView) {
    if (state.renderedView === 'ai') state.importError = '';
    if (state.messageDanger) state.message = '';
    state.renderedView = state.view;
  }
  const t = workspace.querySelector('#learning-meetings-title'); if (t) t.textContent = T('title');
  const sub = workspace.querySelector('#learning-meetings-subtitle'); if (sub) sub.textContent = T('subtitle');
  const parts = [];
  if (state.message) parts.push(messageNode());
  if (state.loaded) {
    parts.push(...(state.view === 'form' ? views.formView() : state.view === 'ai' ? views.aiView() : views.listView()));
  } else if (state.messageDanger && state.view === 'ai') {
    // Recovery import is the only write path available while stored data is invalid.
    parts.push(...views.aiView());
  } else if (state.messageDanger) {
    parts.push(h('button', { type: 'button', className: 'secondary', text: T('importJson'), onclick: importJsonFile }));
  }
  workspace.querySelector('#learning-meetings-root').replaceChildren(...parts.filter(Boolean));
}

// A language change rebuilds the page: put back what the user already typed in the form.
function renderKeepingForm() {
  const findForm = () => (state.view === 'form' ? workspace.querySelector('.lm-form') : null);
  const typed = [...(findForm()?.elements || [])].filter(field => field.name).map(field => [field.name, field.value]);
  render();
  const form = findForm();
  if (form) typed.forEach(([name, value]) => { form.elements[name].value = value; });
}

// ---------- actions ----------
async function submitForm(form, existing) {
  const data = Object.fromEntries(new FormData(form).entries());
  if (!String(data.title || '').trim()) { setMessage(T('errTitle'), true); return; }
  if (!data.startDate) { setMessage(T('errStart'), true); return; }
  if (data.endDate && data.endDate < data.startDate) { setMessage(T('errEnd'), true); return; }
  if (data.endTime && !data.startTime) { setMessage(T('errEndTime'), true); return; }
  const oneDay = !data.endDate || data.endDate === data.startDate;
  if (oneDay && data.endTime && data.endTime < data.startTime) { setMessage(T('errTimeOrder'), true); return; }
  data.reminderMinutes = Number(data.reminderMinutes);
  const m = normalize(data, existing);
  if (!m) { setMessage(T('errStart'), true); return; }
  const next = existing ? state.meetings.map(x => (x.id === existing.id ? m : x)) : state.meetings.concat(m);
  if (await persist(next, T('saved'))) { state.view = 'list'; state.editingId = null; render(); }
}
async function removeMeeting(m) {
  if (!confirm(T('confirmDelete', { t: m.title }))) return;
  await persist(state.meetings.filter(x => x.id !== m.id), T('deleted'));
}
async function clearAll() {
  if (!state.meetings.length) { setMessage(T('clearNone')); return; }
  if (!confirm(T('clearConfirm', { n: state.meetings.length }))) return;
  if (await persist([], T('cleared'))) { state.pendingImport = null; render(); }
}
async function importPending() {
  if (!state.pendingImport || !state.pendingImport.ok.length) { setMessage(T('errNothing'), true); return; }
  const n = state.pendingImport.ok.length;
  if (!state.loaded && !saveUnreadableData()) return;
  if (!await persist(state.meetings.concat(state.pendingImport.ok), T('imported', { n }), { recovery: !state.loaded })) return;
  Object.assign(state, { pendingImport: null, aiSource: '', aiPaste: '', view: 'list' });
  render();
}
// Recovery replaces the unreadable data, so the original text is downloaded first.
function saveUnreadableData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) saveFile(raw, 'learning-meetings-before-recovery-' + todayJst() + '.txt', 'text/plain;charset=utf-8');
    return true;
  } catch (e) {
    setMessage(T('errLoad', { m: e.message }), true);
    return false;
  }
}

// ---------- workspace ----------
// The only place that touches host page elements: navigation buttons, body classes and the page title.
let previousModuleButtonId = null, previousDocumentTitle = '';
function closeWorkspace() {
  if (!workspace) return; // Planner may switch modules before this module has started
  if (workspace.hidden && !document.body.classList.contains('learning-meetings-mode')) return;
  workspace.hidden = true;
  document.body.classList.remove('learning-meetings-mode', 'diary-mode');
  $('module-diary')?.setAttribute('aria-pressed', 'false');
  document.querySelectorAll('.module-switch-row button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.id === previousModuleButtonId));
  });
  $('open-learning-meetings')?.setAttribute('aria-pressed', 'false');
  if (previousDocumentTitle) document.title = previousDocumentTitle;
  previousDocumentTitle = '';
  previousModuleButtonId = null;
}

function openWorkspace() {
  if (!workspace.hidden && document.body.classList.contains('learning-meetings-mode')) return;
  previousDocumentTitle = document.title;
  previousModuleButtonId = document.querySelector('.module-switch-row button[aria-pressed="true"]:not(#open-learning-meetings)')?.id || 'module-plan';
  document.body.classList.remove('diary-mode');
  $('module-diary')?.setAttribute('aria-pressed', 'false');
  document.querySelectorAll('.module-switch-row button').forEach(button => button.setAttribute('aria-pressed', 'false'));
  $('open-learning-meetings')?.setAttribute('aria-pressed', 'true');
  workspace.hidden = false;
  document.body.classList.add('learning-meetings-mode');
  document.title = T('title');
  Object.assign(state, { view: 'list', editingId: null, pendingImport: null, aiPaste: '', importError: '', message: '', messageDanger: false });
  load();
  render();
}

function init(ctx) {
  workspace = ctx.root;
  reportError = ctx.reportError;
  setI18n(ctx.i18n);
  mountShell(workspace);
  $('open-learning-meetings')?.addEventListener('click', openWorkspace);
  document.querySelectorAll('[id^="workspace-"]').forEach(button => button.addEventListener('click', closeWorkspace));
  window.addEventListener('planner-auth-change', () => { state.message = ''; closeWorkspace(); });
  window.addEventListener('planner-language-change', () => { if (!workspace.hidden) { document.title = T('title'); renderKeepingForm(); } });
}

// Planner calls closeWorkspace() when switching modules; the other functions are kept for existing tests.
window.PlannerLearningMeetings = Object.freeze({
  toIcs, normalize, aiPrompt, closeWorkspace,
  parseImport: (text, month) => parseImport(text, month, state.meetings)
});

window.PlannerModules.register({ id: 'learning-meetings', name: '学习会议', owner: '项目所有者', mount: '#learning-meetings-workspace', init });
