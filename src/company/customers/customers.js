// Customers: the first Company part. Loads, filters and edits customer records.
import { createRequest } from '../shared/company-api.js';
import { auth, isCompanyWorkspace, onAuthChange, root } from '../shared/company-context.js';
import { $ } from '../shared/company-dom.js';
import { parts } from '../shared/company-parts.js';
import { errorKey, t } from './customers-text.js';
import { clearCustomers, mountShell, readForm, renderCustomers, setFeedback, setSessionMessage, showEditor, updateLabels } from './customers-view.js';

const PAGE_SIZE = 20;
const state = {
  verifiedFor: '', loaded: false, items: [], total: 0, offset: 0, query: '', businessType: '', status: '',
  editing: null, busy: false, reloadPending: false, relationSummaries: {},
  session: 0              // changes on sign-in and sign-out; replies to earlier reads are then dropped
};

const request = createRequest('website', {
  loginRequired: () => 'loginRequired',
  wrongProject: () => 'wrongProject',
  network: () => 'networkFailed',
  failure: code => code
});
const customerPath = id => '/customers/' + encodeURIComponent(id);
const loadRelations = customers => parts.business?.loadCustomerRelations(customers) ?? {};
const showText = (key, kind) => setFeedback(() => t(key), kind);
const showError = error => showText(errorKey(error), 'error');

// ---------- Loading ----------
function render() {
  if (state.loaded) renderCustomers(state, PAGE_SIZE, { edit: openEditor, remove: deleteCustomer, page: changePage });
}

async function verifySession() {
  const account = auth();
  if (!account) {
    state.verifiedFor = '';
    setSessionMessage(() => t('loginRequired'), 'warning');
    showText('accountHint');
    return false;
  }
  if (state.verifiedFor === account.username) return true;
  setSessionMessage(() => t('verifying'));
  setFeedback(() => '');
  try {
    const result = await request('/auth/verify', 'POST', {});
    if (!result?.authenticated) throw new Error('verifyFailed');
    state.verifiedFor = account.username;
    setSessionMessage(() => t('connected') + ' · ' + account.username, 'success');
    return true;
  } catch (error) {
    state.verifiedFor = '';
    setSessionMessage(() => t(errorKey(error)), 'warning');
    return false;
  }
}

// A filter or page change while loading is remembered and read right afterwards.
// Returns the text key of the reason when the customers could not be read.
async function loadCustomers() {
  if (state.busy) { state.reloadPending = true; return ''; }
  let failed = '';
  state.busy = true;
  $('cw-refresh').disabled = true;
  try {
    do {
      state.reloadPending = false;
      failed = await readCustomers();
    } while (state.reloadPending);
  } finally {
    state.busy = false;
    $('cw-refresh').disabled = false;
  }
  return failed;
}

async function readCustomers() {
  const { session } = state;
  const outdated = () => state.reloadPending || session !== state.session; // other filters or another account
  if (!await verifySession()) return '';
  showText('loading');
  try {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(state.offset) });
    if (state.query) params.set('q', state.query);
    if (state.businessType) params.set('business_type', state.businessType);
    if (state.status) params.set('status', state.status);
    const result = await request('/customers?' + params.toString());
    const items = Array.isArray(result?.items) ? result.items : [];
    if (outdated()) return '';
    const relationSummaries = await loadRelations(items);
    if (outdated()) return '';
    Object.assign(state, { loaded: true, items, total: Number(result?.total || 0), relationSummaries });
    if (state.total) showText('loaded');
    else setFeedback(() => '');
    render();
    return '';
  } catch (error) {
    if (outdated()) return '';
    showError(error);
    return errorKey(error);
  }
}

// After a change: its result and, when the list could not be read again, the reason.
async function reloadAfter(doneKey) {
  parts.business?.invalidateRelations();
  const failed = await loadCustomers();
  setFeedback(() => [doneKey, failed].filter(Boolean).map(t).join(' '), failed ? 'error' : 'success');
}

function changePage(step) {
  state.offset = Math.max(0, state.offset + step * PAGE_SIZE);
  loadCustomers();
}

function resetFilters() {
  Object.assign(state, { query: '', businessType: '', status: '', offset: 0 });
  for (const id of ['cw-search', 'cw-business-filter', 'cw-status-filter']) $(id).value = '';
}

// ---------- Editing ----------
function openEditor(customer = null) {
  state.editing = customer;
  showEditor(customer);
}

function closeEditor() {
  $('cw-editor').close();
  state.editing = null;
}

async function saveCustomer(event) {
  event.preventDefault();
  const saveButton = $('cw-save');
  saveButton.disabled = true;
  $('cw-form-error').textContent = '';
  try {
    const payload = readForm(state.editing?.data);
    const updating = Boolean(state.editing);
    if (updating) {
      await request(customerPath(state.editing.id), 'PATCH', payload);
    } else {
      await request('/customers', 'POST', payload);
      state.offset = 0;
      state.query = '';
      $('cw-search').value = '';
    }
    closeEditor();
    await reloadAfter(updating ? 'updated' : 'added');
  } catch (error) {
    $('cw-form-error').textContent = t(errorKey(error));
  } finally {
    saveButton.disabled = false;
  }
}

async function deleteCustomer(customer) {
  if (!window.confirm(t('confirmDelete') + '\n' + customer.title)) return;
  try {
    await request(customerPath(customer.id), 'DELETE');
    if (state.items.length === 1 && state.offset > 0) state.offset = Math.max(0, state.offset - PAGE_SIZE);
    await reloadAfter('deleted');
  } catch (error) {
    showError(error);
  }
}

// ---------- Used by the other Company parts ----------
async function focusCustomer(id) {
  const { session } = state;
  try {
    const customer = await request(customerPath(id));
    if (!customer?.id) throw new Error('RECORD_NOT_FOUND');
    const relationSummaries = await loadRelations([customer]);
    if (session !== state.session) return;
    resetFilters();
    Object.assign(state, { loaded: true, items: [customer], total: 1, relationSummaries });
    render();
    setFeedback(() => '');
    requestAnimationFrame(() => root().querySelector('[data-customer-id="' + CSS.escape(String(id)) + '"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  } catch (error) {
    showError(error);
  }
}

function showAllCustomers() {
  resetFilters();
  loadCustomers();
}

// ---------- Lifecycle ----------
function bindEvents() {
  root().addEventListener('click', event => {
    const id = event.target.id;
    if (id === 'cw-new') openEditor();
    else if (id === 'cw-refresh') { parts.business?.invalidateRelations(); loadCustomers(); }
    else if (id === 'cw-editor-close' || id === 'cw-cancel' || id === 'cw-editor') closeEditor(); // 'cw-editor' is the backdrop
  });
  const onFilter = (id, type, read) => $(id).addEventListener(type, event => {
    event.preventDefault();
    read();
    state.offset = 0;
    loadCustomers();
  });
  onFilter('cw-search-form', 'submit', () => { state.query = $('cw-search').value.trim(); });
  onFilter('cw-business-filter', 'change', () => { state.businessType = $('cw-business-filter').value; });
  onFilter('cw-status-filter', 'change', () => { state.status = $('cw-status-filter').value; });
  $('cw-editor-form').addEventListener('submit', saveCustomer);

  // Nothing of the previous account may stay visible.
  onAuthChange(() => {
    state.session++;
    Object.assign(state, { verifiedFor: '', loaded: false, items: [], total: 0, offset: 0, relationSummaries: {} });
    clearCustomers();
    if (isCompanyWorkspace()) loadCustomers();
    else if (!auth()) setSessionMessage(() => t('loginRequired'), 'warning');
  });
  window.addEventListener('planner-language-change', () => { updateLabels(); render(); });
}

export function init() {
  mountShell();
  updateLabels();
  bindEvents();
  parts.customers = Object.freeze({ version: '1.0.0', refresh: loadCustomers, focusCustomer, showAllCustomers });
  if (isCompanyWorkspace()) loadCustomers();
  else setSessionMessage(() => t('chooseWorkspace'));
}

// Called when the company workspace is entered again.
export function activate() {
  if (!isCompanyWorkspace()) return;
  state.verifiedFor = '';
  loadCustomers();
}
