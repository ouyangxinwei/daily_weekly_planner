// The project, task and follow-up lists: toolbar, filters, loading and cards.
import { $, button, dateText, el, setOptions } from '../shared/company-dom.js';
import { getLocalDateKey } from '../shared/company-date.js';
import { parts } from '../shared/company-parts.js';
import { isOverdueProject } from '../rules/company-project-customer-overview.js';
import { matchesTaskDueDate } from '../rules/company-task-date-filter.js';
import { ENTRY_MAX_AGE_MS, loadRecords, loadReferences, LOOKUP_MAX_AGE_MS, request } from './business-data.js';
import { openActivityHistory, openProjectById, openProjectDetails } from './business-dialogs.js';
import { doneChoices, FOLLOWUP_STATUSES, openEditor, PROJECT_STATUSES, removeRecord, TASK_STATUSES } from './business-editor.js';
import { listFeedback, openCustomer } from './business-nav.js';
import {
  customerName, dataOf, followupCustomerId, followupProjectId, isListTab, PAGE_SIZE, projectName, projectProgress, rememberProjects, state
} from './business-state.js';
import { choicesOf, statusText, t } from './business-text.js';

const OPEN_TASKS = '__open__'; // filter value: every task that is not completed

// What differs between the three lists.
const LISTS = {
  projects: {
    type: 'project', search: 'searchProject', add: 'newProject', empty: 'noProjects', hint: 'createProjectHint',
    statuses: () => choicesOf(PROJECT_STATUSES),
    dues: () => [['', t('allProjectDueDates')], ['overdue', t('overdueOnly')]], dueLabel: 'dueDate',
    card: projectCard
  },
  tasks: {
    type: 'task', search: 'searchTask', add: 'newTask', empty: 'noTasks', hint: 'createTaskHint',
    statuses: () => [[OPEN_TASKS, t('openTasks')], ...doneChoices(TASK_STATUSES)],
    dues: () => [['', t('allTaskDueDates')], ['overdue', t('overdueTasks')], ['today', t('dueToday')], ['next7', t('dueNext7Days')], ['none', t('noDueDate')]],
    dueLabel: 'taskDue',
    card: taskCard
  },
  followups: {
    type: 'follow_up', search: 'searchFollowup', add: 'newFollowup', empty: 'noFollowups', hint: 'createFollowupHint',
    statuses: () => doneChoices(FOLLOWUP_STATUSES),
    dues: () => [['', t('allFollowupDates')], ['overdue', t('overdueOnly')]], dueLabel: 'nextDate',
    card: followupCard
  }
};
const filtersOf = (tab = state.tab) => state.lists[tab];

export function createListsPanel() {
  const panel = el('section', 'cw-panel cw-business-panel');
  panel.id = 'cw-business-panel';
  panel.innerHTML = `
    <div class="cw-business-toolbar">
      <form id="cw-business-search" class="cw-search"><label class="sr-only" for="cw-business-query"></label><input id="cw-business-query" type="search" maxlength="100"><button class="secondary" id="cw-business-search-button" type="submit"></button></form>
      <select id="cw-business-status"></select>
      <select id="cw-business-project-filter"></select>
      <select id="cw-business-due-filter"></select>
      <button class="primary" id="cw-business-new" type="button"></button><button class="secondary" id="cw-business-refresh" type="button"></button>
    </div>
    <div id="cw-business-relation-context" class="cw-relation-context" hidden></div>
    <div class="cw-feedback" id="cw-business-feedback" role="status" aria-live="polite"></div>
    <div class="cw-business-list" id="cw-business-list"></div>
    <nav class="cw-pagination" id="cw-business-pagination"></nav>`;
  return panel;
}

export function bindLists() {
  const onFilter = (id, type, read) => $(id).addEventListener(type, event => {
    event.preventDefault();
    Object.assign(filtersOf(), read(event.target.value), { offset: 0 });
    renderRelationContext();
    loadList();
  });
  onFilter('cw-business-search', 'submit', () => ({ query: $('cw-business-query').value.trim() }));
  onFilter('cw-business-status', 'change', status => ({ status }));
  onFilter('cw-business-due-filter', 'change', due => ({ due }));
  // Choosing a project replaces the customer a follow-up list was opened for.
  onFilter('cw-business-project-filter', 'change', projectId => (state.tab === 'followups' ? { projectId, customerId: '' } : { projectId }));
  $('cw-business-new').addEventListener('click', () => openEditor());
  $('cw-business-refresh').addEventListener('click', () => loadList(0));
}

// ---------- Toolbar ----------
export function updateToolbar() {
  const list = LISTS[state.tab], filters = filtersOf();
  const query = $('cw-business-query'), status = $('cw-business-status');
  const project = $('cw-business-project-filter'), due = $('cw-business-due-filter');
  query.placeholder = t(list.search);
  query.setAttribute('aria-label', query.placeholder);
  query.value = filters.query;
  $('cw-business-search-button').textContent = t('search');
  $('cw-business-new').textContent = '＋ ' + t(list.add);
  $('cw-business-refresh').textContent = t('refresh');
  setOptions(status, [['', t('allStatus')], ...list.statuses()], filters.status);
  setOptions(due, list.dues(), filters.due);
  project.hidden = state.tab === 'projects';
  if (!project.hidden) setOptions(project, [['', t('allProjects')], ...state.projects.map(item => [item.id, item.title])], filters.projectId);
  status.setAttribute('aria-label', t('allStatus'));
  project.setAttribute('aria-label', t('taskProject'));
  due.setAttribute('aria-label', t(list.dueLabel));
  renderRelationContext();
}

// Shows which customer or project the list is narrowed to, with a button to clear it.
function renderRelationContext() {
  const host = $('cw-business-relation-context'), { customerId, projectId } = filtersOf();
  const label = customerId ? t('relatedCustomer') + ': ' + customerName(customerId)
    : projectId ? t('relatedProject') + ': ' + projectName(projectId) : '';
  host.hidden = !label;
  host.replaceChildren();
  if (!label) return;
  host.append(el('span', 'cw-relation-context-label', label), button(t('clearRelationFilter'), 'secondary cw-clear-relation-filter', () => {
    const filters = filtersOf();
    if ('customerId' in filters) filters.customerId = '';
    if ('projectId' in filters) filters.projectId = '';
    filters.offset = 0;
    updateToolbar();
    loadList();
  }));
}

// ---------- Loading ----------
let busy = false;
let pendingMaxAge = null; // a load asked for while another one was running

export async function loadList(maxAgeMs = LOOKUP_MAX_AGE_MS) {
  if (!isListTab()) return;
  if (busy) { pendingMaxAge = Math.min(maxAgeMs, pendingMaxAge ?? maxAgeMs); return; }
  const { tab, session } = state;
  const outdated = () => state.tab !== tab || state.session !== session;
  busy = true;
  listFeedback(t('loading'));
  try {
    await loadReferences(maxAgeMs);
    if (!outdated()) updateToolbar();
    const { records, total } = await fetchPage(tab, maxAgeMs);
    if (outdated()) return;
    if (tab === 'projects') rememberProjects(records);
    listFeedback(total ? t('loaded') + ' · ' + total : '');
    renderList(records, total);
  } catch (error) {
    if (!outdated()) listFeedback(error.message || t('failed'), true);
  } finally {
    busy = false;
    if (pendingMaxAge !== null) {
      const next = pendingMaxAge;
      pendingMaxAge = null;
      loadList(next);
    }
  }
}

export function clearLists() {
  $('cw-business-list').replaceChildren();
  $('cw-business-pagination').replaceChildren();
  listFeedback();
  if (isListTab()) updateToolbar(); // its filters name customers and projects
}

const lastOffset = total => Math.max(0, Math.ceil(total / PAGE_SIZE) - 1) * PAGE_SIZE;

// Without extra filters the API returns one page. The filters it does not know (relations, dates)
// need the complete set, which is then filtered and paged here.
async function fetchPage(tab, maxAgeMs) {
  const { type } = LISTS[tab], filters = filtersOf(tab);
  if (tab !== 'tasks' && !filters.customerId && !filters.projectId && !filters.due) {
    const params = new URLSearchParams({ record_type: type, limit: String(PAGE_SIZE), offset: String(filters.offset) });
    if (filters.query) params.set('q', filters.query);
    if (filters.status) params.set('status', filters.status);
    const result = await request('/records?' + params.toString());
    const total = Number(result?.total || 0);
    if (filters.offset > lastOffset(total)) { // the last record of the last page has been deleted
      filters.offset = lastOffset(total);
      return fetchPage(tab, maxAgeMs);
    }
    return { records: Array.isArray(result?.items) ? result.items : [], total };
  }
  // Tasks are always read in full, so changing a task filter needs no new request.
  const all = await loadRecords(type, maxAgeMs, tab === 'tasks' ? {} : { q: filters.query, status: filters.status });
  const matches = all.filter(record => MATCHES[tab](record, filters, getLocalDateKey()));
  filters.offset = Math.min(filters.offset, lastOffset(matches.length));
  return { records: matches.slice(filters.offset, filters.offset + PAGE_SIZE), total: matches.length };
}

const MATCHES = {
  projects: (project, filters, today) =>
    (!filters.customerId || project.parent_record_id === filters.customerId)
    && (!filters.due || isOverdueProject(project, today)),
  tasks: (task, filters, today) =>
    (!filters.query || String(task.title || '').toLowerCase().includes(filters.query.toLowerCase()))
    && (!filters.status || (filters.status === OPEN_TASKS ? task.status !== 'completed' : task.status === filters.status))
    && (!filters.projectId || task.parent_record_id === filters.projectId)
    && matchesTaskDueDate(task, filters.due, today),
  followups: (record, filters, today) => {
    const next = String(dataOf(record).next_follow_up_date || '').slice(0, 10);
    return (!filters.customerId || followupCustomerId(record) === filters.customerId)
      && (!filters.projectId || followupProjectId(record) === filters.projectId)
      && (!filters.due || (record.status === 'pending' && Boolean(next) && next < today));
  }
};

// ---------- Cards ----------
function renderList(records, total) {
  const list = LISTS[state.tab];
  $('cw-business-list').replaceChildren(...(records.length ? records.map(record => card(record, list)) : [emptyState(list)]));
  renderPagination(total);
}

function emptyState(list) {
  const { offset, ...criteria } = filtersOf();
  const filtered = Object.values(criteria).some(Boolean);
  const empty = el('div', 'cw-empty');
  empty.append(
    el('div', 'cw-empty-icon', '◇'),
    el('h3', '', t(filtered ? 'noMatches' : list.empty)),
    el('p', '', t(list.hint)),
    button('＋ ' + t(list.add), 'primary', () => openEditor())
  );
  return empty;
}

function renderPagination(total) {
  const host = $('cw-business-pagination'), filters = filtersOf();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE)), current = Math.floor(filters.offset / PAGE_SIZE) + 1;
  host.replaceChildren();
  if (pages <= 1) return;
  const go = step => () => { filters.offset = Math.max(0, filters.offset + step * PAGE_SIZE); loadList(); };
  const previous = button(t('previous'), 'secondary', go(-1));
  const next = button(t('next'), 'secondary', go(1));
  previous.disabled = current <= 1;
  next.disabled = current >= pages;
  host.append(previous, el('span', '', current + ' / ' + pages), next);
}

function card(record, list) {
  const node = el('article', 'cw-business-card');
  node.dataset.recordId = record.id;
  const main = el('div', 'cw-business-main'), meta = el('div', 'cw-customer-meta');
  const details = el('div', 'cw-business-details'), actions = el('div', 'cw-card-actions');
  list.card(record, dataOf(record), { meta, details, actions });
  main.append(el('h3', 'cw-customer-title', record.title), meta);
  actions.append(
    button(t('statusHistory'), 'secondary', () => openActivityHistory(record)),
    button(t('attachments'), 'secondary', () => parts.records?.openAttachments(record)),
    button(t('edit'), 'secondary', () => openEditor(record)),
    button(t('delete'), 'cw-delete', () => removeRecord(record))
  );
  node.append(main, details, actions);
  return node;
}

const link = (text, onClick) => button(text, 'cw-tag cw-relation-link', onClick);
const status = record => el('span', 'cw-status', statusText(record.status));
const line = (label, value) => el('span', '', t(label) + ': ' + value);

function projectCard(project, data, { meta, details, actions }) {
  const customerId = project.parent_record_id;
  meta.append(link(customerName(customerId), () => openCustomer(customerId)), status(project));
  if (data.description) details.append(el('p', '', data.description));
  if (project.record_date) details.append(line('startDate', dateText(project.record_date)));
  if (project.due_date) details.append(line('dueDate', dateText(project.due_date)));
  details.append(progressBar(project));
  actions.append(button(t('viewDetails'), 'secondary', () => openProjectDetails(project)));
}

function progressBar(project) {
  const { percent, auto, completed, total } = projectProgress(project);
  const label = el('div', 'cw-project-progress-label');
  label.append(
    el('span', '', t('progress') + ' · ' + (auto ? t('autoProgress') + ' · ' + completed + '/' + total : t('manualProgress'))),
    el('strong', '', percent + '%')
  );
  const track = el('div', 'cw-project-progress-track'), fill = el('div', 'cw-project-progress-fill');
  fill.style.width = percent + '%';
  track.append(fill);
  const wrap = el('div', 'cw-project-progress');
  wrap.append(label, track);
  return wrap;
}

function taskCard(task, data, { meta, details, actions }) {
  const openProject = () => openProjectById(task.parent_record_id);
  meta.append(link(projectName(task.parent_record_id), openProject), status(task));
  if (data.description) details.append(el('p', '', data.description));
  details.append(line('taskDue', dateText(task.due_date) || '—'));
  actions.append(button(t('viewProject'), 'secondary', openProject));
}

function followupCard(record, data, { meta, details, actions }) {
  const customerId = followupCustomerId(record), projectId = followupProjectId(record);
  if (customerId) meta.append(link(customerName(customerId), () => openCustomer(customerId)));
  meta.append(status(record), el('span', 'cw-tag', t(data.method || 'other')));
  if (data.outcome) details.append(el('p', '', data.outcome));
  if (data.next_follow_up_date) details.append(line('nextDate', dateText(data.next_follow_up_date)));
  if (data.project_id) {
    const name = projectName(data.project_id);
    details.append(line('project', name === '—' ? data.project_title || '—' : name));
  }
  if (customerId) actions.append(button(t('viewCustomer'), 'secondary', () => openCustomer(customerId)));
  if (projectId) actions.append(button(t('viewProject'), 'secondary', () => openProjectById(projectId)));
}

// ---------- Pages for the navigation ----------
export const listPages = Object.keys(LISTS).map(tab => ({
  tab, label: tab, panelId: 'cw-business-panel',
  open: () => { updateToolbar(); loadList(ENTRY_MAX_AGE_MS); },
  refresh: () => loadList(),
  relabel: () => { updateToolbar(); loadList(); }
}));
