// DOM only: page shell and rendering.
import { createElement as el } from '../platform/shared/dom.js';
import { SYMBOLS, copy, getLanguage, locale, number, money, percent, signedMoney, changeClass, formatDate } from './stock-text.js';

const SHELL = `
<div class="stock-dashboard-head"><h2 class="stock-dashboard-title" data-stock-title>美股七巨头</h2><div class="stock-dashboard-meta"><span data-stock-status role="status" aria-live="polite">正在读取最近交易周行情…</span><span data-stock-time></span><button class="secondary" type="button" data-stock-refresh>立即刷新</button></div></div><p class="stock-period" data-stock-period></p><div class="stock-grid" data-stock-grid><p class="stock-loading">正在读取七只股票行情…</p></div><p class="stock-note" data-stock-note>日线行情可能延迟或暂时不可用，仅供信息参考，不构成投资建议。</p>
`;

// index.html only needs the empty mount section; markup that already exists is reused.
export function mountShell(host) {
  if (!host.querySelector('[data-stock-grid]')) host.innerHTML = SHELL;
}

function renderCard(stock, offline = false) {
  const labels = copy();
  const meta = SYMBOLS.find(item => item.symbol === stock.symbol) || { name: stock.name, zh: stock.name, ja: stock.name };
  const card = el('article', 'stock-card');
  const head = el('div', 'stock-card-head');
  const identity = el('div', 'stock-identity');
  identity.append(el('strong', 'stock-company', getLanguage() === 'zh' ? meta.zh : getLanguage() === 'ja' ? meta.ja : meta.name));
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
  (stock.days || []).forEach(day => {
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
  (stock.days || []).forEach(day => {
    const row = el('div', 'stock-detail-row');
    row.append(el('span', '', formatDate(day.date)));
    row.append(el('span', '', money(day.open, stock.currency)));
    row.append(el('span', '', money(day.high, stock.currency)));
    row.append(el('span', '', money(day.low, stock.currency)));
    row.append(el('span', '', money(day.close, stock.currency)));
    row.append(el('span', '', number(day.volume) ? new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(day.volume) : '—'));
    table.append(row);
  });
  details.append(table);
  card.append(details);
  if (offline) card.append(el('span', 'stock-offline-label', labels.cache));
  return card;
}
// status is a key of the text table, so a language change can show the same state again.
let last = [null, false, 'loading'];
export function renderAgain(host) { render(host, ...last); }
export function render(host, data, offline = false, status = 'updated') {
  last = [data, offline, status];
  const labels = copy();
  const grid = host.querySelector('[data-stock-grid]');
  grid.replaceChildren();
  const stocks = Array.isArray(data?.stocks) ? data.stocks : [];
  if (stocks.length) {
    stocks.forEach(stock => grid.append(renderCard(stock, offline)));
    const missing = data.missingSymbols || [];
    if (missing.length) grid.append(el('p', 'stock-missing', labels.partial + ': ' + missing.join(', ')));
    const start = data.periodStart || stocks.flatMap(s => s.days.map(d => d.date)).sort()[0];
    const end = data.periodEnd || stocks.flatMap(s => s.days.map(d => d.date)).sort().slice(-1)[0];
    host.querySelector('[data-stock-period]').textContent = labels.period + ': ' + formatDate(start) + ' – ' + formatDate(end) + ' (US Eastern)';
    host.querySelector('[data-stock-status]').textContent = offline ? labels[status] : labels[missing.length ? 'partial' : status];
    const updated = data.fetchedAt ? new Date(data.fetchedAt) : new Date();
    host.querySelector('[data-stock-time]').textContent = labels.lastUpdated + ': ' + new Intl.DateTimeFormat(locale(), {
      timeZone: 'Asia/Tokyo', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
    }).format(updated) + ' (JST)';
  } else {
    grid.append(el('p', 'stock-loading', labels[status]));
    host.querySelector('[data-stock-period]').textContent = '';
    host.querySelector('[data-stock-status]').textContent = labels[status];
    host.querySelector('[data-stock-time]').textContent = '';
  }
  host.querySelector('[data-stock-title]').textContent = labels.title;
  host.querySelector('[data-stock-note]').textContent = labels.note + ' ' + labels.source;
  const button = host.querySelector('[data-stock-refresh]');
  button.textContent = button.disabled ? labels.refreshing : labels.refresh;
}
