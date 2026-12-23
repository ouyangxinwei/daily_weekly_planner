// Customer page markup and rendering. No requests; user actions go through `actions`.
import { root, translate } from '../shared/company-context.js';
import { $, button, el } from '../shared/company-dom.js';
import { parts } from '../shared/company-parts.js';
import { businessLabel, label, statusLabel } from './customers-text.js';

const SHELL = `
  <div class="cw-shell">
    <header class="cw-header"><div><p class="cw-eyebrow">BUSINESS WORKSPACE</p><h2>个人公司网站</h2><p class="cw-subtitle">从客户资料开始，逐步管理贸易、软件开发与电商业务。</p></div><button class="secondary" id="cw-refresh" type="button">刷新</button></header>
    <div class="cw-session" id="cw-session" role="status" aria-live="polite"></div>
    <section class="cw-overview" aria-label="客户概况"><div class="cw-stat"><span>客户总数</span><strong id="cw-total">—</strong></div><div class="cw-stat"><span>当前显示</span><strong id="cw-showing">—</strong></div><div class="cw-stat"><span>业务类型</span><strong>贸易 · 软件 · 电商</strong></div></section>
    <section class="cw-panel">
      <div class="cw-toolbar">
        <form id="cw-search-form" class="cw-search"><label class="sr-only" for="cw-search">搜索客户</label><input id="cw-search" type="search" maxlength="100" placeholder="搜索客户名称"><button class="secondary" type="submit">搜索</button></form>
        <select id="cw-business-filter" aria-label="业务类型筛选"><option value="">全部业务类型</option><option value="trade">贸易</option><option value="software">软件开发</option><option value="ecommerce">电子商务</option></select>
        <select id="cw-status-filter" aria-label="客户状态筛选"><option value="">全部状态</option><option value="active">合作中</option><option value="prospect">潜在客户</option><option value="inactive">暂停合作</option></select>
        <button class="primary" id="cw-new" type="button">＋ 新增客户</button>
      </div>
      <div class="cw-feedback" id="cw-feedback" role="status" aria-live="polite"></div>
      <div class="cw-customer-list" id="cw-customer-list"></div><nav class="cw-pagination" id="cw-pagination" aria-label="客户列表分页"></nav>
    </section>
    <p class="cw-footnote">客户资料独立保存在公司业务数据库中，不会进入计划模块的云端备份。</p>
  </div>
  <dialog class="cw-dialog" id="cw-editor"><form class="cw-editor-form" id="cw-editor-form">
    <div class="cw-dialog-head"><div><p class="cw-eyebrow">CUSTOMER PROFILE</p><h2 id="cw-editor-title">新增客户</h2></div><button class="close-btn" id="cw-editor-close" type="button" aria-label="关闭">×</button></div>
    <div class="cw-form-grid">
      <div class="field cw-field-wide"><label for="cw-title">客户名称 *</label><input id="cw-title" maxlength="300" required placeholder="公司或客户名称"></div>
      <div class="field"><label for="cw-business-type">业务类型</label><select id="cw-business-type"><option value="trade">贸易</option><option value="software">软件开发</option><option value="ecommerce">电子商务</option></select></div>
      <div class="field"><label for="cw-status">客户状态</label><select id="cw-status"><option value="prospect">潜在客户</option><option value="active">合作中</option><option value="inactive">暂停合作</option></select></div>
      <div class="field"><label for="cw-contact">联系人</label><input id="cw-contact" maxlength="160"></div>
      <div class="field"><label for="cw-email">电子邮箱</label><input id="cw-email" type="email" maxlength="254"></div>
      <div class="field"><label for="cw-phone">电话</label><input id="cw-phone" maxlength="80"></div>
      <div class="field"><label for="cw-website">网站</label><input id="cw-website" type="url" maxlength="500" placeholder="https://"></div>
      <div class="field cw-field-wide"><label for="cw-address">地址</label><input id="cw-address" maxlength="500"></div>
      <div class="field cw-field-wide"><label for="cw-notes">备注</label><textarea id="cw-notes" maxlength="5000" rows="4"></textarea></div>
    </div>
    <p class="cw-form-error" id="cw-form-error" role="alert"></p>
    <div class="cw-dialog-actions"><button class="secondary" id="cw-cancel" type="button">取消</button><button class="primary" id="cw-save" type="submit">保存客户</button></div>
  </form></dialog>`;

const RELATION_GROUPS = [['projects', 'relatedProjects'], ['tasks', 'relatedTasks'], ['followups', 'relatedFollowups']];
const PREVIEW_COUNT = 3;

export function mountShell() {
  const host = root();
  if (host.childElementCount) return;
  host.classList.add('cw-root');
  host.innerHTML = SHELL;
}

function setMessage(id, baseClass, message, kind) {
  const host = $(id);
  if (!host) return;
  host.textContent = message;
  host.className = baseClass + (kind ? ' ' + kind : '');
}
export const setFeedback = (message = '', kind = '') => setMessage('cw-feedback', 'cw-feedback', message, kind);
export const setSessionMessage = (message, kind = '') => setMessage('cw-session', 'cw-session', message, kind);
export const clearCustomers = () => $('cw-customer-list').replaceChildren();

const dataOf = customer => customer?.data && typeof customer.data === 'object' ? customer.data : {};

function emptyState(filtered, actions) {
  const empty = el('div', 'cw-empty');
  empty.append(
    el('div', 'cw-empty-icon', '◇'),
    el('h3', '', filtered ? '没有找到符合条件的客户' : '还没有客户资料'),
    el('p', '', '新增第一位客户，开始建立你的业务资料库。'),
    button('＋ 新增客户', 'primary', () => actions.edit())
  );
  return empty;
}

function relationText(type, record) {
  let text = record.title || '—';
  if (type === 'projects' && record.data?.progress_percent !== undefined) text += ' · ' + record.data.progress_percent + '%';
  else if (type === 'tasks') text += ' · ' + (record.status || '');
  else if (type === 'followups' && record.record_date) text += ' · ' + new Date(record.record_date).toLocaleDateString();
  return text;
}

function relationGroup(type, labelKey, relations) {
  const records = relations[type] || [];
  const group = el('div', 'cw-customer-relation-group');
  group.append(el('strong', '', label(labelKey)));
  if (!records.length) {
    group.append(el('span', 'cw-related-empty', label(relations.failed ? 'relationLoadFailed' : 'noRelatedRecords')));
    return group;
  }
  const list = el('ul');
  for (const record of records.slice(0, PREVIEW_COUNT)) {
    const shortcut = button(relationText(type, record), 'cw-related-preview-button', () => parts.business?.openRelatedRecord(type, record));
    shortcut.dataset.relatedRecordId = String(record.id);
    shortcut.dataset.relatedRecordType = type;
    shortcut.setAttribute('aria-label', shortcut.textContent);
    const item = el('li');
    item.append(shortcut);
    list.append(item);
  }
  group.append(list);
  if (records.length > PREVIEW_COUNT) group.append(el('span', 'cw-related-more', '+' + (records.length - PREVIEW_COUNT)));
  return group;
}

function relationsPanel(relations) {
  const panel = el('section', 'cw-customer-relations');
  const counts = el('div', 'cw-relation-counts');
  for (const [type, labelKey] of RELATION_GROUPS) {
    const item = el('span', 'cw-relation-count');
    item.append(el('strong', '', relations.failed ? '—' : String(relations[type]?.length || 0)), ' ' + label(labelKey));
    counts.append(item);
  }
  panel.append(el('h4', '', label('relatedOverview')), counts,
    ...RELATION_GROUPS.map(([type, labelKey]) => relationGroup(type, labelKey, relations)));
  return panel;
}

function customerCard(customer, relations, actions) {
  const data = dataOf(customer);
  const card = el('article', 'cw-customer');
  card.dataset.customerId = String(customer.id);

  const main = el('div', 'cw-customer-main');
  const meta = el('div', 'cw-customer-meta');
  meta.append(
    el('span', 'cw-tag', businessLabel(customer.business_type)),
    el('span', 'cw-status status-' + (customer.status || 'none'), statusLabel(customer.status))
  );
  if (data.contact_name) meta.append(el('span', '', translate('联系人：') + data.contact_name));
  main.append(el('h3', 'cw-customer-title', customer.title), meta);

  const details = el('div', 'cw-customer-details');
  for (const value of [data.email, data.phone, data.website]) if (value) details.append(el('span', '', value));

  const buttons = el('div', 'cw-card-actions');
  buttons.append(
    button(label('viewProjects'), 'secondary', () => parts.business?.showCustomerProjects(customer.id)),
    button(label('viewFollowups'), 'secondary', () => parts.business?.showCustomerFollowups(customer.id)),
    button(label('attachments'), 'secondary', () => parts.records?.openAttachments(customer)),
    button(label('activityHistory'), 'secondary', () => parts.business?.openActivityHistory(customer)),
    button('编辑', 'secondary', () => actions.edit(customer)),
    button('删除', 'cw-delete', () => actions.remove(customer))
  );
  card.append(main, details, relationsPanel(relations), buttons);
  return card;
}

function renderPagination(state, pageSize, actions) {
  const host = $('cw-pagination');
  host.replaceChildren();
  const pages = Math.max(1, Math.ceil(state.total / pageSize));
  const current = Math.floor(state.offset / pageSize) + 1;
  if (pages <= 1) return;
  const previous = button('上一页', 'secondary', () => actions.page(-1));
  const next = button('下一页', 'secondary', () => actions.page(1));
  previous.disabled = current <= 1;
  next.disabled = current >= pages;
  host.append(previous, el('span', '', current + ' / ' + pages), next);
}

export function renderCustomers(state, pageSize, actions) {
  const host = $('cw-customer-list');
  if (!host) return;
  const none = { projects: [], tasks: [], followups: [] };
  host.replaceChildren(...(state.items.length
    ? state.items.map(customer => customerCard(customer, state.relationSummaries?.[customer.id] || none, actions))
    : [emptyState(Boolean(state.query || state.businessType || state.status), actions)]));
  $('cw-total').textContent = String(state.total);
  $('cw-showing').textContent = String(state.items.length);
  renderPagination(state, pageSize, actions);
}

// ---------- Editor ----------
// Form field id -> key in customer.data
const DATA_FIELDS = {
  'cw-contact': 'contact_name', 'cw-email': 'email', 'cw-phone': 'phone',
  'cw-website': 'website', 'cw-address': 'address', 'cw-notes': 'notes'
};

export function showEditor(customer) {
  const data = dataOf(customer);
  $('cw-editor-title').textContent = customer ? '编辑客户' : '新增客户';
  $('cw-title').value = customer?.title || '';
  $('cw-business-type').value = customer?.business_type || 'trade';
  $('cw-status').value = customer?.status || 'prospect';
  for (const [id, key] of Object.entries(DATA_FIELDS)) $(id).value = data[key] || '';
  $('cw-form-error').textContent = '';
  $('cw-editor').showModal();
  $('cw-title').focus();
}

// Reads and checks the editor form; throws an Error with the message to show.
export function readForm() {
  const title = $('cw-title').value.trim();
  const data = Object.fromEntries(Object.entries(DATA_FIELDS).map(([id, key]) => [key, $(id).value.trim()]));
  if (!title) throw new Error('请填写客户名称。');
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw new Error('请填写有效的电子邮箱。');
  if (data.website && !/^https?:\/\/[^\s]+$/i.test(data.website)) throw new Error('网站地址必须以 http:// 或 https:// 开头。');
  return { title, business_type: $('cw-business-type').value, status: $('cw-status').value, data };
}
