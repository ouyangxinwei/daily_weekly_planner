// Customer relationship health: who needs a follow-up and why.
import { button, dateText, el } from '../../shared/company-dom.js';
import { getLocalDateKey } from '../../shared/company-date.js';
import { getCustomerRelationshipHealth } from '../../rules/company-customer-health.js';
import { openProjectById } from '../business-dialogs.js';
import { openCustomer } from '../business-nav.js';
import { t } from '../business-text.js';
import { createPage, fill, kpi, loadSets, upperFirst } from './analysis-page.js';

const STALE_DAYS = 30;
const COUNTED_REASONS = ['overdue', 'withoutNextDate'];

function reasonList(reasons) {
  if (!reasons.length) return el('p', 'cw-customer-health-empty', t('customerHealthPriorityNone'));
  const list = el('ul', 'cw-customer-health-reasons');
  list.append(...reasons.map(({ key, count }) =>
    el('li', '', t('customerHealthReason' + upperFirst(key)) + (COUNTED_REASONS.includes(key) ? ' · ' + count : ''))));
  return list;
}

function customerCard(customer) {
  const head = el('div', 'cw-customer-health-card-head');
  head.append(
    button(customer.title, 'cw-customer-health-customer', () => openCustomer(customer.id)),
    el('span', 'cw-customer-health-priority', t('customerHealthPriority' + upperFirst(customer.priority)))
  );
  const meta = el('div', 'cw-customer-health-meta');
  meta.append(...[
    ['customerHealthProjects', customer.activeProjectCount],
    ['customerHealthPending', customer.pendingFollowups],
    ['customerHealthLastContact', dateText(customer.lastContact) || '—'],
    ['customerHealthNextContact', dateText(customer.nextFollowup) || '—']
  ].map(([key, value]) => el('span', '', t(key) + ': ' + value)));
  const card = el('article', 'cw-customer-health-card cw-customer-health-' + customer.priority);
  card.append(head, reasonList(customer.reasons), meta);
  if (customer.activeProjects.length) {
    const projects = el('div', 'cw-customer-health-projects');
    projects.append(...customer.activeProjects.map(project =>
      button(project.title, 'cw-customer-health-project-link', () => openProjectById(project.id))));
    card.append(projects);
  }
  return card;
}

function render(data) {
  const { metrics, rows } = getCustomerRelationshipHealth(data, getLocalDateKey(), STALE_DAYS);
  fill('cw-customer-health-kpis', [
    ['customerHealthCustomers', metrics.customers],
    ['customerHealthActiveProjects', metrics.customersWithActiveProjects],
    ['customerHealthOverdue', metrics.customersWithOverdueFollowups],
    ['customerHealthNoNextDate', metrics.customersWithPendingNoDate],
    ['customerHealthStale', metrics.staleCustomersWithProjects],
    ['customerHealthNoHistory', metrics.customersWithoutHistory]
  ].map(card => kpi('cw-customer-health-kpi', ...card)));
  fill('cw-customer-health-list', rows.map(customerCard), 'cw-customer-health-empty', 'customerHealthNoCustomers');
}

export const customerHealthPage = createPage({
  tab: 'customerHealth', panelId: 'cw-business-customer-health', panelClass: 'cw-customer-health-panel', prefix: 'cw-customer-health',
  markup: `
    <header class="cw-customer-health-heading">
      <div><h3 id="cw-customer-health-title"></h3><p id="cw-customer-health-subtitle"></p></div><button class="secondary" id="cw-customer-health-refresh" type="button"></button></header>
    <div id="cw-customer-health-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
    <section id="cw-customer-health-kpis" class="cw-customer-health-kpis"></section>
    <div id="cw-customer-health-list" class="cw-customer-health-list"></div><p id="cw-customer-health-note" class="cw-decision-note"></p>
  `,
  labels: { title: 'customerHealthTitle', subtitle: 'customerHealthSubtitle', refresh: 'customerHealthRefresh', note: 'customerHealthNote' },
  contents: ['kpis', 'list'], loading: 'customerHealthLoading', failed: 'customerHealthError',
  load: maxAgeMs => loadSets(['customer', 'project', 'follow_up'], maxAgeMs),
  render
});
