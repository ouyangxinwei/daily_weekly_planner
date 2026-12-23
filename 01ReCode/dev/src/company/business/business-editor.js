// Editor for projects, tasks and follow-ups: form, payload, saving and deleting.
import { $, el, formField, setOptions } from '../shared/company-dom.js';
import { invalidateRecords, loadReferences, request } from './business-data.js';
import { listFeedback, refreshCurrentTab, switchTab } from './business-nav.js';
import { dataOf, findCustomer, findProject, followupProjectId, isListTab, state } from './business-state.js';
import { choicesOf, t } from './business-text.js';

const TEXT_MAX = 5000;
const recordPath = record => '/records/' + encodeURIComponent(record.id);
const dateInput = value => (value ? String(value).slice(0, 10) : '');
const read = id => $(id).value.trim();

export const PROJECT_STATUSES = ['planned', 'active', 'on_hold', 'completed', 'cancelled'];
export const TASK_STATUSES = ['todo', 'in_progress', 'blocked', 'completed'];
export const FOLLOWUP_STATUSES = ['pending', 'completed'];
const FOLLOWUP_METHODS = ['phone', 'email', 'meeting', 'message', 'other'];

// 'completed' reads differently for tasks and follow-ups than for projects.
export const doneChoices = statuses => statuses.map(status => [status, t(status === 'completed' ? 'done' : status)]);

export function mountEditor(host) {
  const dialog = el('dialog', 'cw-dialog');
  dialog.id = 'cw-business-editor';
  dialog.innerHTML = `
    <form id="cw-business-form" class="cw-editor-form">
      <div class="cw-dialog-head"><div><p class="cw-eyebrow">BUSINESS RECORD</p><h2 id="cw-business-editor-title"></h2></div><button class="close-btn" id="cw-business-close" type="button" aria-label="Close">×</button></div>
      <div id="cw-business-fields" class="cw-form-grid"></div>
      <p class="cw-form-error" id="cw-business-error" role="alert"></p>
      <div class="cw-dialog-actions"><button class="secondary" id="cw-business-cancel" type="button"></button><button class="primary" id="cw-business-save" type="submit"></button></div>
    </form>`;
  host.append(dialog);
  $('cw-business-form').addEventListener('submit', saveEditor);
  $('cw-business-close').addEventListener('click', closeEditor);
  $('cw-business-cancel').addEventListener('click', closeEditor);
  dialog.addEventListener('click', event => { if (event.target === dialog) closeEditor(); });
}

function closeEditor() {
  $('cw-business-editor').close();
  state.editing = null;
}

function add(options) {
  const { wrap, input } = formField(options);
  if (['text', 'textarea', undefined].includes(options.type)) input.maxLength = TEXT_MAX;
  $('cw-business-fields').append(wrap);
  return input;
}

// ---------- Form ----------
const customerChoices = () => [['', t('chooseCustomer')], ...state.customers.map(customer => [customer.id, customer.title])];
const projectsOf = customerId => [['', t('noProject')], ...state.projects
  .filter(project => project.parent_record_id === customerId).map(project => [project.id, project.title])];

const FORMS = {
  projects: { title: 'newProject', fill: fillProject, read: readProject },
  tasks: { title: 'newTask', fill: fillTask, read: readTask },
  followups: { title: 'newFollowup', fill: fillFollowup, read: readFollowup }
};

export async function openEditor(record = null) {
  try {
    await loadReferences();
  } catch (error) {
    listFeedback(error.message, true);
    return;
  }
  const form = FORMS[state.tab];
  if (!form) return; // the tab changed while loading
  if (state.tab !== 'tasks' && !state.customers.length) { listFeedback(t('customerMissing')); return; }
  state.editing = record;
  $('cw-business-editor-title').textContent = t(record ? 'edit' : form.title);
  $('cw-business-cancel').textContent = t('cancel');
  $('cw-business-save').textContent = t('save');
  $('cw-business-error').textContent = '';
  $('cw-business-fields').replaceChildren();
  form.fill(record, dataOf(record));
  $('cw-business-editor').showModal();
  $('cw-biz-title').focus();
}

// Opens the editor of a record shown on another page.
export async function openRelatedRecord(tab, record) {
  if (!record?.id || !isListTab(tab)) return;
  $('cw-project-details').close();
  switchTab(tab);
  await openEditor(record);
}

function fillProject(record, data) {
  add({ label: t('projectTitle') + ' *', id: 'cw-biz-title', value: record?.title, wide: true });
  add({ label: t('customer') + ' *', id: 'cw-biz-customer', type: 'select', choices: customerChoices(), value: record?.parent_record_id || '' });
  add({ label: t('status'), id: 'cw-biz-status', type: 'select', choices: choicesOf(PROJECT_STATUSES), value: record?.status || 'planned' });
  add({ label: t('startDate'), id: 'cw-biz-start', type: 'date', value: dateInput(record?.record_date) });
  add({ label: t('dueDate'), id: 'cw-biz-due', type: 'date', value: dateInput(record?.due_date) });
  const mode = add({
    label: t('progressMode'), id: 'cw-biz-progress-mode', type: 'select',
    choices: [['manual', t('manualProgress')], ['auto', t('autoProgress')]], value: data.progress_mode === 'auto' ? 'auto' : 'manual'
  });
  const progress = add({
    label: t('progressPercent'), id: 'cw-biz-progress', type: 'number',
    value: String(data.manual_progress_percent ?? data.progress_percent ?? 0), props: { min: '0', max: '100', step: '1', required: true }
  });
  const hint = el('p', 'cw-form-hint');
  hint.id = 'cw-biz-progress-hint';
  $('cw-business-fields').append(hint);
  const showMode = () => {
    const automatic = mode.value === 'auto';
    progress.disabled = automatic;
    hint.textContent = t(automatic ? 'progressAutoHint' : 'progressManualHint');
  };
  mode.addEventListener('change', showMode);
  showMode();
  add({ label: t('description'), id: 'cw-biz-description', type: 'textarea', value: data.description, wide: true });
}

function fillTask(record, data) {
  add({ label: t('taskTitle') + ' *', id: 'cw-biz-title', value: record?.title, wide: true });
  add({
    label: t('taskProject') + ' *', id: 'cw-biz-project', type: 'select',
    choices: [['', t('chooseCustomer')], ...state.projects.map(project => [project.id, project.title])],
    value: record?.parent_record_id || state.lists.tasks.projectId || ''
  });
  add({ label: t('taskStatus'), id: 'cw-biz-status', type: 'select', choices: doneChoices(TASK_STATUSES), value: record?.status || 'todo' });
  add({ label: t('taskDue'), id: 'cw-biz-due', type: 'date', value: dateInput(record?.due_date) });
  add({ label: t('description'), id: 'cw-biz-description', type: 'textarea', value: data.description, wide: true });
}

function fillFollowup(record, data) {
  const customerId = data.customer_id || record?.related_record_ids?.[0] || record?.parent_record_id || '';
  // Known issue kept from the original: this shows UTC, but saving reads the value as local time.
  const dateTimeInput = value => (value ? new Date(value) : new Date()).toISOString().slice(0, 16);
  add({ label: t('followupTitle') + ' *', id: 'cw-biz-title', value: record?.title, wide: true });
  const customer = add({ label: t('customer') + ' *', id: 'cw-biz-customer', type: 'select', choices: customerChoices(), value: customerId });
  const project = add({
    label: t('linkedProject'), id: 'cw-biz-project', type: 'select',
    choices: projectsOf(customerId), value: record ? followupProjectId(record) : ''
  });
  customer.addEventListener('change', () => setOptions(project, projectsOf(customer.value), project.value));
  add({ label: t('method'), id: 'cw-biz-method', type: 'select', choices: choicesOf(FOLLOWUP_METHODS), value: data.method || 'phone' });
  add({ label: t('status'), id: 'cw-biz-status', type: 'select', choices: doneChoices(FOLLOWUP_STATUSES), value: record?.status || 'pending' });
  add({ label: t('followupDate'), id: 'cw-biz-date', type: 'datetime-local', value: dateTimeInput(record?.record_date) });
  add({ label: t('outcome'), id: 'cw-biz-outcome', type: 'textarea', value: data.outcome, wide: true });
  add({ label: t('nextDate'), id: 'cw-biz-next', type: 'date', value: data.next_follow_up_date });
  add({ label: t('notes'), id: 'cw-biz-notes', type: 'textarea', value: data.notes, wide: true });
}

// ---------- Payload: these throw an Error with the message to show ----------
function readRequired() {
  const title = read('cw-biz-title'), customerId = read('cw-biz-customer');
  if (!title || !customerId) throw new Error(t('required'));
  return { title, customerId, business_type: findCustomer(customerId)?.business_type || null, status: read('cw-biz-status') };
}

function readProject(previous) {
  const { customerId, ...common } = readRequired();
  const mode = read('cw-biz-progress-mode'), progress = Number(read('cw-biz-progress'));
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) throw new Error(t('invalidProgress'));
  const manual = mode === 'manual';
  return {
    record_type: 'project', ...common, parent_record_id: customerId,
    record_date: read('cw-biz-start') || null, due_date: read('cw-biz-due') || null,
    data: {
      ...previous,
      description: read('cw-biz-description'),
      progress_mode: mode,
      // In automatic mode the server calculates progress_percent; the manual value is only remembered.
      progress_percent: manual ? progress : Number(previous.progress_percent ?? 0),
      manual_progress_percent: manual ? progress : Number(previous.manual_progress_percent ?? previous.progress_percent ?? progress)
    }
  };
}

function readTask(previous) {
  const title = read('cw-biz-title'), project = findProject(read('cw-biz-project'));
  if (!title) throw new Error(t('required'));
  if (!project) throw new Error(t('requiredTaskProject'));
  return {
    record_type: 'task', title,
    business_type: findCustomer(project.parent_record_id)?.business_type || project.business_type || null,
    status: read('cw-biz-status'), parent_record_id: project.id, due_date: read('cw-biz-due') || null,
    data: { ...previous, description: read('cw-biz-description') }
  };
}

function readFollowup() {
  const { customerId, ...common } = readRequired();
  const projectId = read('cw-biz-project') || null, when = read('cw-biz-date');
  return {
    record_type: 'follow_up', ...common,
    parent_record_id: projectId || customerId,
    related_record_ids: projectId ? [customerId] : [],
    record_date: (when ? new Date(when) : new Date()).toISOString(),
    data: {
      customer_id: customerId, project_id: projectId, project_title: findProject(projectId)?.title || '',
      method: read('cw-biz-method'), outcome: read('cw-biz-outcome'),
      next_follow_up_date: read('cw-biz-next') || null, notes: read('cw-biz-notes')
    }
  };
}

// ---------- Saving and deleting ----------
async function saveEditor(event) {
  event.preventDefault();
  const message = $('cw-business-error'), saveButton = $('cw-business-save');
  message.textContent = '';
  saveButton.disabled = true;
  try {
    const payload = FORMS[state.tab].read(dataOf(state.editing));
    if (state.editing) {
      const { record_type, ...changes } = payload; // the type of a saved record never changes
      await request(recordPath(state.editing), 'PATCH', changes);
    } else {
      await request('/records', 'POST', payload);
    }
    closeEditor();
    invalidateRecords();
    await refreshCurrentTab();
  } catch (error) {
    message.textContent = error.message || t('failed');
  } finally {
    saveButton.disabled = false;
  }
}

const DELETE_QUESTIONS = { projects: 'confirmDeleteProject', tasks: 'confirmDeleteTask', followups: 'confirmDeleteFollowup' };

export async function removeRecord(record) {
  if (!window.confirm(t(DELETE_QUESTIONS[state.tab]) + '\n' + record.title)) return;
  try {
    await request(recordPath(record), 'DELETE');
    invalidateRecords();
    await refreshCurrentTab();
  } catch (error) {
    listFeedback(error.message || t('failed'), true);
  }
}
