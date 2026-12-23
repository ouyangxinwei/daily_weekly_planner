// Todo center: open tasks by due date and pending follow-ups.
import { button, dateText, el } from '../../shared/company-dom.js';
import { getLocalDateKey } from '../../shared/company-date.js';
import { getTodoCenterSections, getTodoFollowupDateState } from '../../rules/company-todo-center.js';
import { openRelatedRecord } from '../business-editor.js';
import { customerName, dataOf, followupCustomerId, projectName } from '../business-state.js';
import { statusText, t } from '../business-text.js';
import { createPage, fill, loadSets } from './analysis-page.js';

function taskText(task) {
  return t('todoProject') + ': ' + projectName(task.parent_record_id)
    + ' · ' + t('taskStatus') + ': ' + statusText(task.status)
    + (task.due_date ? ' · ' + t('todoDueDate') + ': ' + dateText(task.due_date) : '');
}

function followupText(record) {
  const data = dataOf(record), customerId = followupCustomerId(record);
  return [
    customerId && customerName(customerId),
    data.project_title || (data.project_id && projectName(data.project_id)),
    t('todoNextFollowup') + ': ' + (dateText(data.next_follow_up_date) || t('todoNoNextDate'))
  ].filter(Boolean).join(' · ');
}

function todoItem(type, record, today) {
  const item = button('', 'cw-todo-item', () => openRelatedRecord(type, record));
  const main = el('span', 'cw-todo-item-main');
  main.append(el('strong', '', record.title || '—'), el('span', 'cw-todo-item-meta', type === 'tasks' ? taskText(record) : followupText(record)));
  if (type === 'followups') item.append(el('span', 'cw-todo-status', t(getTodoFollowupDateState(record, today))));
  item.append(main, el('span', 'cw-todo-open', t('todoOpenRecord')));
  return item;
}

function group({ key, type, records }, today) {
  const heading = el('header', 'cw-todo-group-heading');
  heading.append(el('h4', '', t(key)), el('span', 'cw-todo-count', String(records.length)));
  const list = records.length ? el('div', 'cw-todo-list') : el('p', 'cw-todo-group-empty', t('noRecent'));
  list.append(...records.map(record => todoItem(type, record, today)));
  const node = el('section', 'cw-todo-group');
  node.append(heading, list);
  return node;
}

function render({ tasks, followups }) {
  const today = getLocalDateKey(), sections = getTodoCenterSections(tasks, followups, today);
  const hasRecords = sections.some(section => section.records.length);
  fill('cw-todo-sections', hasRecords ? sections.map(section => group(section, today)) : [], 'cw-todo-empty', 'todoEmpty');
}

export const todosPage = createPage({
  tab: 'todos', label: 'todoCenter', panelId: 'cw-business-todos', panelClass: 'cw-todo-panel', prefix: 'cw-todo',
  markup: `
    <header class="cw-todo-heading">
      <div><h3 id="cw-todo-title"></h3><p id="cw-todo-subtitle"></p></div><button class="secondary" id="cw-todo-refresh" type="button"></button></header>
    <div id="cw-todo-feedback" class="cw-feedback" role="status" aria-live="polite"></div>
    <div id="cw-todo-sections" class="cw-todo-sections"></div>
  `,
  labels: { title: 'todoCenterTitle', subtitle: 'todoCenterSubtitle', refresh: 'refresh' },
  contents: ['sections'], loading: 'todoLoading', failed: 'todoLoadError',
  load: maxAgeMs => loadSets(['task', 'follow_up', 'project', 'customer'], maxAgeMs),
  render
});
