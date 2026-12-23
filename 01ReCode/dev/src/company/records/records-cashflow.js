// Monthly cashflow of the last 12 months, one currency at a time.
import { $, el, setOptions } from '../shared/company-dom.js';
import { CURRENCIES, formatAmountMicros, getMonthlyCashflow } from '../rules/company-records-rules.js';
import { state } from './records-state.js';
import { dateLocale, t } from './records-text.js';

const MONTHS = 12;

export const clearCashflow = () => $('cw-cashflow-chart').replaceChildren();

export function updateCashflowLabels() {
  $('cw-cashflow-title').textContent = t('cashflowTitle');
  $('cw-cashflow-subtitle').textContent = t('cashflowSubtitle');
  $('cw-cashflow-currency-label').textContent = t('currency');
  $('cw-cashflow-refresh').textContent = t('refresh');
  $('cw-cashflow-note').textContent = t('cashflowNote');
  setOptions($('cw-cashflow-currency'), CURRENCIES.map(code => [code, code]), state.cashflowCurrency);
}

export function renderCashflow() {
  updateCashflowLabels();
  const { currency, periods, totals } = getMonthlyCashflow(state.cashflowTransactions, state.cashflowCurrency, new Date(), MONTHS);
  const money = micros => formatAmountMicros(micros, currency);

  $('cw-cashflow-summary').replaceChildren(...[
    ['cashflowIncome', money(totals.income), 'cw-amount-income'],
    ['cashflowExpense', money(totals.expense), 'cw-amount-expense'],
    ['cashflowNet', money(totals.net), totals.net < 0n ? 'cw-amount-expense' : 'cw-amount-income'],
    ['cashflowPlanned', money(totals.plannedIncome) + ' / ' + money(totals.plannedExpense), '']
  ].map(([label, value, className]) => {
    const card = el('article', 'cw-cashflow-kpi');
    card.append(el('small', '', t(label)), el('strong', className, value));
    return card;
  }));

  const max = periods.flatMap(period => [period.income, period.expense]).reduce((a, b) => (a > b ? a : b), 0n);
  const chart = $('cw-cashflow-chart');
  chart.replaceChildren(...periods.map(period => monthRow(period, max, money)));
  if (!totals.completedCount) chart.prepend(el('p', 'cw-cashflow-empty', t('cashflowNoData')));
}

function monthRow(period, max, money) {
  const [year, month] = period.key.split('-').map(Number);
  const heading = el('div', 'cw-cashflow-month-heading');
  heading.append(
    el('strong', '', new Date(year, month - 1, 1).toLocaleDateString(dateLocale(), { year: 'numeric', month: 'short' })),
    el('span', '', period.completedCount + ' ' + t('cashflowCount'))
  );
  const row = el('article', 'cw-cashflow-month');
  row.append(heading, amountLine('income', 'cashflowIncome', period.income, max, money), amountLine('expense', 'cashflowExpense', period.expense, max, money));
  return row;
}

function amountLine(kind, label, amount, max, money) {
  const text = el('div', 'cw-cashflow-line-meta');
  text.append(el('span', '', t(label)), el('strong', 'cw-amount-' + kind, money(amount)));
  const fill = el('span', 'cw-cashflow-fill cw-cashflow-fill-' + kind);
  fill.style.width = (max > 0n ? Number(amount * 10000n / max) / 100 : 0) + '%';
  const track = el('div', 'cw-cashflow-track');
  track.append(fill);
  const line = el('div', 'cw-cashflow-line');
  line.append(text, track);
  return line;
}
