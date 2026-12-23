// Business overview: totals, items that need attention and the latest records.
import { button, dateText, el } from '../../shared/company-dom.js';
import { getLocalDateKey } from '../../shared/company-date.js';
import { parts } from '../../shared/company-parts.js';
import { getBusinessOverviewMetrics, getRecentBusinessRecords } from '../../rules/company-overview-metrics.js';
import { showList, switchTab } from '../business-nav.js';
import { dataOf } from '../business-state.js';
import { statusText, t } from '../business-text.js';
import { createPage, fill, kpi, loadSets, openRecord } from './analysis-page.js';

const showCustomers = () => { switchTab('customers'); parts.customers?.showAllCustomers(); };

function recentText(type, record) {
  const status = statusText(record.status), progress = dataOf(record).progress_percent;
  if (type === 'project') return status + (progress !== undefined ? ' · ' + progress + '%' : '');
  if (type === 'task') return status + (record.due_date ? ' · ' + dateText(record.due_date) : '');
  return (record.record_date ? dateText(record.record_date) + ' · ' : '') + status;
}

function recentGroup(type, titleKey, records) {
  const group = el('section', 'cw-overview-recent-group');
  const recent = getRecentBusinessRecords(records, 3);
  group.append(el('h4', '', t(titleKey)), ...recent.map(record => {
    const item = button('', 'cw-overview-record', () => openRecord(type, record));
    item.append(el('strong', '', record.title || '—'), el('span', 'cw-overview-record-meta', recentText(type, record)));
    return item;
  }));
  if (!recent.length) group.append(el('p', 'cw-overview-empty', t('noRecent')));
  return group;
}

function render(data) {
  const metrics = getBusinessOverviewMetrics(data, getLocalDateKey());
  fill('cw-overview-kpis', [
    ['customersTotal', metrics.customers, showCustomers],
    ['activeProjects', metrics.activeProjects, () => showList('projects', { status: 'active' })],
    ['unfinishedTasks', metrics.unfinishedTasks, () => showList('tasks', { status: '__open__' })],
    ['pendingFollowups', metrics.pendingFollowups, () => showList('followups', { status: 'pending' })]
  ].map(card => kpi('cw-overview-kpi', ...card)));
  fill('cw-overview-attention', [
    ['overdueTasksCount', metrics.overdueTasks, () => showList('tasks', { due: 'overdue' })],
    ['dueTodayCount', metrics.dueTodayTasks, () => showList('tasks', { status: '__open__', due: 'today' })],
    ['dueNext7Count', metrics.next7Tasks, () => showList('tasks', { status: '__open__', due: 'next7' })],
    ['overdueFollowups', metrics.overdueFollowups, () => showList('followups', { status: 'pending', due: 'overdue' })]
  ].map(card => kpi('cw-overview-alert', ...card)));
  fill('cw-overview-recent', [
    recentGroup('project', 'recentProjects', data.projects),
    recentGroup('task', 'recentTasks', data.tasks),
    recentGroup('follow_up', 'recentFollowups', data.followups)
  ]);
}

export const overviewPage = createPage({
  tab: 'overview', panelId: 'cw-business-overview', panelClass: 'cw-overview-panel', prefix: 'cw-overview',
  markup: `
    <header class="cw-overview-heading">
      <div><h3 id="cw-overview-title"></h3><p id="cw-overview-subtitle"></p></div><button class="secondary" id="cw-overview-refresh" type="button"></button></header>
    <div id="cw-overview-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
    <section class="cw-overview-kpis" id="cw-overview-kpis"></section><h3 class="cw-overview-section-title" id="cw-overview-attention-title"></h3>
    <section class="cw-overview-attention" id="cw-overview-attention"></section><h3 class="cw-overview-section-title" id="cw-overview-recent-title"></h3>
    <section class="cw-overview-recent" id="cw-overview-recent"></section>
  `,
  labels: {
    title: 'overviewTitle', subtitle: 'overviewSubtitle', refresh: 'refresh', 'attention-title': 'needsAttention',
    'recent-title': () => [t('recentProjects'), t('recentTasks'), t('recentFollowups')].join(' · ')
  },
  contents: ['kpis', 'attention', 'recent'], loading: 'overviewLoading', failed: 'overviewError',
  load: maxAgeMs => loadSets(['customer', 'project', 'task', 'follow_up'], maxAgeMs),
  render
});
