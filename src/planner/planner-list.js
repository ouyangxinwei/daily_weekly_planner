// Plan list of the open partition: period tabs, search, filter, sorting, pages, progress and star summary.
import { createElement } from '../platform/shared/dom.js';
import { normalizeReferenceUrl, getDefaultCategories } from './planner-domain-normalize.js';
import { completionKey, GLOBAL_SEARCH_PERIODS, PERIODS, PLAN_STATUSES, updateCompletion, validPriority } from './planner-domain-periods.js';
import {
  findFirstPriorityPeriod, findGlobalSearchMatch, getActiveTabPlans, getPagination, getPlanList, getPriorityDistribution, getProgressStats
} from './planner-domain-query.js';
import { formatDueAt } from './planner-formatters.js';
import { MODULE_TEXTS } from './planner-texts.js';

const SORT_KEY = 'personal-planner:sort-mode:v1';
const DEFAULT_SORT = 'priority-desc';
const PAGE_SIZE = 10;
const SVG = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const el = (tag, className, text, children) => createElement(tag, { className, text }, children);

function starIcons(count) {
  return Array.from({ length: count }, () => {
    const icon = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use');
    icon.setAttribute('class', 'star-icon');
    icon.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#priority-star');
    icon.append(use);
    return icon;
  });
}

function highlight(planId) {
  const row = [...$('task-list').children].find(item => item.dataset.planId === planId);
  if (!row) return;
  row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  row.classList.remove('priority-target-highlight');
  void row.offsetWidth; // starts the animation again
  row.classList.add('priority-target-highlight');
}

// actions: { edit, archive, remove }, each called with the plan.
export function createPlannerList(planner, actions) {
  const { t, text } = planner;
  const pages = {}; // current page of each list
  let period = 'daily', query = '';

  const pageKey = () => [planner.module, period, $('category-filter').value].join(':');
  const keyOf = plan => completionKey(planner.module, plan);
  const tabPlans = () => getActiveTabPlans(planner.state.plans, planner.module, period);
  const tabName = () => t(planner.module === 'plan' ? PERIODS[period].label : text('计划'));
  const listPlans = () => getPlanList({
    plans: planner.state.plans, completions: planner.state.completions, module: planner.module,
    period, query, category: $('category-filter').value, sort: $('sort-order').value
  }).plans;

  // ---------- One plan ----------
  function setDone(plan, done) {
    return planner.commit(next => {
      next.completions = updateCompletion(next.completions, keyOf(plan), done);
      const target = next.plans.find(item => item.id === plan.id);
      if (planner.module !== 'work' || !target) return;
      if (done) target.status = '已完成';
      else if (target.status === '已完成') target.status = '进行中';
    }, { undoLabel: '修改完成状态', message: '完成状态已更新' });
  }
  function setStatus(plan, status) {
    return planner.commit(next => {
      next.plans.find(item => item.id === plan.id).status = status;
      next.completions = updateCompletion(next.completions, keyOf(plan), status === '已完成');
    }, { undoLabel: '修改工作状态', message: '工作状态已更新' });
  }

  function categoryTag(plan) {
    const isDefault = getDefaultCategories(planner.module).includes(plan.category);
    return el('span', 'category-tag' + (isDefault ? '' : ' user-category-name'), plan.category);
  }
  function memoSource(plan) {
    if (planner.module !== 'memo' || !plan.memoSourceModule) return null;
    const names = [MODULE_TEXTS[plan.memoSourceModule].name, PERIODS[plan.memoSourcePeriod]?.label].filter(Boolean);
    return el('span', 'category-tag', t('来源：') + names.map(t).join(' · '));
  }
  function statusSelect(plan) {
    if (planner.module !== 'work') return null;
    const select = createElement('select', {
      className: 'work-status', 'aria-label': t('任务状态'),
      onchange: () => { if (!setStatus(plan, select.value)) select.value = plan.status; }
    }, PLAN_STATUSES.map(status => createElement('option', { value: status, text: t(status) })));
    select.value = plan.status;
    return select;
  }
  function referenceLink(plan) {
    const href = normalizeReferenceUrl(plan.referenceUrl);
    return href && el('div', 'task-reference', undefined, [
      el('span', 'task-reference-label', t('参考网站：')),
      createElement('a', { href, target: '_blank', rel: 'noopener noreferrer', text: plan.referenceUrl })
    ]);
  }
  function actionButton(label, className, plan, action) {
    return createElement('button', { type: 'button', className, text: t(label), 'aria-label': text(label + '：{title}', { title: plan.title }), onclick: () => action(plan) });
  }
  function planRow(plan) {
    const done = planner.isDone(plan), priority = validPriority(plan.priority);
    const check = createElement('input', {
      type: 'checkbox', className: 'check', 'aria-label': text('{title}，标记完成', { title: plan.title }),
      onchange: () => { if (!setDone(plan, check.checked)) check.checked = !check.checked; }
    });
    check.checked = done;
    const row = el('li', done ? 'task done' : 'task', undefined, [
      check,
      el('div', 'task-main', undefined, [
        el('div', 'task-title', plan.title),
        categoryTag(plan), memoSource(plan), statusSelect(plan),
        createElement('span', { className: 'priority-display', role: 'img', 'aria-label': t(priority + ' 星优先级') }, starIcons(priority)),
        plan.dueAt && el('div', 'due-at', text('提醒：{time}', { time: formatDueAt(plan.dueAt, planner.locale()) })),
        referenceLink(plan),
        plan.note && el('div', 'task-note', plan.note)
      ]),
      el('div', 'task-actions', undefined, [
        actionButton('编辑', 'text-btn', plan, actions.edit),
        actionButton('归档', 'text-btn', plan, actions.archive),
        actionButton('删除', 'text-btn delete', plan, actions.remove)
      ])
    ]);
    row.dataset.planId = plan.id;
    row.dataset.priority = String(priority);
    return row;
  }

  // ---------- Around the list ----------
  function renderStarSummary() {
    const host = $('star-summary');
    host.hidden = planner.module === 'memo';
    if (host.hidden) return;
    const rows = getPriorityDistribution(planner.state.plans, planner.state.completions, keyOf, planner.module === 'plan' ? GLOBAL_SEARCH_PERIODS : null);
    host.replaceChildren(...rows.map(({ priority, count, percent }) => createElement('button', {
      type: 'button', className: 'star-summary-item', disabled: count === 0,
      'aria-label': text('{priority} 星，{count} 个未完成任务，占 {percent}%', { priority, count, percent }), onclick: () => jumpToPriority(priority)
    }, [
      createElement('span', { className: 'star-summary-stars', 'aria-hidden': 'true', text: '★'.repeat(priority) }),
      el('span', 'star-summary-count', String(count)),
      el('span', 'star-summary-label', t(priority + ' 星')),
      el('span', 'star-summary-percent', percent + '%')
    ])));
  }
  function renderProgress(plans) {
    const { done, total, percent, canClearPeriod, canClearCompleted } = getProgressStats({ allPeriodPlans: tabPlans(), plans, isDone: planner.isDone });
    $('progress-label').textContent = planner.module === 'plan' ? t(PERIODS[period].progress) : text('计划进度');
    $('progress-count').textContent = t(`${done} / ${total} 完成`);
    $('progress-fill').style.width = percent + '%';
    $('progress-fill').parentElement.setAttribute('aria-valuenow', String(percent));
    $('clear-period').disabled = !canClearPeriod;
    $('clear-completed').disabled = !canClearCompleted;
  }
  function renderEmptyState(plans) {
    const filtered = tabPlans().length > 0;
    $('empty-state').hidden = plans.length > 0;
    $('list-footer').hidden = plans.length === 0;
    $('search-empty-hint').hidden = !filtered;
    $('empty-message').textContent = filtered ? text('没有找到符合条件的计划') : planner.module === 'plan' ? t('这个周期还没有计划') : text('还没有计划');
  }
  function renderPages({ page, pageCount, firstPageButton, lastPageButton, firstItem, lastItem }, total) {
    const nav = $('pagination-controls');
    nav.hidden = pageCount <= 1;
    const button = (label, className, target, attributes) => createElement('button', {
      type: 'button', className: 'secondary ' + className, text: label, disabled: target === page || target < 1 || target > pageCount, ...attributes,
      onclick: () => {
        pages[pageKey()] = target;
        render();
        nav.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    const numbers = [];
    for (let number = firstPageButton; number <= lastPageButton; number++) {
      const current = number === page;
      numbers.push(button(String(number), 'pagination-page' + (current ? ' is-current' : ''), number, { 'aria-label': t(`第 ${number} 页`), 'aria-current': current && 'page' }));
    }
    nav.replaceChildren(...(nav.hidden ? [] : [
      button(t('上一页'), 'pagination-prev', page - 1), ...numbers, button(t('下一页'), 'pagination-next', page + 1),
      el('span', 'pagination-info', text('第 {first}–{last} 条，共 {total} 条', { first: firstItem, last: lastItem, total }))
    ]));
  }

  function render() {
    const plans = listPlans();
    const pager = getPagination({ total: plans.length, page: pages[pageKey()], pageSize: PAGE_SIZE });
    pages[pageKey()] = pager.page;
    document.querySelectorAll('.period-tab').forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.period === period)));
    renderStarSummary();
    renderProgress(plans);
    renderEmptyState(plans);
    $('task-list').replaceChildren(...plans.slice(pager.startIndex, pager.endIndex).map(planRow));
    renderPages(pager, plans.length);
  }

  // ---------- Moving around ----------
  function clearFilters() {
    query = '';
    $('search-input').value = '';
    $('category-filter').value = 'all';
  }
  function showPeriod(next) {
    period = next;
    render();
  }
  function showFirstPage() {
    pages[pageKey()] = 1;
    render();
  }
  function jumpTo(planId) {
    const index = listPlans().findIndex(plan => plan.id === planId);
    pages[pageKey()] = Math.floor(index / PAGE_SIZE) + 1;
    render();
    highlight(planId);
  }
  function jumpToPriority(priority) {
    clearFilters();
    if (planner.module === 'plan') {
      const { plans, completions } = planner.state;
      const target = findFirstPriorityPeriod(plans, priority, completions, keyOf, $('sort-order').value, GLOBAL_SEARCH_PERIODS);
      if (target) period = target.period;
    }
    const plan = listPlans().find(item => validPriority(item.priority) === priority && !planner.isDone(item));
    if (plan) jumpTo(plan.id);
  }
  // Goes to the first match in all partitions.
  function search() {
    const input = $('search-input').value.trim();
    if (!input) {
      query = '';
      render();
      planner.notify('请输入检索关键词。');
      return;
    }
    const snapshots = planner.readAll();
    const match = findGlobalSearchMatch({ snapshots, query: input.toLocaleLowerCase(), sort: $('sort-order').value });
    if (!match) {
      planner.notify('没有找到符合条件的内容。');
      return;
    }
    planner.openModule(match.module, snapshots[match.module]);
    clearFilters();
    $('search-input').value = input;
    query = input.toLocaleLowerCase();
    period = match.period;
    jumpTo(match.plan.id);
  }

  // ---------- Start ----------
  function restoreSortOrder() {
    const select = $('sort-order');
    try { select.value = localStorage.getItem(SORT_KEY) || DEFAULT_SORT; } catch (error) { /* keeps the default */ }
    if (!select.value) select.value = DEFAULT_SORT;
  }
  function start() {
    restoreSortOrder();
    document.querySelectorAll('.period-tab').forEach(tab => tab.addEventListener('click', () => showPeriod(tab.dataset.period)));
    $('global-search-button').addEventListener('click', search);
    $('search-input').addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      search();
    });
    $('category-filter').addEventListener('change', showFirstPage);
    $('sort-order').addEventListener('change', () => {
      try { localStorage.setItem(SORT_KEY, $('sort-order').value); } catch (error) { /* used until the page is closed */ }
      showFirstPage();
    });
  }

  return {
    start, render, clearFilters, showPeriod, tabPlans, tabName,
    get period() { return period; },
    // Called before another partition is shown.
    reset() {
      period = 'daily';
      clearFilters();
    }
  };
}
