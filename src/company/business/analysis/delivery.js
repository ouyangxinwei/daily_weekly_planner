// Delivery analysis: actual progress compared with a linear plan between start and target date.
import { button, dateText, el } from '../../shared/company-dom.js';
import { getLocalDateKey } from '../../shared/company-date.js';
import { getProjectDeliveryAnalysis } from '../../rules/company-project-delivery-analysis.js';
import { openProjectById } from '../business-dialogs.js';
import { statusText, t } from '../business-text.js';
import { createPage, fill, kpi, loadSets, progressTrack, upperFirst } from './analysis-page.js';

const DATE_ISSUES = { missing_dates: 'deliveryDateIssueMissing', invalid_dates: 'deliveryDateIssueInvalid', date_order: 'deliveryDateIssueOrder' };

function riskText({ overdue, risk }) {
  if (overdue) return t('deliveryOverdueLabel');
  if (risk === 'completed') return t('deliveryCompletedLabel');
  if (risk === 'incomplete') return t('deliveryIncompleteLabel');
  return t('deliveryRisk' + upperFirst(risk));
}

function progressItem(labelKey, percent, kind) {
  const line = el('div', 'cw-delivery-progress-label');
  line.append(el('span', '', t(labelKey)), el('strong', '', percent + '%'));
  const item = el('div', 'cw-delivery-progress-item');
  item.append(line, progressTrack('cw-delivery-track', 'cw-delivery-fill cw-delivery-fill-' + kind, percent));
  return item;
}

function projectCard(row) {
  const { project, risk, overdue, variance } = row;
  const head = el('div', 'cw-delivery-card-head');
  head.append(
    button(project.title || '—', 'cw-delivery-project-title', () => openProjectById(project.id)),
    el('span', 'cw-delivery-badge cw-delivery-' + (overdue ? 'overdue' : risk), riskText(row))
  );
  const dates = (dateText(project.record_date) || '—') + ' – ' + (dateText(project.due_date) || '—');
  const card = el('article', 'cw-delivery-card' + (overdue ? ' is-overdue' : '') + (risk === 'high' ? ' is-high-risk' : ''));
  card.append(head, el('p', 'cw-delivery-meta', statusText(project.status) + ' · ' + t('deliveryStartDate') + ': ' + dates));
  if (row.dateIssue) {
    card.append(el('p', 'cw-delivery-issue', t(DATE_ISSUES[row.dateIssue])));
    return card;
  }
  const bars = el('div', 'cw-delivery-progress-grid');
  bars.append(progressItem('deliveryPlanProgress', row.plannedProgress, 'planned'), progressItem('deliveryActualProgress', row.actualProgress, 'actual'));
  const difference = variance === null ? '—' : (variance > 0 ? '+' : '') + variance + ' pp';
  card.append(bars, el('p', 'cw-delivery-variance',
    t('deliveryVariance') + ': ' + difference + (risk === 'completed' ? '' : ' · ' + t('deliveryRisk') + ': ' + riskText(row))));
  return card;
}

function render(data) {
  const { metrics, rows } = getProjectDeliveryAnalysis(data, getLocalDateKey());
  fill('cw-delivery-kpis', [
    ['deliveryTotal', metrics.totalProjects],
    ['deliveryOnTrack', metrics.onTrack],
    ['deliveryBehind', metrics.behind],
    ['deliveryOverdue', metrics.overdue],
    ['deliveryIncomplete', metrics.incomplete]
  ].map(card => kpi('cw-delivery-kpi', ...card)));
  fill('cw-delivery-list', rows.map(projectCard), 'cw-delivery-empty', 'deliveryNoProjects');
}

export const deliveryPage = createPage({
  tab: 'deliveryAnalysis', panelId: 'cw-business-delivery-analysis', panelClass: 'cw-delivery-panel', prefix: 'cw-delivery',
  markup: `
    <header class="cw-delivery-heading">
      <div><h3 id="cw-delivery-title"></h3><p id="cw-delivery-subtitle"></p></div><button class="secondary" id="cw-delivery-refresh" type="button"></button></header>
    <div id="cw-delivery-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
    <section id="cw-delivery-kpis" class="cw-delivery-kpis"></section>
    <div id="cw-delivery-list" class="cw-delivery-list"></div><p id="cw-delivery-note" class="cw-decision-note"></p>
  `,
  labels: { title: 'deliveryTitle', subtitle: 'deliverySubtitle', refresh: 'refresh', note: 'deliveryNote' },
  contents: ['kpis', 'list'], loading: 'deliveryLoading', failed: 'deliveryError',
  load: maxAgeMs => loadSets(['project', 'customer'], maxAgeMs),
  render
});
