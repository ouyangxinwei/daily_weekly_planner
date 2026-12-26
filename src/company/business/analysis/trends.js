// Business trends: weekly or monthly counts compared with the previous period.
import { $, dateText, el } from '../../shared/company-dom.js';
import { getLocalDateKey } from '../../shared/company-date.js';
import { getBusinessTrendReport } from '../../rules/company-business-trends.js';
import { loadStatusHistory } from '../business-data.js';
import { t } from '../business-text.js';
import { createPage, fill, loadSets, progressTrack } from './analysis-page.js';

let period = 'month';

const METRIC_LABELS = {
  projectsCreated: ['trendsProjects', 'trendsCreated'], projectsCompleted: ['trendsProjects', 'trendsCompleted'],
  tasksCreated: ['trendsTasks', 'trendsCreated'], tasksCompleted: ['trendsTasks', 'trendsCompleted'],
  followups: ['trendsRecorded']
};
const metricLabel = key => METRIC_LABELS[key].map(t).join(' · ');

function changeText(change) {
  if (!change) return t('trendsNoChange');
  return (change > 0 ? '+' : '') + change + ' · ' + t(change > 0 ? 'trendsIncrease' : 'trendsDecrease');
}

// lines: [key in the period, label key, css class of the bar]
function chart(periods, lines) {
  const max = Math.max(1, ...periods.flatMap(item => lines.map(([key]) => item[key])));
  return periods.map(item => {
    const heading = el('div', 'cw-trends-row-heading');
    heading.append(el('strong', '', item.label), el('span', '', lines.map(([key, label]) => t(label) + ' ' + item[key]).join(' · ')));
    const row = el('div', 'cw-trends-row');
    row.append(heading, ...lines.map(([key, label, className]) => {
      const line = el('div', 'cw-trends-bar-line');
      line.append(
        el('span', 'cw-trends-bar-label', t(label)), el('span', 'cw-trends-bar-value', String(item[key])),
        progressTrack('cw-trends-bar-track', 'cw-trends-bar-fill ' + className, item[key] / max * 100)
      );
      return line;
    }));
    return row;
  });
}

function showPeriod() {
  $('cw-trends-week').setAttribute('aria-pressed', String(period === 'week'));
  $('cw-trends-month').setAttribute('aria-pressed', String(period === 'month'));
}

function render(data) {
  const { metrics, periods, currentPeriod } = getBusinessTrendReport(data, period, getLocalDateKey());
  $('cw-trends-period').setAttribute('aria-label', t('trendsPeriod'));
  $('cw-trends-range').textContent = t('trendsCurrent') + ': ' + dateText(currentPeriod.start) + ' – ' + dateText(currentPeriod.end);
  fill('cw-trends-kpis', metrics.map(({ key, current, change }) => {
    const card = el('article', 'cw-trends-kpi');
    card.append(el('span', '', metricLabel(key)), el('strong', '', String(current)), el('small', '', t('trendsVsPrevious') + ': ' + changeText(change)));
    return card;
  }));
  fill('cw-trends-review', metrics.map(({ key, change }) => {
    const line = el('p', 'cw-trends-review-line');
    line.append(el('strong', '', metricLabel(key)), el('span', '', changeText(change)));
    return line;
  }));
  fill('cw-trends-projects', chart(periods, [['projectsCreated', 'trendsCreated', 'created'], ['projectsCompleted', 'trendsCompleted', 'completed']]));
  fill('cw-trends-tasks', chart(periods, [['tasksCreated', 'trendsCreated', 'created'], ['tasksCompleted', 'trendsCompleted', 'completed']]));
  fill('cw-trends-followups', chart(periods, [['followups', 'trendsRecorded', 'followups']]));
}

export const trendsPage = createPage({
  tab: 'businessTrends', panelId: 'cw-business-trends', panelClass: 'cw-business-trends-panel', prefix: 'cw-trends',
  markup: `
    <header class="cw-trends-heading">
      <div><h3 id="cw-trends-title"></h3><p id="cw-trends-subtitle"></p></div><button class="secondary" id="cw-trends-refresh" type="button"></button></header>
    <div id="cw-trends-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
    <div class="cw-trends-controls">
      <div class="cw-trends-period" id="cw-trends-period" role="group"><button type="button" id="cw-trends-week" class="secondary"></button><button type="button" id="cw-trends-month" class="secondary"></button></div><p id="cw-trends-range" class="cw-trends-range"></p></div>
    <section id="cw-trends-kpis" class="cw-trends-kpis"></section>
    <section class="cw-trends-section"><h4 id="cw-trends-review-title"></h4>
      <div id="cw-trends-review" class="cw-trends-review"></div></section>
    <section class="cw-trends-section"><h4 id="cw-trends-projects-title"></h4>
      <div id="cw-trends-projects" class="cw-trends-chart"></div></section>
    <section class="cw-trends-section"><h4 id="cw-trends-tasks-title"></h4>
      <div id="cw-trends-tasks" class="cw-trends-chart"></div></section>
    <section class="cw-trends-section"><h4 id="cw-trends-followups-title"></h4>
      <div id="cw-trends-followups" class="cw-trends-chart"></div></section><p id="cw-trends-note" class="cw-trends-note"></p>
  `,
  labels: {
    title: 'trendsTitle', subtitle: 'trendsSubtitle', refresh: 'refresh', week: 'trendsWeek', month: 'trendsMonth',
    'review-title': 'trendsReview', 'projects-title': 'trendsProjects', 'tasks-title': 'trendsTasks',
    'followups-title': 'trendsFollowups', note: 'trendsNote'
  },
  contents: ['range', 'kpis', 'review', 'projects', 'tasks', 'followups'], loading: 'trendsLoading', failed: 'trendsLoadError',
  async load(maxAgeMs) {
    const sets = await loadSets(['project', 'task', 'follow_up'], maxAgeMs);
    const [projectStatusHistory, taskStatusHistory] = await Promise.all([loadStatusHistory('project'), loadStatusHistory('task')]);
    return { ...sets, projectStatusHistory, taskStatusHistory };
  },
  render,
  bind(rerender) {
    const choose = value => () => { period = value; showPeriod(); rerender(); };
    $('cw-trends-week').addEventListener('click', choose('week'));
    $('cw-trends-month').addEventListener('click', choose('month'));
    showPeriod();
  }
});
