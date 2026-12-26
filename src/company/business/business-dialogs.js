// Read-only dialogs: project details with related records, and the activity history of any record.
import { $, button, dateLocale, dateText, el, showMessage } from '../shared/company-dom.js';
import { loadActivityHistory, loadProjectRelations, loadReferences } from './business-data.js';
import { openRelatedRecord } from './business-editor.js';
import { listFeedback, openCustomer, showCustomerProjects, showProjectFollowups, showProjectTasks } from './business-nav.js';
import { customerName, dataOf, findCustomer, findProject, projectProgress } from './business-state.js';
import { fieldName, statusText, t } from './business-text.js';

const RELATED_LIMIT = 6;

const DETAILS_DIALOG = `
  <div class="cw-editor-form">
    <div class="cw-dialog-head">
      <div><p class="cw-eyebrow">PROJECT DETAILS</p><h2 id="cw-project-details-title"></h2></div><button class="close-btn" id="cw-project-details-close" type="button">×</button></div>
    <div class="cw-project-detail-progress">
      <div class="cw-project-progress-label"><span id="cw-project-details-progress-label"></span><strong id="cw-project-details-progress-value"></strong></div>
      <div class="cw-project-progress-track">
        <div class="cw-project-progress-fill" id="cw-project-details-progress-fill"></div></div></div>
    <dl class="cw-project-detail-grid">
      <div><dt id="cw-project-details-customer-label"></dt><dd id="cw-project-details-customer"></dd></div>
      <div><dt id="cw-project-details-status-label"></dt><dd id="cw-project-details-status"></dd></div>
      <div><dt id="cw-project-details-start-label"></dt><dd id="cw-project-details-start"></dd></div>
      <div><dt id="cw-project-details-due-label"></dt><dd id="cw-project-details-due"></dd></div>
      <div class="cw-project-detail-description"><dt id="cw-project-details-description-label"></dt><dd id="cw-project-details-description"></dd></div></dl>
    <div class="cw-project-related-grid">
      <section class="cw-project-related"><h3 id="cw-project-related-tasks-title"></h3>
        <div id="cw-project-related-tasks" class="cw-related-list"></div></section>
      <section class="cw-project-related"><h3 id="cw-project-related-followups-title"></h3>
        <div id="cw-project-related-followups" class="cw-related-list"></div></section></div>
    <div class="cw-dialog-actions"><button class="secondary" id="cw-project-details-customer-action" type="button"></button><button class="secondary" id="cw-project-details-tasks" type="button"></button><button class="secondary" id="cw-project-details-followups" type="button"></button><button class="secondary" id="cw-project-details-edit" type="button"></button><button class="primary" id="cw-project-details-close-action" type="button"></button></div></div>
`;

const HISTORY_DIALOG = `
  <div class="cw-editor-form">
    <div class="cw-dialog-head">
      <div><p class="cw-eyebrow">BUSINESS HISTORY</p><h2 id="cw-status-history-title"></h2></div><button class="close-btn" id="cw-status-history-close" type="button">×</button></div><p id="cw-status-history-feedback" class="cw-feedback" role="status" aria-live="polite"></p>
    <ol id="cw-status-history-list" class="cw-status-history-list"></ol><p id="cw-status-history-note" class="cw-form-hint"></p>
    <div class="cw-dialog-actions"><button class="primary" id="cw-status-history-done" type="button"></button></div></div>
`;

export function mountDialogs(host) {
  const details = el('dialog', 'cw-dialog cw-project-details-dialog');
  details.id = 'cw-project-details';
  details.innerHTML = DETAILS_DIALOG;
  const history = el('dialog', 'cw-dialog cw-status-history-dialog');
  history.id = 'cw-status-history-dialog';
  history.innerHTML = HISTORY_DIALOG;
  host.append(details, history);

  // Closes the details first, then runs the action with the project that was open.
  const onDetails = (id, action) => $(id).addEventListener('click', () => {
    const projectId = details.dataset.projectId;
    details.close();
    action?.(projectId);
  });
  onDetails('cw-project-details-close');
  onDetails('cw-project-details-close-action');
  onDetails('cw-project-details-followups', showProjectFollowups);
  onDetails('cw-project-details-tasks', showProjectTasks);
  onDetails('cw-project-details-customer-action', id => { const customerId = findProject(id)?.parent_record_id; if (customerId) openCustomer(customerId); });
  onDetails('cw-project-details-edit', id => { const project = findProject(id); if (project) openRelatedRecord('projects', project); });
  details.addEventListener('click', event => { if (event.target === details) details.close(); });
  $('cw-status-history-close').addEventListener('click', () => history.close());
  $('cw-status-history-done').addEventListener('click', () => history.close());
}

// ---------- Project details ----------
export async function openProjectById(id) {
  // The names may not have been read yet. After a failure the dialog shows what is known.
  if (!findCustomer(findProject(id)?.parent_record_id)) await loadReferences().catch(() => {});
  const project = findProject(id);
  if (project) { openProjectDetails(project); return; }
  showCustomerProjects('');
  listFeedback(t('project') + ' · ' + id);
}

export function openProjectDetails(project) {
  const { percent, auto, completed, total } = projectProgress(project);
  const setText = (name, text) => { $('cw-project-details-' + name).textContent = text; };
  const dialog = $('cw-project-details');
  dialog.dataset.projectId = project.id;
  setText('title', project.title || t('projectDetails'));
  setText('progress-label', t('progress') + ' · ' + (auto ? t('autoProgress') + ' (' + completed + '/' + total + ')' : t('manualProgress')));
  setText('progress-value', percent + '%');
  $('cw-project-details-progress-fill').style.width = percent + '%';
  for (const [name, label, text] of [
    ['customer', 'customer', customerName(project.parent_record_id)],
    ['status', 'status', statusText(project.status)],
    ['start', 'startDate', dateText(project.record_date)],
    ['due', 'dueDate', dateText(project.due_date)],
    ['description', 'description', dataOf(project).description]
  ]) {
    setText(name + '-label', t(label));
    setText(name, text || '—');
  }
  $('cw-project-details-close').setAttribute('aria-label', t('close'));
  setText('edit', t('edit'));
  setText('close-action', t('close'));
  setText('tasks', t('manageTasks'));
  setText('customer-action', t('viewCustomer'));
  setText('followups', t('viewFollowups'));
  $('cw-project-related-tasks-title').textContent = t('relatedTasks');
  $('cw-project-related-followups-title').textContent = t('relatedFollowups');
  dialog.showModal();
  renderRelations(project.id);
}

async function renderRelations(projectId) {
  const taskHost = $('cw-project-related-tasks'), followupHost = $('cw-project-related-followups');
  const showNote = key => [taskHost, followupHost].forEach(host => host.replaceChildren(el('p', 'cw-related-empty', t(key))));
  const isCurrent = () => $('cw-project-details').dataset.projectId === projectId;
  showNote('loadingRelations');
  try {
    const { tasks, followups } = await loadProjectRelations(projectId);
    if (!isCurrent()) return;
    fillRelated(taskHost, 'tasks', tasks, task => ({
      title: task.title || t('task'),
      meta: statusText(task.status) + (task.due_date ? ' · ' + t('taskDue') + ': ' + dateText(task.due_date) : ''),
      note: dataOf(task).description
    }));
    fillRelated(followupHost, 'followups', followups, record => ({
      title: record.title || t('followup'),
      meta: dateText(record.record_date) + ' · ' + statusText(record.status),
      note: dataOf(record).outcome
    }));
  } catch {
    if (isCurrent()) showNote('relationLoadFailed');
  }
}

function fillRelated(host, tab, records, describe) {
  host.replaceChildren(...records.slice(0, RELATED_LIMIT).map(record => {
    const { title, meta, note } = describe(record);
    const row = button('', 'cw-related-row cw-related-row-action', () => openRelatedRecord(tab, record));
    row.dataset.relatedRecordId = String(record.id);
    row.dataset.relatedRecordType = tab;
    row.setAttribute('aria-label', t('edit') + ': ' + title);
    row.append(el('strong', '', title), el('span', 'cw-related-meta', meta));
    if (note) row.append(el('span', 'cw-related-note', note));
    return row;
  }));
  if (!records.length) host.append(el('p', 'cw-related-empty', t('noRelatedRecords')));
  if (records.length > RELATED_LIMIT) host.append(el('p', 'cw-related-more', '+' + (records.length - RELATED_LIMIT)));
}

// ---------- Activity history ----------
const EVENT_TITLES = { created: 'activityCreated', deleted: 'activityDeleted', status_changed: 'activityStatusChanged' };
export const eventTitle = event => t(EVENT_TITLES[event.event_type] || 'activityUpdated');
export const statusChange = event =>
  (event.old_status ? statusText(event.old_status) : t('statusInitial')) + ' → ' + (event.new_status ? statusText(event.new_status) : t('statusCleared'));

let historyRequest = 0; // only the newest request may fill the dialog

export async function openActivityHistory(record) {
  const current = ++historyRequest;
  const dialog = $('cw-status-history-dialog'), list = $('cw-status-history-list');
  const feedback = (message, kind) => showMessage('cw-status-history-feedback', message, kind);
  $('cw-status-history-title').textContent = t('statusHistoryTitle') + ' · ' + (record.title || '');
  $('cw-status-history-note').textContent = t('activityHistoryNote');
  $('cw-status-history-close').setAttribute('aria-label', t('close'));
  $('cw-status-history-done').textContent = t('close');
  feedback(t('activityHistoryLoading'));
  list.replaceChildren();
  dialog.showModal();
  try {
    const events = await loadActivityHistory(record.id);
    if (!dialog.open || current !== historyRequest) return;
    feedback(events.length ? '' : t('activityHistoryEmpty'));
    list.replaceChildren(...events.map(historyItem));
  } catch (error) {
    if (current === historyRequest) feedback(error.message || t('activityHistoryError'), 'error');
  }
}

function historyItem(event) {
  const item = el('li', 'cw-status-history-item');
  item.append(el('p', 'cw-status-history-change', eventTitle(event)));
  if (event.event_type === 'status_changed') {
    item.append(el('p', 'cw-status-history-change', statusChange(event)));
  } else if (Array.isArray(event.changed_fields) && event.changed_fields.length) {
    item.append(el('p', 'cw-status-history-fields', t('activityFields') + ': ' + event.changed_fields.map(fieldName).join(' · ')));
  }
  const occurred = new Date(event.occurred_at);
  item.append(el('time', 'cw-status-history-time',
    Number.isNaN(occurred.getTime()) ? String(event.occurred_at || '') : occurred.toLocaleString(dateLocale())));
  return item;
}
