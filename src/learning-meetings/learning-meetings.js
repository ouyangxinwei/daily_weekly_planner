// Entry: storage, actions and lifecycle. Shared capabilities come only from the registry ctx.
// Data stays in this browser's localStorage and moves between devices with JSON export / import.
import { T, setI18n, show } from './meetings-text.js';
import { aiPrompt, isReminder, normalize, normUrl, parseImport, readStored, todayJst } from './meetings-model.js';
import { toIcs } from './meetings-ics.js';
import { state } from './meetings-state.js';
import { createViews, h, mountShell } from './meetings-view.js';

const STORAGE_KEY = 'planner:learning_meetings';
const views = createViews({ render, setMessage, exportCalendar, exportJson, importJsonFile, submitForm, editMeeting, removeMeeting, clearAll, previewImport, importPending });
const $ = id => document.getElementById(id); // host page elements only
const root = () => workspace.querySelector('#learning-meetings-root');
let workspace = null;
let reportError = () => {};

// ---------- local storage ----------
let lastRaw; // the stored text that state.meetings comes from; undefined before the first read

// Another page may have saved since this one last read or wrote the data. Take over that version before
// acting, so that saving here never overwrites it. Returns true when the data changed.
// Unreadable data stays as it is: state.loadError then blocks every save except an import.
function syncFromStorage() {
  let raw;
  try { raw = localStorage.getItem(STORAGE_KEY); }
  catch (error) {
    if (lastRaw === undefined) state.loadError = error;
    return false;
  }
  if (raw === lastRaw || (raw === null && lastRaw !== undefined)) return false;
  lastRaw = raw;
  try {
    state.meetings = raw === null ? [] : readStored(raw);
    state.loadError = null;
  } catch (error) {
    state.meetings = [];
    state.loadError = error;
    reportError(error, 'load');
  }
  return true;
}

// Saves the whole list. Returns false, with a message, when nothing was saved.
function persist(next, { recovery = false } = {}) {
  const neverRead = lastRaw === undefined; // the storage refused reading: there is no copy of what is in it
  if (neverRead || (state.loadError && !recovery)) {
    setMessage('errLocked', {}, true);
    return false;
  }
  const text = JSON.stringify(next);
  try { localStorage.setItem(STORAGE_KEY, text); }
  catch (error) {
    reportError(error, 'save');
    setMessage('errSave', { m: error.message }, true);
    return false;
  }
  lastRaw = text;
  state.meetings = next;
  state.loadError = null;
  return true;
}

// ---------- files ----------
function saveFile(text, name, type) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportJson() {
  syncFromStorage();
  if (!state.meetings.length) { setMessage('exportNone', {}, true); return; }
  saveFile(JSON.stringify(state.meetings, null, 2), 'learning-meetings-' + todayJst() + '.json', 'application/json');
}
function exportCalendar(list, name) {
  if (!list.length) { setMessage('exportNone', {}, true); return; }
  saveFile(toIcs(list), name, 'text/calendar');
}
function importJsonFile() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    state.aiPaste = await file.text();
    state.view = 'ai';
    previewImport(null);
  };
  input.click();
}
// Recovery replaces the unreadable data, so the original text is downloaded first.
function saveUnreadableData() {
  if (lastRaw) saveFile(lastRaw, 'learning-meetings-before-recovery-' + todayJst() + '.txt', 'text/plain');
}

// ---------- rendering ----------
function setMessage(key, vars = {}, danger = false) {
  state.message = { key, vars, danger };
  if (!showFormMessage()) render();
}
// While the form is open only the message changes: a full render would discard what the user typed.
function showFormMessage() {
  const form = state.view === 'form' ? root().querySelector('.lm-form') : null;
  if (!form) return false;
  root().querySelector('.lm-message')?.remove();
  form.before(messageNode());
  if (state.message.danger) root().querySelector('.lm-message').scrollIntoView({ block: 'nearest' });
  return true;
}
const messageNode = ({ danger } = state.message, text = show(state.message)) =>
  h('p', { className: 'lm-message' + (danger ? ' lm-danger-text' : ''), role: 'status', text });

function render() {
  syncFromStorage();
  if (state.view !== state.renderedView) {
    if (state.renderedView === 'ai') state.importError = null;
    if (state.message?.danger) state.message = null;
    state.renderedView = state.view;
  }
  workspace.setAttribute('aria-label', T('title'));
  workspace.querySelector('#learning-meetings-title').textContent = T('title');
  workspace.querySelector('#learning-meetings-subtitle').textContent = T('subtitle');
  root().replaceChildren(...content().filter(Boolean));
}
function content() {
  const message = state.message && messageNode();
  if (state.view === 'form') return [message, ...views.formView()];
  if (state.view === 'ai') return [message, ...views.aiView()];
  if (!state.loadError) return [message, ...views.listView()];
  return [
    messageNode({ danger: true }, T('errLoad', { m: show(state.loadError) })),
    h('button', { type: 'button', className: 'secondary', text: T('importJson'), onclick: importJsonFile })
  ];
}

// A language change rebuilds the page: put back what the user already typed in the form.
function renderKeepingForm() {
  const findForm = () => (state.view === 'form' ? root().querySelector('.lm-form') : null);
  const typed = [...(findForm()?.elements || [])].filter(field => field.name).map(field => [field.name, field.value]);
  render();
  const form = findForm();
  if (form) typed.forEach(([name, value]) => { form.elements[name].value = value; });
}
function showList() {
  Object.assign(state, { view: 'list', editingId: null });
  render();
}

// ---------- actions ----------
// Every action starts with the latest data, also after a question: another page may have saved meanwhile.
function editMeeting(id) {
  syncFromStorage();
  if (state.meetings.some(meeting => meeting.id === id)) Object.assign(state, { view: 'form', editingId: id });
  render();
}
// The key of the message for the first mistake in the form, or undefined.
function formMistake(data) {
  const oneDay = !data.endDate || data.endDate === data.startDate;
  if (!data.title.trim()) return 'errTitle';
  if (!data.startDate) return 'errStart';
  if (data.endDate && data.endDate < data.startDate) return 'errEnd';
  if (data.endTime && !data.startTime) return 'errEndTime';
  if (oneDay && data.endTime && data.endTime < data.startTime) return 'errTimeOrder';
  if (data.url.trim() && !normUrl(data.url)) return 'errUrl';
  if (!isReminder(data.reminderMinutes)) return 'errReminder';
  return undefined;
}
function submitForm(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  data.reminderMinutes = Number(data.reminderMinutes); // an empty field is 0: no reminder
  const mistake = formMistake(data);
  if (mistake) { setMessage(mistake, {}, true); return; }
  syncFromStorage();
  // A meeting that another page has deleted meanwhile is added again: what was typed must not be lost.
  const existing = state.meetings.find(meeting => meeting.id === state.editingId);
  const edited = normalize(data, existing);
  if (!edited) { setMessage('errStart', {}, true); return; }
  if (!persist(existing ? state.meetings.map(meeting => (meeting === existing ? edited : meeting)) : [...state.meetings, edited])) return;
  setMessage('saved');
  showList();
}
function removeMeeting({ id, title }) {
  if (!confirm(T('confirmDelete', { t: title }))) return;
  syncFromStorage();
  if (persist(state.meetings.filter(meeting => meeting.id !== id))) setMessage('deleted');
}
function clearAll() {
  syncFromStorage();
  if (!state.meetings.length) { setMessage('clearNone'); return; }
  if (!confirm(T('clearConfirm', { n: state.meetings.length }))) return;
  if (syncFromStorage()) { clearAll(); return; } // the number in the question was no longer right: ask again
  if (persist([])) setMessage('cleared');
}
// month: 'YYYY-MM', or null for a file, which is not limited to a month.
function previewImport(month) {
  syncFromStorage();
  Object.assign(state, { pendingImport: null, importError: null, message: null });
  try { state.pendingImport = { text: state.aiPaste, ...parseImport(state.aiPaste, month, state.meetings) }; }
  catch (error) { state.importError = error; }
  render();
}
function importPending() {
  // Read the previewed text again: another page may have added some of the same meetings since the preview.
  syncFromStorage();
  const { text, month } = state.pendingImport;
  const { ok } = parseImport(text, month, state.meetings);
  if (!ok.length) { setMessage('errNothing', {}, true); return; }
  const recovery = Boolean(state.loadError);
  if (recovery) saveUnreadableData();
  if (!persist([...state.meetings, ...ok], { recovery })) return;
  Object.assign(state, { pendingImport: null, aiSource: '', aiPaste: '' });
  setMessage('imported', { n: ok.length });
  showList();
}

// ---------- workspace ----------
// The only place that touches host page elements: navigation buttons, body classes and the page title.
let previousModuleButtonId = null, previousDocumentTitle = '', ownDocumentTitle = '';
function markButton(id) {
  document.querySelectorAll('.module-switch-row button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.id === id));
  });
}
function showDocumentTitle() {
  // Planner writes its title again when the language changes: that is the one to go back to.
  if (document.title !== ownDocumentTitle) previousDocumentTitle = document.title;
  ownDocumentTitle = T('title');
  document.title = ownDocumentTitle;
}
function closeWorkspace() {
  if (!workspace || workspace.hidden) return; // Planner may switch modules before this module has started
  workspace.hidden = true;
  document.body.classList.remove('learning-meetings-mode');
  markButton(previousModuleButtonId);
  if (previousDocumentTitle) document.title = previousDocumentTitle;
  previousModuleButtonId = null;
  previousDocumentTitle = ownDocumentTitle = '';
}

function openWorkspace() {
  if (!workspace.hidden) return;
  previousModuleButtonId = document.querySelector('.module-switch-row button[aria-pressed="true"]')?.id || 'module-plan';
  document.body.classList.remove('diary-mode');
  markButton('open-learning-meetings');
  workspace.hidden = false;
  document.body.classList.add('learning-meetings-mode');
  showDocumentTitle();
  Object.assign(state, { view: 'list', editingId: null, pendingImport: null, aiPaste: '', importError: null, message: null });
  render();
}

function init(ctx) {
  workspace = ctx.root;
  reportError = ctx.reportError;
  setI18n(ctx.i18n);
  workspace.dataset.noTranslate = ''; // own texts in three languages; what the user typed must not be translated
  mountShell(workspace);
  $('open-learning-meetings')?.addEventListener('click', openWorkspace);
  document.querySelectorAll('[id^="workspace-"]').forEach(button => button.addEventListener('click', closeWorkspace));
  // The diary has already opened itself when this runs: only its button still has to be marked.
  $('module-diary')?.addEventListener('click', event => { closeWorkspace(); event.currentTarget.setAttribute('aria-pressed', 'true'); });
  window.addEventListener('planner-auth-change', closeWorkspace);
  window.addEventListener('planner-language-change', () => { if (!workspace.hidden) { showDocumentTitle(); renderKeepingForm(); } });
}

// Planner calls closeWorkspace() when switching modules; the other functions are kept for existing tests.
window.PlannerLearningMeetings = Object.freeze({
  toIcs, normalize, aiPrompt, closeWorkspace,
  parseImport: (text, month) => parseImport(text, month, state.meetings)
});

window.PlannerModules.register({ id: 'learning-meetings', name: '学习会议', owner: '项目所有者', mount: '#learning-meetings-workspace', init });
