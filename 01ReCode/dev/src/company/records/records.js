// Records: the third Company part. Transactions, documents, attachments and cashflow.
import { isCompanyWorkspace, onAuthChange } from '../shared/company-context.js';
import { $ } from '../shared/company-dom.js';
import { parts } from '../shared/company-parts.js';
import { FILE_MAX_BYTES, groupFilesByParent, sortByBusinessDate } from '../rules/company-records-rules.js';
import { fetchAll, fetchShared, request } from './records-api.js';
import { clearCashflow, renderCashflow, updateCashflowLabels } from './records-cashflow.js';
import { closeEditor, openEditor, readForm } from './records-editor.js';
import { initFiles, openAttachments } from './records-files.js';
import { clearRecords, currentFilters, filesOf, isTransactions, state, TABS } from './records-state.js';
import { t } from './records-text.js';
import { clearList, feedback, hasError, mountRecords, renderList, showLoaded, showPanels, updateListLabels, updateTabLabels } from './records-view.js';

const recordPath = record => '/records/' + encodeURIComponent(record.id);
const byTitle = (a, b) => String(a.title).localeCompare(String(b.title));
const listActions = { edit: openEditor, remove: removeRecord, attachments: openAttachments };

function render() {
  if (state.tab === 'cashflowTrends') {
    renderCashflow();
    showLoaded(state.cashflowTransactions.length);
  } else if (state.tab) renderList(listActions);
}

// ---------- Loading ----------
function setLoading(busy) {
  state.busy = busy;
  $('cw-records-refresh').disabled = busy;
  $('cw-cashflow-refresh').disabled = busy;
}

async function loadCashflow() {
  const session = state.session;
  const transactions = await fetchAll('transaction');
  if (session !== state.session) return;
  state.cashflowTransactions = transactions;
  if (state.tab !== 'cashflowTrends') return;
  feedback('');
  render();
}

async function loadList(tab) {
  const session = state.session;
  // One after another, to stay well inside the company-api rate limit.
  const customers = await fetchShared('customer');
  const projects = await fetchShared('project');
  const records = await fetchAll(tab === 'transactions' ? 'transaction' : 'document');
  const files = await fetchAll('file');
  if (session !== state.session) return;
  state.customers = customers.sort(byTitle);
  state.projects = projects.sort(byTitle);
  state[tab] = sortByBusinessDate(records);
  state.filesByParent = groupFilesByParent(files);
  feedback('');
  if (state.tab === tab) render();
}

// Returns the reason when the records could not be read.
async function load() {
  if (!state.tab) return '';
  if (state.busy) { state.reloadPending = true; return ''; }
  const { tab, session } = state;
  setLoading(true);
  feedback(t('loading'));
  try {
    await (tab === 'cashflowTrends' ? loadCashflow() : loadList(tab));
    return '';
  } catch (error) {
    if (session !== state.session) return '';
    const reason = error.message || t('failed');
    feedback(reason, 'error');
    return reason;
  } finally {
    setLoading(false);
    if (session !== state.session) feedback('');
    // The tab changed or another load was asked for while this one was running.
    if (state.reloadPending || (state.tab && state.tab !== tab)) {
      state.reloadPending = false;
      load();
    }
  }
}

// ---------- Saving and deleting ----------
// After a change: its result and, when the records could not be read again, the reason.
async function reloadAfter(doneKey) {
  parts.business?.invalidateRelations();
  const failed = await load();
  feedback([t(doneKey), failed].filter(Boolean).join(' '), failed ? 'error' : 'success');
}

async function saveEditor(event) {
  event.preventDefault();
  const message = $('cw-records-error'), saveButton = $('cw-records-save');
  message.textContent = '';
  saveButton.disabled = true;
  try {
    const payload = readForm();
    if (state.editing?.id) {
      const { record_type, ...changes } = payload; // the type of a saved record never changes
      await request(recordPath(state.editing), 'PATCH', changes);
    } else {
      await request('/records', 'POST', payload);
    }
    closeEditor();
    await reloadAfter('saved');
  } catch (error) {
    message.textContent = error.message || t('failed');
  } finally {
    saveButton.disabled = false;
  }
}

async function removeRecord(record) {
  if (filesOf(record).length) { feedback(t('hasAttachments'), 'error'); return; }
  if (!window.confirm(t(isTransactions() ? 'confirmDeleteTransaction' : 'confirmDeleteDocument') + '\n' + record.title)) return;
  try {
    await request(recordPath(record), 'DELETE');
    await reloadAfter('deleted');
  } catch (error) {
    feedback(error.code === 'RECORD_IN_USE_OR_INVALID_RELATION' ? t('hasAttachments') : error.message || t('failed'), 'error');
  }
}

// ---------- Lifecycle ----------
function setFilter(key, value) {
  const filters = currentFilters();
  filters[key] = value;
  filters.offset = 0;
  render();
}

function bindEvents() {
  const on = (id, type, handler) => $(id).addEventListener(type, handler);
  on('cw-records-search', 'submit', event => { event.preventDefault(); setFilter('query', $('cw-records-query').value.trim()); });
  on('cw-records-filter-a', 'change', event => setFilter(isTransactions() ? 'direction' : 'documentType', event.target.value));
  on('cw-records-filter-b', 'change', event => setFilter('status', event.target.value));
  on('cw-records-filter-c', 'change', event => setFilter('currency', event.target.value)); // hidden for documents
  on('cw-records-filter-customer', 'change', event => setFilter('customerId', event.target.value));
  on('cw-records-new', 'click', () => openEditor());
  on('cw-records-refresh', 'click', load);
  on('cw-cashflow-refresh', 'click', load);
  on('cw-cashflow-currency', 'change', event => { state.cashflowCurrency = event.target.value; renderCashflow(); });
  on('cw-records-form', 'submit', saveEditor);
  on('cw-records-editor-close', 'click', closeEditor);
  on('cw-records-cancel', 'click', closeEditor);
  on('cw-records-editor', 'click', event => { if (event.target.id === 'cw-records-editor') closeEditor(); }); // backdrop

  window.addEventListener('company-business-tab-change', event => showTab(event.detail?.tab));
  window.addEventListener('planner-language-change', () => {
    updateTabLabels();
    if (state.tab && hasError()) load(); // shows the message again
    else render();
  });
  onAuthChange(() => {
    clearRecords();
    clearList();
    clearCashflow();
    if (state.tab) updateListLabels(); // its filters name customers
    if (isCompanyWorkspace()) load();
  });
}

// Called for every Company tab; tabs of the other parts only hide the panels here.
function showTab(tab) {
  const changed = state.tab !== tab;
  state.tab = TABS.includes(tab) ? tab : '';
  showPanels();
  if (!state.tab) return;
  if (state.tab === 'cashflowTrends') {
    updateCashflowLabels();
    if (changed) clearCashflow();
  } else {
    updateListLabels();
    if (changed) clearList();
  }
  load();
}

export function init() {
  if (!mountRecords()) return;
  bindEvents();
  initFiles({ onChange: render });
  parts.records = Object.freeze({ version: '1.1.0', reload: load, openAttachments, maxFileBytes: FILE_MAX_BYTES });
}
