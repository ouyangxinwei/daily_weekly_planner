// Markup and rendering of the transaction and document lists. User actions go through `actions`.
import { root } from '../shared/company-context.js';
import { $, button, dateText, el, setOptions, showMessage } from '../shared/company-dom.js';
import { parts } from '../shared/company-parts.js';
import {
  CURRENCIES, DOCUMENT_STATUSES, DOCUMENT_TYPES, FILE_ACCEPT_ATTRIBUTE, TRANSACTION_DIRECTIONS, TRANSACTION_STATUSES,
  filterDocuments, filterTransactions, formatAmountMicros, parseAmountMicros, recordRelations, summarizeTransactions
} from '../rules/company-records-rules.js';
import { currentFilters, customerName, dataOf, filesOf, isTransactions, PAGE_SIZE, projectName, state, TABS } from './records-state.js';
import { t } from './records-text.js';

const LIST_PANEL = `
  <div class="cw-records-toolbar">
    <form id="cw-records-search" class="cw-search"><label class="sr-only" for="cw-records-query"></label><input id="cw-records-query" type="search" maxlength="100"><button class="secondary" id="cw-records-search-button" type="submit"></button></form><select id="cw-records-filter-a"></select><select id="cw-records-filter-b"></select><select id="cw-records-filter-c"></select><select id="cw-records-filter-customer"></select><button class="primary" id="cw-records-new" type="button"></button><button class="secondary" id="cw-records-refresh" type="button"></button></div>
  <div id="cw-records-summary" class="cw-records-summary"></div>
  <div id="cw-records-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
  <div id="cw-records-list" class="cw-business-list"></div>
  <nav id="cw-records-pagination" class="cw-pagination"></nav><p id="cw-records-footnote" class="cw-footnote"></p>
`;

const CASHFLOW_PANEL = `
  <div class="cw-cashflow-heading">
    <div><h3 id="cw-cashflow-title"></h3><p id="cw-cashflow-subtitle"></p></div>
    <div class="cw-cashflow-controls"><label for="cw-cashflow-currency" id="cw-cashflow-currency-label"></label><select id="cw-cashflow-currency"></select><button class="secondary" id="cw-cashflow-refresh" type="button"></button></div></div>
  <div id="cw-cashflow-summary" class="cw-cashflow-summary"></div>
  <div id="cw-cashflow-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
  <div id="cw-cashflow-chart" class="cw-cashflow-chart"></div><p id="cw-cashflow-note" class="cw-cashflow-note"></p>
`;

const EDITOR_DIALOG = `
  <form id="cw-records-form" class="cw-editor-form" novalidate>
    <div class="cw-dialog-head">
      <div><p class="cw-eyebrow" id="cw-records-editor-eyebrow"></p><h2 id="cw-records-editor-title"></h2></div><button class="close-btn" id="cw-records-editor-close" type="button">×</button></div>
    <div id="cw-records-fields" class="cw-form-grid"></div><p class="cw-form-error" id="cw-records-error" role="alert"></p>
    <div class="cw-dialog-actions"><button class="secondary" id="cw-records-cancel" type="button"></button><button class="primary" id="cw-records-save" type="submit"></button></div></form>
`;

const FILES_DIALOG = `
  <div class="cw-editor-form">
    <div class="cw-dialog-head">
      <div><p class="cw-eyebrow" id="cw-files-eyebrow"></p><h2 id="cw-files-title"></h2></div><button class="close-btn" id="cw-files-close" type="button">×</button></div><p class="cw-form-hint" id="cw-files-limit"></p>
    <div class="cw-files-upload"><input type="file" id="cw-files-input"><button class="primary" id="cw-files-upload" type="button"></button></div>
    <div id="cw-files-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
    <ul id="cw-files-list" class="cw-files-list"></ul></div>
`;

function section(tag, className, id, markup) {
  const node = el(tag, className);
  node.id = id;
  node.innerHTML = markup;
  return node;
}

// Adds the tabs, panels and dialogs. Returns false when the business navigation is not there yet.
export function mountRecords() {
  const nav = $('cw-business-nav');
  if (!nav || $('cw-records-panel')) return false;
  for (const key of TABS) {
    const tab = button(t(key), 'cw-business-tab', () => parts.business?.switchTab(key));
    tab.dataset.tab = key;
    tab.dataset.companyExtension = 'records';
    tab.setAttribute('aria-pressed', 'false');
    nav.append(tab);
  }
  const list = section('section', 'cw-panel cw-records-panel', 'cw-records-panel', LIST_PANEL);
  const cashflow = section('section', 'cw-panel cw-cashflow-panel', 'cw-cashflow-panel', CASHFLOW_PANEL);
  list.dataset.companyExtensionPanel = TABS.join(' ');
  list.hidden = cashflow.hidden = true;
  ($('cw-business-panel') || $('cw-customer-panel')).after(list, cashflow);
  root().append(
    section('dialog', 'cw-dialog', 'cw-records-editor', EDITOR_DIALOG),
    section('dialog', 'cw-dialog', 'cw-records-files', FILES_DIALOG)
  );
  $('cw-files-input').accept = FILE_ACCEPT_ATTRIBUTE;
  return true;
}

export function showPanels() {
  $('cw-records-panel').hidden = !state.tab || state.tab === 'cashflowTrends';
  $('cw-cashflow-panel').hidden = state.tab !== 'cashflowTrends';
}

export function feedback(message, kind) {
  showMessage(state.tab === 'cashflowTrends' ? 'cw-cashflow-feedback' : 'cw-records-feedback', message, kind);
}

export const hasError = () => $(state.tab === 'cashflowTrends' ? 'cw-cashflow-feedback' : 'cw-records-feedback').classList.contains('error');
export function showLoaded(count) {
  if (!hasError()) feedback(t('loaded') + ' · ' + count);
}

// ---------- Labels and filters ----------
export function updateTabLabels() {
  root().querySelectorAll('[data-company-extension="records"]').forEach(tab => { tab.textContent = t(tab.dataset.tab); });
}

const translated = values => values.map(value => [value, t(value)]);

export function updateListLabels() {
  const transactions = isTransactions(), filters = currentFilters();
  const query = $('cw-records-query');
  query.placeholder = t(transactions ? 'searchTransaction' : 'searchDocument');
  query.setAttribute('aria-label', query.placeholder);
  query.value = filters.query;
  $('cw-records-search-button').textContent = t('search');
  $('cw-records-new').textContent = '＋ ' + t(transactions ? 'newTransaction' : 'newDocument');
  $('cw-records-refresh').textContent = t('refresh');
  $('cw-records-footnote').textContent = t('footnote');

  const kind = $('cw-records-filter-a'), status = $('cw-records-filter-b');
  const currency = $('cw-records-filter-c'), customer = $('cw-records-filter-customer');
  if (transactions) {
    setOptions(kind, [['', t('allDirections')], ...translated(TRANSACTION_DIRECTIONS)], filters.direction);
    setOptions(status, [['', t('allStatus')], ...translated(TRANSACTION_STATUSES)], filters.status);
    setOptions(currency, [['', t('allCurrencies')], ...CURRENCIES.map(code => [code, code])], filters.currency);
  } else {
    setOptions(kind, [['', t('allTypes')], ...translated(DOCUMENT_TYPES)], filters.documentType);
    setOptions(status, [['', t('allStatus')], ...translated(DOCUMENT_STATUSES)], filters.status);
  }
  currency.hidden = !transactions;
  setOptions(customer, [['', t('allCustomers')], ...state.customers.map(item => [item.id, item.title])], filters.customerId);
  for (const select of [kind, status, currency, customer]) {
    select.setAttribute('aria-label', select.options[0]?.textContent || '');
  }
}

// ---------- List ----------
export function renderList(actions) {
  updateListLabels();
  const transactions = isTransactions(), filters = currentFilters();
  const records = transactions ? filterTransactions(state.transactions, filters) : filterDocuments(state.documents, filters);
  renderSummary(transactions ? records : null);

  const pages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  filters.offset = Math.min(filters.offset, (pages - 1) * PAGE_SIZE);
  $('cw-records-list').replaceChildren(...(records.length
    ? records.slice(filters.offset, filters.offset + PAGE_SIZE).map(record => recordCard(record, transactions, actions))
    : [emptyState(transactions, filters, actions)]));
  if (records.length) showLoaded(records.length);
  renderPagination(pages, filters, actions);
}

export function clearList() {
  $('cw-records-list').replaceChildren();
  renderSummary(null);
}

function emptyState(transactions, filters, actions) {
  const { offset, ...criteria } = filters;
  const filtered = Object.values(criteria).some(Boolean);
  const empty = el('div', 'cw-empty');
  empty.append(
    el('div', 'cw-empty-icon', '◇'),
    el('h3', '', t(filtered ? 'noMatches' : transactions ? 'noTransactions' : 'noDocuments')),
    el('p', '', t(transactions ? 'transactionHint' : 'documentHint')),
    button('＋ ' + t(transactions ? 'newTransaction' : 'newDocument'), 'primary', () => actions.edit())
  );
  return empty;
}

function renderPagination(pages, filters, actions) {
  const host = $('cw-records-pagination');
  host.replaceChildren();
  if (pages <= 1) return;
  const current = filters.offset / PAGE_SIZE + 1;
  const go = step => () => { filters.offset = Math.max(0, filters.offset + step * PAGE_SIZE); renderList(actions); };
  const previous = button(t('previous'), 'secondary', go(-1));
  const next = button(t('next'), 'secondary', go(1));
  previous.disabled = current <= 1;
  next.disabled = current >= pages;
  host.append(previous, el('span', '', current + ' / ' + pages), next);
}

// Totals per currency; null hides the block (documents have no totals).
function renderSummary(records) {
  const host = $('cw-records-summary');
  host.replaceChildren();
  host.hidden = !records;
  const rows = records ? summarizeTransactions(records) : [];
  if (!rows.length) return;
  for (const row of rows) {
    const money = micros => formatAmountMicros(micros, row.currency);
    const card = el('div', 'cw-records-summary-card');
    card.append(el('span', 'cw-records-summary-currency', row.currency));
    for (const [label, value, kind] of [
      ['completedIncome', money(row.income), 'income'],
      ['completedExpense', money(row.expense), 'expense'],
      ['net', money(row.net), row.net < 0n ? 'expense' : 'income'],
      ['plannedTotals', money(row.plannedIncome) + ' / ' + money(row.plannedExpense), '']
    ]) {
      const item = el('div', 'cw-records-summary-item');
      item.append(el('small', '', t(label)), el('strong', kind ? 'cw-amount-' + kind : '', value));
      card.append(item);
    }
    host.append(card);
  }
  host.append(el('p', 'cw-records-summary-note', t('summaryNote')));
}

function moneyText(record) {
  const micros = parseAmountMicros(record.amount);
  return micros === null ? '—' : record.currency + ' ' + formatAmountMicros(micros, record.currency);
}

function recordCard(record, transactions, actions) {
  const data = dataOf(record);
  const { customerId, projectId } = recordRelations(record);
  const card = el('article', 'cw-business-card cw-records-card');
  card.dataset.recordId = record.id;

  const meta = el('div', 'cw-customer-meta');
  meta.append(
    transactions ? el('span', 'cw-tag cw-direction-' + data.direction, t(data.direction)) : el('span', 'cw-tag', t(data.document_type || 'other')),
    el('span', 'cw-status', t(record.status))
  );
  if (customerName(customerId)) meta.append(button(customerName(customerId), 'cw-tag cw-relation-link', () => parts.business?.openCustomer(customerId)));
  if (projectName(projectId)) meta.append(button(projectName(projectId), 'cw-tag cw-relation-link', () => parts.business?.openProject(projectId)));
  const main = el('div', 'cw-business-main');
  main.append(el('h3', 'cw-customer-title', record.title), meta);

  const details = el('div', 'cw-business-details');
  const addDetail = (labelKey, value) => { if (value) details.append(el('span', '', t(labelKey) + ': ' + value)); };
  if (transactions) {
    details.append(el('strong', 'cw-records-amount cw-amount-' + data.direction, (data.direction === 'expense' ? '− ' : '+ ') + moneyText(record)));
    addDetail('transactionDate', dateText(record.record_date));
    addDetail('category', data.category);
  } else {
    addDetail('documentNumber', data.document_number);
    addDetail('issueDate', dateText(record.record_date));
    addDetail('dueDate', dateText(record.due_date));
  }
  if (data.notes) details.append(el('p', '', data.notes));

  const buttons = el('div', 'cw-card-actions');
  buttons.append(
    button(t('attachments') + ' (' + filesOf(record).length + ')', 'secondary', () => actions.attachments(record)),
    button(t('edit'), 'secondary', () => actions.edit(record)),
    button(t('delete'), 'cw-delete', () => actions.remove(record))
  );
  card.append(main, details, buttons);
  return card;
}
