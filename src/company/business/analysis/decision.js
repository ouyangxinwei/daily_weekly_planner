// Decision center: totals, amounts per currency, suggested actions and recent changes.
import { button, dateText, el } from '../../shared/company-dom.js';
import { getLocalDateKey } from '../../shared/company-date.js';
import { getBusinessDecisionReport } from '../../rules/company-decision-center.js';
import { CURRENCIES } from '../../rules/company-records-rules.js';
import { loadRecentActivity } from '../business-data.js';
import { eventTitle, statusChange } from '../business-dialogs.js';
import { fieldName, t } from '../business-text.js';
import { amountRows, createPage, fill, kpi, loadSets, openRecord, RECORD_TYPE_LABELS, upperFirst } from './analysis-page.js';

const ACTIVITY_RECORDS = 6; // each one costs a request
const ACTIVITY_LIMIT = 20;
const LIST_TYPES = { projects: 'project', tasks: 'task', followups: 'follow_up' };
const typeText = type => t(RECORD_TYPE_LABELS[type] || 'followup');
const time = value => Date.parse(value || '') || 0;

function currencyCard(currency, totals) {
  const card = el('article', 'cw-decision-currency');
  card.append(el('h5', '', currency), ...amountRows('cw-decision-finance-row', totals, currency, 'decision'));
  return card;
}

function actionCard({ key, priority, count, type, records }) {
  const head = el('div', 'cw-decision-action-head');
  head.append(el('strong', '', t('decision' + upperFirst(key))), el('span', 'cw-decision-priority', t('decision' + upperFirst(priority))));
  const card = el('article', 'cw-decision-action cw-decision-priority-' + priority);
  card.append(head, el('p', 'cw-decision-action-count', String(count)), ...records.slice(0, 3).map(record => {
    const row = button(record.title || '—', 'cw-decision-action-record', () => openRecord(LIST_TYPES[type], record));
    if (record.due_date) row.append(el('small', '', t('dueDate') + ': ' + dateText(record.due_date)));
    return row;
  }));
  return card;
}

function activityRow(event, records) {
  let detail = eventTitle(event);
  if (event.event_type === 'status_changed') detail += ': ' + statusChange(event);
  else if (event.changed_fields?.length) detail += ' · ' + event.changed_fields.map(fieldName).join(', ');
  const row = el('article', 'cw-decision-activity-item');
  row.append(
    el('strong', '', (event.title || '—') + ' · ' + typeText(event.record_type)),
    el('span', '', detail), el('time', '', dateText(event.occurred_at))
  );
  const record = event.event_type !== 'deleted' && records.find(item => item.id === event.record_id);
  if (record) row.append(button(t('decisionView'), 'cw-decision-inline-link', () => openRecord(record.record_type, record)));
  return row;
}

function recordRow(record) {
  const row = button('', 'cw-decision-record', () => openRecord(record.record_type, record));
  row.append(el('strong', '', record.title || '—'), el('span', '', typeText(record.record_type) + ' · ' + dateText(record.updated_at || record.created_at)));
  return row;
}

function render(data) {
  const { metrics, finance, recommendations, recentActivity, recentRecords } = getBusinessDecisionReport(data, getLocalDateKey());
  fill('cw-decision-kpis', [
    ['decisionCustomers', metrics.customers],
    ['decisionActiveProjects', metrics.activeProjects],
    ['decisionOpenTasks', metrics.openTasks],
    ['decisionPendingFollowups', metrics.pendingFollowups],
    ['decisionTransactions', metrics.transactions]
  ].map(card => kpi('cw-decision-kpi', ...card)));
  fill('cw-decision-finance', CURRENCIES.map(currency => currencyCard(currency, finance[currency])));
  fill('cw-decision-actions', recommendations.map(actionCard), 'cw-decision-empty', 'decisionNoActions');
  fill('cw-decision-activity', recentActivity.map(event => activityRow(event, recentRecords)), 'cw-decision-empty', 'decisionNoActivity');
  fill('cw-decision-records', recentRecords.map(recordRow), 'cw-decision-empty', 'decisionNoRecords');
}

export const decisionPage = createPage({
  tab: 'decisionCenter', panelId: 'cw-business-decision', panelClass: 'cw-decision-panel', prefix: 'cw-decision',
  markup: `
    <header class="cw-decision-heading">
      <div><h3 id="cw-decision-title"></h3><p id="cw-decision-subtitle"></p></div><button class="secondary" id="cw-decision-refresh" type="button"></button></header>
    <div id="cw-decision-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
    <section id="cw-decision-kpis" class="cw-decision-kpis"></section>
    <section class="cw-decision-section"><h4 id="cw-decision-finance-title"></h4>
      <div id="cw-decision-finance" class="cw-decision-finance"></div><p id="cw-decision-finance-note" class="cw-decision-note"></p></section>
    <section class="cw-decision-section"><h4 id="cw-decision-actions-title"></h4>
      <div id="cw-decision-actions" class="cw-decision-actions"></div></section>
    <section class="cw-decision-section"><h4 id="cw-decision-activity-title"></h4>
      <div id="cw-decision-activity" class="cw-decision-activity"></div></section>
    <section class="cw-decision-section"><h4 id="cw-decision-records-title"></h4>
      <div id="cw-decision-records" class="cw-decision-records"></div></section>
  `,
  labels: {
    title: 'decisionTitle', subtitle: 'decisionSubtitle', refresh: 'decisionRefresh', 'finance-title': 'decisionFinanceTitle',
    'finance-note': 'decisionFinanceNote', 'actions-title': 'decisionActionsTitle',
    'activity-title': 'decisionActivityTitle', 'records-title': 'decisionRecordsTitle'
  },
  contents: ['kpis', 'finance', 'actions', 'activity', 'records'], loading: 'decisionLoading', failed: 'decisionLoadError',
  async load(maxAgeMs) {
    const sets = await loadSets(['customer', 'project', 'task', 'follow_up', 'transaction'], maxAgeMs);
    const changedAt = record => time(record.updated_at || record.created_at || record.record_date);
    const latest = [...sets.customers, ...sets.projects, ...sets.tasks, ...sets.followups]
      .sort((a, b) => changedAt(b) - changedAt(a)).slice(0, ACTIVITY_RECORDS);
    const activity = (await Promise.all(latest.map(record => loadRecentActivity(record.id)))).flat()
      .sort((a, b) => time(b.occurred_at) - time(a.occurred_at)).slice(0, ACTIVITY_LIMIT);
    return { ...sets, activity };
  },
  render
});
