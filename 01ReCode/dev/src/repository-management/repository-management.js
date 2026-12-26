// Entry of the module: opening, saving, form, import and export.
// The list is only kept in the cloud, and saving replaces it as a whole. See commit() for how changes are kept apart.
import { createRepositoryApi } from './repository-api.js';
import { mergeImport, parseFile, sameList, sameMerge, saveForm, toFile, visibleRecords } from './repository-model.js';
import { followLanguage, setI18n, show, T, textError } from './repository-text.js';
import {
  $, clearFilters, mountView, readFilters, readForm, renderFilters, renderList, renderPreview, renderStatistics, setShown, translate, writeForm
} from './repository-view.js';

let dialog = null;
let api = null;
let reportError = null;

let records = null;  // the list of the cloud; null until it has been read, and then nothing can be changed
let editing = null;  // the open form: { id, opened, before }, see saveForm()
let incoming = null; // the records of the file in the import preview
let message = null;  // { key, vars } or an error, shown above the list
let visit = 0;       // changes when the window opens or closes; an answer for an earlier visit is not shown
let saving = null;   // the running change: { visit }

// ---------- Page ----------
function render() {
  const locked = !records || Boolean(saving);
  renderFilters(records || []);
  renderStatistics(records);
  renderList(visibleRecords(records || [], readFilters()), records && (records.length ? 'noMatch' : 'noData'), { onEdit: openEditor, onDelete: deleteRecord });
  renderImport();
  setShown('editor', Boolean(editing));
  $('editor-title').textContent = T(editing?.opened ? 'editTitle' : 'newTitle');
  dialog.querySelectorAll('[data-rm-change]').forEach(button => { button.disabled = locked; });
  $('clear').disabled = locked || !records.length;
  $('export').disabled = !records;
  $('editor').inert = Boolean(saving);
  $('import-preview').inert = Boolean(saving);
  $('status-message').textContent = message ? show(message) : '';
  $('status-message').classList.toggle('rm-danger', message instanceof Error);
}
function showMessage(next) {
  message = next;
  render();
}
function showError(error) {
  if (!error.key) reportError(error, 'action'); // a mistake in the program, not a known problem
  showMessage(error.key ? error : textError('errUnexpected'));
}

function changeLanguage() {
  const form = readForm(); // still in the old language
  followLanguage();
  translate();
  writeForm(form);
  render();
}

// ---------- Opening and closing ----------
// Nothing typed or shown before may stay in the page.
function reset() {
  visit++;
  records = editing = incoming = message = null;
  clearFilters();
  writeForm();
  render();
}
async function load() {
  const current = ++visit;
  records = null;
  showMessage({ key: 'reading' });
  try {
    const list = await api.load();
    if (current !== visit) return;
    records = list;
    showMessage(saving && { key: 'stillSaving' });
  } catch (error) {
    if (current === visit) showError(error);
  }
}
function openWindow() {
  reset();
  dialog.showModal();
  load();
}
function closeWindow() {
  dialog.close();
  reset(); // the close event can be missing or late
}
function signedOut() {
  saving = null; // a running change belongs to the old account and must not lock the next one
  if (dialog.open) dialog.close();
  reset();
}

// ---------- Saving ----------
// Reads the newest list, applies the change to it and saves the result, so that changes made in another
// page or on another device are kept. Only what is saved elsewhere between the reading and the saving is still lost.
// change(list) returns the new list, or null to stop. It may throw a textError.
// Only one change runs at a time. It goes on when the window is closed, but not after signing out.
async function commit(change, done) {
  if (!records || saving) return;
  const task = saving = { visit };
  const isShown = () => task.visit === visit;
  showMessage({ key: 'saving' });
  try {
    const latest = await api.load();
    if (saving !== task) return; // signed out
    if (isShown()) records = latest;
    const next = change(latest, isShown());
    if (next && !sameList(next, latest)) await api.save(next);
    if (!isShown()) return;
    message = null;
    if (next) {
      records = next;
      done();
    }
  } catch (error) {
    if (isShown()) showError(error);
  } finally {
    if (saving === task) {
      saving = null;
      if (isShown()) render();
      else if (dialog.open) load(); // opened again in the meantime
    }
  }
}

// ---------- Form ----------
const newId = () => 'manual:' + (crypto.randomUUID?.() || Date.now().toString(36));

function openEditor(id) {
  const opened = records.find(item => item.id === id) || null;
  incoming = null;
  writeForm(opened || {});
  // The id is fixed here: saving again after a lost answer does not add a second record.
  editing = { id: opened?.id || newId(), opened, before: readForm() };
  render();
  $('name').focus();
}
function closeEditor() {
  editing = null;
  render();
}
function saveEditor(event) {
  event.preventDefault();
  if (!editing) return;
  const entry = { ...editing, form: readForm() };
  commit(list => saveForm(list, entry), () => {
    editing = null;
    message = { key: 'saved' };
  });
}

// ---------- Deleting ----------
function deleteRecord(id) {
  if (!window.confirm(T('confirmDelete'))) return;
  commit(list => list.filter(item => item.id !== id), () => {
    if (editing?.id === id) editing = null;
    message = { key: 'deleted' };
  });
}
function clearRecords() {
  const seen = records;
  let count = seen.length;
  const confirmed = () => window.confirm(T('confirmClear', { count }));
  if (!confirmed()) return;
  commit((list, isShown) => {
    if (!sameList(list, seen)) { // the user agreed to delete another list
      if (!isShown) return null;
      count = list.length;
      render();
      if (!confirmed()) return null;
    }
    return [];
  }, () => {
    if (editing?.opened) editing = null;
    message = { key: 'cleared', vars: { count } };
  });
}

// ---------- Files ----------
// The preview always belongs to the list that is shown.
function renderImport() {
  let merge = null;
  if (records && incoming) {
    try { merge = mergeImport(records, incoming); } catch (error) {
      incoming = null;
      message = error;
    }
  }
  renderPreview(merge);
}
async function readFile(file) {
  const current = visit;
  editing = incoming = message = null;
  let items = null, problem = null;
  try { items = parseFile(await file.text()); } catch (error) { problem = error; }
  if (current !== visit) return;
  if (problem) return showError(problem);
  incoming = items;
  render();
}
function confirmImport() {
  if (!incoming || !records) return;
  const items = incoming, preview = mergeImport(records, items);
  commit(list => {
    const merge = mergeImport(list, items);
    if (!sameMerge(merge, preview)) throw textError('errPreviewChanged');
    return merge.next;
  }, () => {
    incoming = null;
    message = { key: 'imported' };
  });
}
function cancelImport() {
  incoming = null;
  render();
}
function exportFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(toFile(records), null, 2) + '\n'], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'oooo_repositories_' + new Date().toLocaleDateString('sv-SE') + '.json'; // sv-SE: YYYY-MM-DD, local day
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- Start ----------
function bindEvents() {
  const onClick = (id, action) => $(id).addEventListener('click', action);
  document.getElementById('open-repository-management').addEventListener('click', openWindow);
  onClick('close', closeWindow);
  onClick('add', () => openEditor());
  onClick('export', exportFile);
  onClick('import', () => $('import-file').click());
  onClick('clear', clearRecords);
  onClick('cancel-edit', closeEditor);
  onClick('import-confirm', confirmImport);
  onClick('import-cancel', cancelImport);
  $('editor').addEventListener('submit', saveEditor);
  $('import-file').addEventListener('change', ({ target }) => {
    const [file] = target.files;
    if (file && records && !saving) readFile(file);
    target.value = ''; // the same file can be chosen again
  });
  $('search').addEventListener('input', render);
  ['category-filter', 'status-filter', 'tag-filter'].forEach(id => $(id).addEventListener('change', render));
  dialog.addEventListener('close', () => { if (!dialog.open) reset(); }); // closed by the page around it
  window.addEventListener('planner-language-change', changeLanguage);
  window.addEventListener('planner-auth-change', signedOut);
}
function init(ctx) {
  dialog = ctx.root;
  reportError = ctx.reportError;
  api = createRepositoryApi(ctx);
  setI18n(ctx.i18n);
  mountView(dialog);
  reset();
  bindEvents();
}

window.PlannerModules.register({ id: 'repository-management', name: '仓库管理', owner: '项目所有者', mount: '#repository-management-dialog', init });
