// Customer page markup and rendering. No requests; user actions go through `actions`.
import { root } from '../shared/company-context.js';
import { $, button, dateText, el, showMessage } from '../shared/company-dom.js';
import { parts } from '../shared/company-parts.js';
import { BUSINESS_TYPES, businessLabel, STATUSES, statusLabel, t } from './customers-text.js';

// data-text, data-placeholder and data-label name the text of an element; updateLabels() fills them in.
const options = keys => keys.map(key => `<option value="${key}" data-text="${key}"></option>`).join('');
const field = (id, key, input, wide = '') =>
  `<div class="field${wide && ' cw-field-wide'}"><label for="${id}" data-text="${key}"></label>${input}</div>`;

const SHELL = `
  <div class="cw-shell">
    <header class="cw-header"><div><p class="cw-eyebrow" data-text="eyebrow"></p><h2 data-text="title"></h2><p class="cw-subtitle" data-text="subtitle"></p></div><button class="secondary" id="cw-refresh" type="button" data-text="refresh"></button></header>
    <div class="cw-session" id="cw-session" role="status" aria-live="polite"></div>
    <section class="cw-overview" data-label="overview"><div class="cw-stat"><span data-text="total"></span><strong id="cw-total">—</strong></div><div class="cw-stat"><span data-text="showing"></span><strong id="cw-showing">—</strong></div><div class="cw-stat"><span data-text="businessType"></span><strong data-text="allTypesShort"></strong></div></section>
    <section class="cw-panel">
      <div class="cw-toolbar">
        <form id="cw-search-form" class="cw-search"><label class="sr-only" for="cw-search" data-text="searchCustomers"></label><input id="cw-search" type="search" maxlength="100" data-placeholder="searchHint"><button class="secondary" type="submit" data-text="search"></button></form>
        <select id="cw-business-filter" data-label="filterType"><option value="" data-text="allTypes"></option>${options(BUSINESS_TYPES)}</select>
        <select id="cw-status-filter" data-label="filterStatus"><option value="" data-text="allStatuses"></option>${options(STATUSES)}</select>
        <button class="primary" id="cw-new" type="button" data-text="addCustomer"></button>
      </div>
      <div class="cw-feedback" id="cw-feedback" role="status" aria-live="polite"></div>
      <div class="cw-customer-list" id="cw-customer-list"></div><nav class="cw-pagination" id="cw-pagination" data-label="pagination"></nav>
    </section>
    <p class="cw-footnote" data-text="footnote"></p>
  </div>
  <dialog class="cw-dialog" id="cw-editor"><form class="cw-editor-form" id="cw-editor-form">
    <div class="cw-dialog-head"><div><p class="cw-eyebrow" data-text="editorEyebrow"></p><h2 id="cw-editor-title"></h2></div><button class="close-btn" id="cw-editor-close" type="button" data-label="close">×</button></div>
    <div class="cw-form-grid">
      <div class="field cw-field-wide"><label for="cw-title"><span data-text="name"></span> *</label><input id="cw-title" maxlength="300" required data-placeholder="nameHint"></div>
      ${field('cw-business-type', 'businessType', `<select id="cw-business-type">${options(BUSINESS_TYPES)}</select>`)}
      ${field('cw-status', 'status', `<select id="cw-status">${options(['prospect', 'active', 'inactive'])}</select>`)}
      ${field('cw-contact', 'contact', '<input id="cw-contact" maxlength="160">')}
      ${field('cw-email', 'email', '<input id="cw-email" type="email" maxlength="254">')}
      ${field('cw-phone', 'phone', '<input id="cw-phone" maxlength="80">')}
      ${field('cw-website', 'website', '<input id="cw-website" type="url" maxlength="500" placeholder="https://">')}
      ${field('cw-address', 'address', '<input id="cw-address" maxlength="500">', 'wide')}
      ${field('cw-notes', 'notes', '<textarea id="cw-notes" maxlength="5000" rows="4"></textarea>', 'wide')}
    </div>
    <p class="cw-form-error" id="cw-form-error" role="alert"></p>
    <div class="cw-dialog-actions"><button class="secondary" id="cw-cancel" type="button" data-text="cancel"></button><button class="primary" id="cw-save" type="submit" data-text="save"></button></div>
  </form></dialog>`;

const RELATION_GROUPS = [['projects', 'relatedProjects'], ['tasks', 'relatedTasks'], ['followups', 'relatedFollowups']];
const PREVIEW_COUNT = 3;

export function mountShell() {
  const host = root();
  if (host.childElementCount) return;
  host.classList.add('cw-root');
  // Every part of Company has its own texts. Without this, a customer named like a text of the app
  // would be shown translated.
  host.dataset.noTranslate = '';
  host.innerHTML = SHELL;
}

// ---------- Labels and messages ----------
// Messages are given as functions, so that they can be shown again in another language.
const messages = {};
function show(id, text, kind, baseClass) {
  messages[id] = () => showMessage(id, text(), kind, baseClass);
  messages[id]();
}
export const setFeedback = (text, kind) => show('cw-feedback', text, kind);
export const setSessionMessage = (text, kind) => show('cw-session', text, kind, 'cw-session');

export function updateLabels() {
  const each = (name, apply) => root().querySelectorAll('[data-' + name + ']').forEach(node => apply(node, t(node.dataset[name])));
  each('text', (node, text) => { node.textContent = text; });
  each('placeholder', (node, text) => { node.placeholder = text; });
  each('label', (node, text) => node.setAttribute('aria-label', text));
  root().setAttribute('aria-label', t('title'));
  Object.values(messages).forEach(showAgain => showAgain());
}

export function clearCustomers() {
  for (const id of ['cw-customer-list', 'cw-pagination']) $(id).replaceChildren();
  for (const id of ['cw-total', 'cw-showing']) $(id).textContent = '—';
}

const dataOf = customer => customer?.data && typeof customer.data === 'object' ? customer.data : {};

function emptyState(filtered, actions) {
  const empty = el('div', 'cw-empty');
  empty.append(
    el('div', 'cw-empty-icon', '◇'),
    el('h3', '', t(filtered ? 'noMatches' : 'noCustomers')),
    el('p', '', t('addHint')),
    button(t('addCustomer'), 'primary', () => actions.edit())
  );
  return empty;
}

function relationText(type, record) {
  let text = record.title || '—';
  if (type === 'projects' && record.data?.progress_percent !== undefined) text += ' · ' + record.data.progress_percent + '%';
  else if (type === 'tasks') text += ' · ' + parts.business?.statusText(record.status);
  else if (type === 'followups' && record.record_date) text += ' · ' + dateText(record.record_date);
  return text;
}

function relationGroup(type, labelKey, relations) {
  const records = relations[type] || [];
  const group = el('div', 'cw-customer-relation-group');
  group.append(el('strong', '', t(labelKey)));
  if (!records.length) {
    group.append(el('span', 'cw-related-empty', t(relations.failed ? 'relationLoadFailed' : 'noRelatedRecords')));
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
    item.append(el('strong', '', relations.failed ? '—' : String(relations[type]?.length || 0)), ' ' + t(labelKey));
    counts.append(item);
  }
  panel.append(el('h4', '', t('relatedOverview')), counts,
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
  if (data.contact_name) meta.append(el('span', '', t('contactPrefix') + data.contact_name));
  main.append(el('h3', 'cw-customer-title', customer.title), meta);

  const details = el('div', 'cw-customer-details');
  for (const value of [data.email, data.phone, data.website]) if (value) details.append(el('span', '', value));

  const buttons = el('div', 'cw-card-actions');
  buttons.append(
    button(t('viewProjects'), 'secondary', () => parts.business?.showCustomerProjects(customer.id)),
    button(t('viewFollowups'), 'secondary', () => parts.business?.showCustomerFollowups(customer.id)),
    button(t('attachments'), 'secondary', () => parts.records?.openAttachments(customer)),
    button(t('activityHistory'), 'secondary', () => parts.business?.openActivityHistory(customer)),
    button(t('edit'), 'secondary', () => actions.edit(customer)),
    button(t('delete'), 'cw-delete', () => actions.remove(customer))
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
  const previous = button(t('previous'), 'secondary', () => actions.page(-1));
  const next = button(t('next'), 'secondary', () => actions.page(1));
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
  $('cw-editor-title').textContent = t(customer ? 'editCustomer' : 'newCustomer');
  $('cw-title').value = customer?.title || '';
  $('cw-business-type').value = customer?.business_type || 'trade';
  $('cw-status').value = customer?.status || 'prospect';
  for (const [id, key] of Object.entries(DATA_FIELDS)) $(id).value = data[key] || '';
  $('cw-form-error').textContent = '';
  $('cw-editor').showModal();
  $('cw-title').focus();
}

// Reads and checks the editor form; throws an Error with the text key of the reason.
// `previous` is the saved data: fields that are not in the form are kept.
export function readForm(previous) {
  const title = $('cw-title').value.trim();
  const typed = Object.entries(DATA_FIELDS).map(([id, key]) => [key, $(id).value.trim()]);
  const data = { ...previous, ...Object.fromEntries(typed) };
  if (!title) throw new Error('nameRequired');
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw new Error('emailInvalid');
  if (data.website && !/^https?:\/\/[^\s]+$/i.test(data.website)) throw new Error('websiteInvalid');
  return { title, business_type: $('cw-business-type').value, status: $('cw-status').value, data };
}
