// Customers: the first Company part. Loads, filters and edits customer records.
import { createRequest } from '../shared/company-api.js';
import { auth, isCompanyWorkspace, root, translate } from '../shared/company-context.js';
import { $ } from '../shared/company-dom.js';
import { parts } from '../shared/company-parts.js';
import { apiMessage } from './customers-text.js';
import { clearCustomers, mountShell, readForm, renderCustomers, setFeedback, setSessionMessage, showEditor } from './customers-view.js';

const PAGE_SIZE = 20;
const state = {
  verifiedFor: '', items: [], total: 0, offset: 0, query: '', businessType: '', status: '',
  editing: null, busy: false, reloadPending: false, relationSummaries: {}
};

const request = createRequest('website', {
  loginRequired: () => '请先在计划工作区登录现有账号，再进入个人公司网站。',
  wrongProject: () => '个人公司网站固定使用慢慢计划的 Supabase 项目。请恢复正确的项目 URL 后重新登录。',
  network: () => '无法连接公司网站服务，请检查网络后重试。',
  failure: apiMessage
});
const customerPath = id => '/customers/' + encodeURIComponent(id);
const loadRelations = customers => parts.business?.loadCustomerRelations(customers) ?? {};

// ---------- Loading ----------
const render = () => renderCustomers(state, PAGE_SIZE, { edit: openEditor, remove: deleteCustomer, page: changePage });

async function verifySession() {
  const account = auth();
  if (!account) {
    state.verifiedFor = '';
    setSessionMessage('请先在计划工作区使用现有账号登录，再进入个人公司网站。', 'warning');
    setFeedback('公司网站使用慢慢计划现有账号，不需要重新注册。');
    clearCustomers();
    return false;
  }
  if (state.verifiedFor === account.username) return true;
  setSessionMessage('正在验证当前账号…');
  setFeedback('');
  try {
    const result = await request('/auth/verify', 'POST', {});
    if (!result?.authenticated) throw new Error('账号验证失败，请重新登录。');
    state.verifiedFor = account.username;
    setSessionMessage(translate('已连接公司业务数据库') + ' · ' + account.username, 'success');
    return true;
  } catch (error) {
    state.verifiedFor = '';
    setSessionMessage(error.message || '账号验证失败。', 'warning');
    return false;
  }
}

// A filter or page change while loading is remembered and read right afterwards.
async function loadCustomers() {
  if (state.busy) { state.reloadPending = true; return; }
  state.busy = true;
  $('cw-refresh').disabled = true;
  try {
    do {
      state.reloadPending = false;
      await readCustomers();
    } while (state.reloadPending);
  } finally {
    state.busy = false;
    $('cw-refresh').disabled = false;
  }
}

async function readCustomers() {
  if (!await verifySession()) return;
  setFeedback('正在读取客户资料…');
  try {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(state.offset) });
    if (state.query) params.set('q', state.query);
    if (state.businessType) params.set('business_type', state.businessType);
    if (state.status) params.set('status', state.status);
    const result = await request('/customers?' + params.toString());
    if (state.reloadPending) return; // the filters have changed: this list is out of date
    state.items = Array.isArray(result?.items) ? result.items : [];
    state.total = Number(result?.total || 0);
    state.relationSummaries = await loadRelations(state.items);
    setFeedback(state.total ? '客户资料已加载。' : '');
    render();
  } catch (error) {
    setFeedback(error.message || '读取客户资料失败。', 'error');
  }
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
    parts.business?.invalidateRelations();
    await loadCustomers();
    setFeedback(updating ? '客户资料已更新。' : '客户已新增。', 'success');
  } catch (error) {
    $('cw-form-error').textContent = error.message || '保存失败，请稍后重试。';
  } finally {
    saveButton.disabled = false;
  }
}

async function deleteCustomer(customer) {
  if (!window.confirm(translate('确定删除客户吗？此操作无法撤销。') + '\n' + customer.title)) return;
  try {
    await request(customerPath(customer.id), 'DELETE');
    parts.business?.invalidateRelations();
    if (state.items.length === 1 && state.offset > 0) state.offset = Math.max(0, state.offset - PAGE_SIZE);
    await loadCustomers();
    setFeedback('客户已删除。', 'success');
  } catch (error) {
    setFeedback(error.message || '删除失败，请稍后重试。', 'error');
  }
}

// ---------- Used by the other Company parts ----------
async function focusCustomer(id) {
  try {
    const customer = await request(customerPath(id));
    if (!customer?.id) throw new Error('Customer not found');
    resetFilters();
    state.items = [customer];
    state.total = 1;
    state.relationSummaries = await loadRelations([customer]);
    render();
    setFeedback('');
    requestAnimationFrame(() => root().querySelector('[data-customer-id="' + CSS.escape(String(id)) + '"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  } catch (error) {
    setFeedback(error.message || '读取客户资料失败。', 'error');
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

  window.addEventListener('planner-auth-change', () => {
    state.verifiedFor = '';
    if (isCompanyWorkspace()) loadCustomers();
    else if (!auth()) setSessionMessage('请先在计划工作区登录。', 'warning');
  });
  window.addEventListener('planner-language-change', () => { if (isCompanyWorkspace()) render(); });
}

export function init() {
  mountShell();
  bindEvents();
  parts.customers = Object.freeze({ version: '1.0.0', refresh: loadCustomers, focusCustomer, showAllCustomers });
  if (isCompanyWorkspace()) loadCustomers();
  else setSessionMessage('选择「个人公司网站」工作区即可开始管理客户。');
}

// Called when the company workspace is entered again.
export function activate() {
  if (!isCompanyWorkspace()) return;
  state.verifiedFor = '';
  loadCustomers();
}
