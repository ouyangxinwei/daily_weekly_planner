// Contribution analysis: income and expense by customer and project, one currency at a time.
import { $, button, el } from '../../shared/company-dom.js';
import { getBusinessContributionReport } from '../../rules/company-contribution-analysis.js';
import { openProjectById } from '../business-dialogs.js';
import { openCustomer } from '../business-nav.js';
import { t } from '../business-text.js';
import { amountRows, amounts, createPage, fill, loadSets } from './analysis-page.js';

const MONTHS = 12;
const VALUE_ROW = 'cw-contribution-value-row';
let currency = 'JPY';

function groupCard(item, open) {
  const card = el('article', 'cw-contribution-card');
  const share = (Number(item.incomeShareBps) / 100).toFixed(2);
  card.append(
    button(item.title || '—', 'cw-contribution-record-title', () => open(item.id)),
    el('small', 'cw-contribution-share', t('contributionShare') + ': ' + share + '% · ' + t('contributionTransactions') + ': ' + (item.completedCount + item.plannedCount)),
    ...amountRows(VALUE_ROW, item, currency, 'contribution')
  );
  return card;
}

function render(data) {
  const { totals, customers, projects, unassigned } = getBusinessContributionReport(data, currency, new Date(), MONTHS);
  fill('cw-contribution-summary', amounts(totals, currency, 'contribution').map(([key, text, className]) => {
    const card = el('article', 'cw-contribution-kpi');
    card.append(el('small', '', t(key)), el('strong', className || 'cw-amount-planned', text));
    return card;
  }));
  fill('cw-contribution-customers', customers.map(item => groupCard(item, openCustomer)), 'cw-contribution-empty', 'contributionNoGroups');
  fill('cw-contribution-projects', projects.map(item => groupCard(item, openProjectById)), 'cw-contribution-empty', 'contributionNoGroups');
  fill('cw-contribution-unassigned', unassigned.count ? [
    el('strong', '', unassigned.count + ' · ' + t('contributionTransactions')),
    ...amountRows(VALUE_ROW, unassigned, currency, 'contribution')
  ] : [], 'cw-contribution-empty', 'contributionNoUnassigned');
}

export const contributionPage = createPage({
  tab: 'contributionAnalysis', panelId: 'cw-business-contribution', panelClass: 'cw-contribution-panel', prefix: 'cw-contribution',
  markup: `
    <header class="cw-contribution-heading">
      <div><h3 id="cw-contribution-title"></h3><p id="cw-contribution-subtitle"></p></div><button class="secondary" id="cw-contribution-refresh" type="button"></button></header>
    <div id="cw-contribution-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
    <div class="cw-contribution-controls"><label for="cw-contribution-currency" id="cw-contribution-currency-label"></label><select id="cw-contribution-currency"><option value="JPY">JPY</option><option value="CNY">CNY</option><option value="USD">USD</option></select></div>
    <section id="cw-contribution-summary" class="cw-contribution-summary"></section>
    <div class="cw-contribution-columns">
      <section class="cw-contribution-section"><h4 id="cw-contribution-customers-title"></h4>
        <div id="cw-contribution-customers" class="cw-contribution-list"></div></section>
      <section class="cw-contribution-section"><h4 id="cw-contribution-projects-title"></h4>
        <div id="cw-contribution-projects" class="cw-contribution-list"></div></section></div>
    <section class="cw-contribution-section"><h4 id="cw-contribution-unassigned-title"></h4>
      <div id="cw-contribution-unassigned" class="cw-contribution-unassigned"></div></section><p id="cw-contribution-note" class="cw-decision-note"></p>
  `,
  labels: {
    title: 'contributionTitle', subtitle: 'contributionSubtitle', refresh: 'contributionRefresh', 'currency-label': 'currency',
    'customers-title': 'contributionCustomers', 'projects-title': 'contributionProjects',
    'unassigned-title': 'contributionUnassigned', note: 'contributionNote'
  },
  contents: ['summary', 'customers', 'projects', 'unassigned'], loading: 'contributionLoading', failed: 'contributionError',
  load: maxAgeMs => loadSets(['customer', 'project', 'transaction'], maxAgeMs),
  render,
  bind(rerender) {
    $('cw-contribution-currency').value = currency;
    $('cw-contribution-currency').addEventListener('change', event => { currency = event.target.value; rerender(); });
  }
});
