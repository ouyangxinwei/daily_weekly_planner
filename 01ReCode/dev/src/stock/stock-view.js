// DOM only: page shell and rendering.
import { createElement } from '../platform/shared/dom.js';
import { copy, companyName, money, percent, signedMoney, changeClass, compactNumber, formatDate, japanTime } from './stock-text.js';

const el = (tag, className, text) => createElement(tag, { className, text });

const SHELL = `
<div class="stock-dashboard-head"><h2 class="stock-dashboard-title" data-stock-title></h2><div class="stock-dashboard-meta"><span data-stock-status role="status" aria-live="polite"></span><span data-stock-time></span><button class="secondary" type="button" data-stock-refresh></button></div></div><p class="stock-period" data-stock-period></p><div class="stock-grid" data-stock-grid></div><p class="stock-note" data-stock-note></p>
`;

export function mountShell(host) {
  host.setAttribute('data-no-translate', ''); // every text comes from stock-text.js
  host.innerHTML = SHELL;
}

function renderCard(stock, outdated) {
  const labels = copy();
  const card = el('article', 'stock-card');
  const head = el('div', 'stock-card-head');
  const identity = el('div', 'stock-identity');
  identity.append(el('strong', 'stock-company', companyName(stock)));
  identity.append(el('span', 'stock-symbol', stock.symbol));
  head.append(identity);
  const daily = el('span', 'stock-change ' + changeClass(stock.dayChangePercent), labels.daily + ' ' + percent(stock.dayChangePercent));
  head.append(daily);
  card.append(head);
  const priceRow = el('div', 'stock-price-row');
  priceRow.append(el('span', 'stock-price-label', labels.latest));
  priceRow.append(el('strong', 'stock-price', money(stock.latestClose, stock.currency)));
  card.append(priceRow);
  const weekRow = el('div', 'stock-week-change');
  weekRow.append(el('span', '', labels.weekly + ' ' + signedMoney(stock.weekChange, stock.currency)));
  weekRow.append(el('strong', changeClass(stock.weekChangePercent), percent(stock.weekChangePercent)));
  card.append(weekRow);
  if (stock.isProvisional) card.append(el('p', 'stock-provisional', '◷ ' + labels.provisional));
  const days = el('div', 'stock-days');
  days.append(el('div', 'stock-days-heading', labels.days));
  const list = el('div', 'stock-days-list');
  stock.days.forEach(day => {
    const row = el('div', 'stock-day-row');
    row.append(el('span', 'stock-day-date', formatDate(day.date, true)));
    row.append(el('strong', 'stock-day-close', money(day.close, stock.currency)));
    row.append(el('span', 'stock-day-change ' + changeClass(day.changePercent), percent(day.changePercent)));
    list.append(row);
  });
  days.append(list);
  card.append(days);
  const details = el('details', 'stock-details');
  details.append(el('summary', '', labels.detail));
  const table = el('div', 'stock-detail-table');
  const header = el('div', 'stock-detail-row stock-detail-header');
  [labels.date, labels.open, labels.high, labels.low, labels.close, labels.volume].forEach(label => header.append(el('span', '', label)));
  table.append(header);
  stock.days.forEach(day => {
    const row = el('div', 'stock-detail-row');
    row.append(el('span', '', formatDate(day.date)));
    row.append(el('span', '', money(day.open, stock.currency)));
    row.append(el('span', '', money(day.high, stock.currency)));
    row.append(el('span', '', money(day.low, stock.currency)));
    row.append(el('span', '', money(day.close, stock.currency)));
    row.append(el('span', '', compactNumber(day.volume)));
    table.append(row);
  });
  details.append(table);
  card.append(details);
  if (outdated) card.append(el('span', 'stock-offline-label', labels.cache));
  return card;
}
function renderStocks(host, data, outdated) {
  const labels = copy();
  const grid = host.querySelector('[data-stock-grid]');
  grid.replaceChildren(...data.stocks.map(stock => renderCard(stock, outdated)));
  const missing = data.missingSymbols || [];
  if (missing.length) grid.append(el('p', 'stock-missing', labels.partial + ': ' + missing.join(', ')));
  const dates = data.stocks.flatMap(stock => stock.days.map(day => day.date)).sort();
  host.querySelector('[data-stock-period]').textContent =
    labels.period + ': ' + formatDate(data.periodStart || dates[0]) + ' – ' + formatDate(data.periodEnd || dates.at(-1)) + ' (US Eastern)';
  host.querySelector('[data-stock-time]').textContent = labels.lastUpdated + ': ' + japanTime(data.fetchedAt);
}

function renderMessage(host, message) {
  host.querySelector('[data-stock-grid]').replaceChildren(el('p', 'stock-loading', message));
  host.querySelector('[data-stock-period]').textContent = '';
  host.querySelector('[data-stock-time]').textContent = '';
}

// What is on the page, kept so that a language change can show the same state again.
// status:   a key of the text table (loading, updated, cached, offline, failed).
// outdated: the data is shown although it should have been read again; the cards say so.
let shown = { status: 'loading' };
export function renderAgain(host) { render(host, shown); }

export function render(host, state) {
  shown = state;
  const { data, status, outdated = false } = state;
  const labels = copy();
  if (data) renderStocks(host, data, outdated);
  else renderMessage(host, labels[status]);
  const partial = !outdated && data?.missingSymbols?.length;
  host.querySelector('[data-stock-status]').textContent = labels[partial ? 'partial' : status];
  host.setAttribute('aria-label', labels.region);
  host.querySelector('[data-stock-title]').textContent = labels.title;
  host.querySelector('[data-stock-note]').textContent = labels.note + ' ' + labels.source;
  const button = host.querySelector('[data-stock-refresh]');
  button.textContent = button.disabled ? labels.refreshing : labels.refresh;
}
