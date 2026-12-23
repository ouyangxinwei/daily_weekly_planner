// Project and customer overview: status distribution, progress, customers and recent activity.
import { button, dateText, el } from '../../shared/company-dom.js';
import { getLocalDateKey } from '../../shared/company-date.js';
import { parts } from '../../shared/company-parts.js';
import { getProjectCustomerOverview } from '../../rules/company-project-customer-overview.js';
import { openProjectById } from '../business-dialogs.js';
import { PROJECT_STATUSES } from '../business-editor.js';
import { openCustomer, showList, switchTab } from '../business-nav.js';
import { statusText, t } from '../business-text.js';
import { createPage, fill, kpi, loadSets, openRecord, progressTrack, RECORD_TYPE_LABELS } from './analysis-page.js';

const showProjects = filters => () => showList('projects', filters);
const showCustomers = () => { switchTab('customers'); parts.customers?.refresh(); };

function projectRow({ project, customer, progress, taskCompleted, taskTotal }) {
  const top = el('div', 'cw-pc-project-top');
  top.append(el('strong', '', project.title || '—'), el('span', '', progress + '%'));
  const summary = [customer?.title || '—', statusText(project.status), t('pcProjectTaskSummary') + ': ' + taskCompleted + '/' + taskTotal];
  const row = button('', 'cw-pc-project', () => openProjectById(project.id));
  row.append(top, progressTrack('cw-pc-track', 'cw-pc-fill', progress), el('p', 'cw-pc-meta', summary.join(' · ')));
  return row;
}

function customerRow({ customer, projectCount, activeProjectCount, followupCount }) {
  const row = button('', 'cw-pc-customer', () => openCustomer(customer.id));
  row.append(el('strong', '', customer.title || '—'), el('span', '', [
    t('pcCustomersWithProjects') + ': ' + projectCount,
    t('activeProjects') + ': ' + activeProjectCount,
    t('relatedFollowupCount') + ': ' + followupCount
  ].join(' · ')));
  return row;
}

function activityRow({ type, record }) {
  const recordType = type === 'followup' ? 'follow_up' : type;
  const row = button('', 'cw-pc-activity-item', () => openRecord(recordType, record));
  row.append(
    el('strong', '', record.title || '—'),
    el('span', '', t(RECORD_TYPE_LABELS[recordType]) + ' · ' + dateText(record.updated_at || record.created_at || record.record_date))
  );
  return row;
}

function render(data) {
  const metrics = getProjectCustomerOverview(data, getLocalDateKey());
  fill('cw-pc-kpis', [
    ['projects', metrics.totalProjects, showProjects({})],
    ['pcAverageProgress', metrics.averageProgress + '%', showProjects({})],
    ['pcCompletedProjects', metrics.completedProjects, showProjects({ status: 'completed' })],
    ['pcOverdueProjects', metrics.overdueProjects, showProjects({ due: 'overdue' })],
    ['pcCustomersWithProjects', metrics.customersWithProjects + '/' + metrics.totalCustomers, showCustomers],
    ['pcTaskCompletion', metrics.completedTasks + '/' + metrics.totalTasks, () => showList('tasks', { status: 'completed' })]
  ].map(card => kpi('cw-pc-kpi', ...card)));
  fill('cw-pc-status', PROJECT_STATUSES.map(status => kpi('cw-pc-status-card', status, metrics.statusCounts[status] || 0, showProjects({ status }))));
  fill('cw-pc-projects', metrics.projectRows.map(projectRow), 'cw-pc-empty', 'pcNoProjects');
  fill('cw-pc-customers', metrics.customerRows.map(customerRow), 'cw-pc-empty', 'pcNoCustomers');
  fill('cw-pc-activity', metrics.recentActivity.map(activityRow), 'cw-pc-empty', 'pcNoActivity');
}

export const projectCustomerPage = createPage({
  tab: 'projectCustomerOverview', panelId: 'cw-business-project-customer', panelClass: 'cw-project-customer-panel', prefix: 'cw-pc',
  markup: `
    <header class="cw-pc-heading">
      <div><h3 id="cw-pc-title"></h3><p id="cw-pc-subtitle"></p></div><button class="secondary" id="cw-pc-refresh" type="button"></button></header>
    <div id="cw-pc-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
    <section class="cw-pc-kpis" id="cw-pc-kpis"></section>
    <section class="cw-pc-section"><h4 id="cw-pc-status-title"></h4>
      <div class="cw-pc-status-grid" id="cw-pc-status"></div></section>
    <section class="cw-pc-section"><h4 id="cw-pc-progress-title"></h4>
      <div class="cw-pc-progress-list" id="cw-pc-projects"></div></section>
    <section class="cw-pc-section"><h4 id="cw-pc-customers-title"></h4>
      <div class="cw-pc-customer-list" id="cw-pc-customers"></div></section>
    <section class="cw-pc-section"><h4 id="cw-pc-activity-title"></h4>
      <div class="cw-pc-activity-list" id="cw-pc-activity"></div></section>
  `,
  labels: {
    title: 'pcOverviewTitle', subtitle: 'pcOverviewSubtitle', refresh: 'refresh', 'status-title': 'pcStatusDistribution',
    'progress-title': 'pcProgressOverview', 'customers-title': 'pcCustomers', 'activity-title': 'pcRecentActivity'
  },
  contents: ['kpis', 'status', 'projects', 'customers', 'activity'], loading: 'pcLoading', failed: 'pcLoadError',
  load: maxAgeMs => loadSets(['customer', 'project', 'task', 'follow_up'], maxAgeMs),
  render
});
