// Editor form for one transaction or document. No requests: records.js saves the payload.
import { $, el, setOptions } from '../shared/company-dom.js';
import {
  CURRENCIES, DOCUMENT_STATUSES, DOCUMENT_TYPES, TRANSACTION_DIRECTIONS, TRANSACTION_STATUSES,
  isValidAmountInput, normalizeAmountInput, recordRelations, relationPayload
} from '../rules/company-records-rules.js';
import { currentFilters, dataOf, isTransactions, state } from './records-state.js';
import { t } from './records-text.js';

const dateInput = value => (value ? String(value).slice(0, 10) : '');
const isoDate = value => (value ? value + 'T00:00:00.000Z' : null);
const translated = values => values.map(value => [value, t(value)]);

// Appends a labelled field; `props` are set on the input itself.
function addField(label, id, type, value = '', props = {}, wide = false) {
  const wrap = el('div', 'field cw-field' + (wide ? ' cw-field-wide' : ''));
  const labelNode = el('label', '', label);
  labelNode.htmlFor = id;
  const input = el(type === 'textarea' ? 'textarea' : 'input');
  if (type !== 'textarea') input.type = type;
  Object.assign(input, { id, value, ...props });
  wrap.append(labelNode, input);
  $('cw-records-fields').append(wrap);
  return input;
}

function addSelect(label, id, choices, selected) {
  const wrap = el('div', 'field cw-field');
  const labelNode = el('label', '', label);
  labelNode.htmlFor = id;
  const select = el('select');
  select.id = id;
  setOptions(select, choices, selected);
  wrap.append(labelNode, select);
  $('cw-records-fields').append(wrap);
  return select;
}

function projectChoices(customerId) {
  const projects = customerId ? state.projects.filter(project => project.parent_record_id === customerId) : state.projects;
  return [['', t('noProject')], ...projects.map(project => [project.id, project.title])];
}

export function openEditor(record = null) {
  const transactions = isTransactions();
  const data = dataOf(record);
  const { customerId, projectId } = recordRelations(record);
  state.editing = record;
  $('cw-records-editor-eyebrow').textContent = transactions ? 'TRANSACTION' : 'BUSINESS DOCUMENT';
  $('cw-records-editor-title').textContent = t((record ? 'edit' : 'new') + (transactions ? 'Transaction' : 'Document'));
  $('cw-records-cancel').textContent = t('cancel');
  $('cw-records-save').textContent = t('save');
  $('cw-records-error').textContent = '';
  $('cw-records-fields').replaceChildren();

  const title = addField(t(transactions ? 'transactionTitle' : 'documentTitle') + ' *', 'cw-rec-title', 'text', record?.title || '', { maxLength: 300, required: true }, true);
  if (transactions) {
    addSelect(t('direction') + ' *', 'cw-rec-direction', translated(TRANSACTION_DIRECTIONS), data.direction || 'income');
    addSelect(t('status'), 'cw-rec-status', translated(TRANSACTION_STATUSES), record?.status || 'completed');
    addField(t('amount') + ' *', 'cw-rec-amount', 'text', record?.amount != null ? normalizeAmountInput(record.amount) ?? '' : '', { inputMode: 'decimal', required: true, maxLength: 24 });
    addSelect(t('currency') + ' *', 'cw-rec-currency', CURRENCIES.map(code => [code, code]), record?.currency || 'JPY');
    addField(t('transactionDate'), 'cw-rec-date', 'date', dateInput(record?.record_date) || new Date().toISOString().slice(0, 10));
    addField(t('category'), 'cw-rec-category', 'text', data.category || '', { maxLength: 80 });
  } else {
    addSelect(t('documentType') + ' *', 'cw-rec-doctype', translated(DOCUMENT_TYPES), data.document_type || 'quote');
    addSelect(t('status'), 'cw-rec-status', translated(DOCUMENT_STATUSES), record?.status || 'draft');
    addField(t('documentNumber'), 'cw-rec-number', 'text', data.document_number || '', { maxLength: 120 });
    addField(t('issueDate'), 'cw-rec-date', 'date', dateInput(record?.record_date));
    addField(t('dueDate'), 'cw-rec-due', 'date', dateInput(record?.due_date));
  }
  const customer = addSelect(t('customer'), 'cw-rec-customer',
    [['', t('noCustomer')], ...state.customers.map(item => [item.id, item.title])],
    customerId || (record ? '' : currentFilters().customerId));
  const project = addSelect(t('project'), 'cw-rec-project', projectChoices(customer.value), projectId);
  customer.addEventListener('change', () => setOptions(project, projectChoices(customer.value), project.value));
  addField(t('notes'), 'cw-rec-notes', 'textarea', data.notes || '', { maxLength: 5000 }, true);

  $('cw-records-editor').showModal();
  title.focus();
}

export function closeEditor() {
  $('cw-records-editor').close();
  state.editing = null;
}

// Reads the form into a request payload; throws an Error with the message to show.
export function readForm() {
  const read = id => $(id).value.trim();
  const title = read('cw-rec-title');
  if (!title) throw new Error(t('required'));

  const projectId = read('cw-rec-project');
  const project = state.projects.find(item => item.id === projectId);
  // A project always belongs to one customer; keep the pair consistent.
  const customerId = read('cw-rec-customer') || project?.parent_record_id || '';
  const customer = state.customers.find(item => item.id === customerId);
  const common = {
    title,
    business_type: customer?.business_type || project?.business_type || null,
    status: read('cw-rec-status'),
    record_date: isoDate(read('cw-rec-date')),
    ...relationPayload(customerId, projectId)
  };
  const data = {
    ...dataOf(state.editing),
    customer_id: customerId || null,
    project_id: projectId || null,
    project_title: project?.title || '',
    notes: read('cw-rec-notes')
  };
  if (!isTransactions()) {
    return {
      record_type: 'document', ...common, due_date: isoDate(read('cw-rec-due')),
      data: { ...data, document_type: read('cw-rec-doctype'), document_number: read('cw-rec-number') }
    };
  }
  const amount = read('cw-rec-amount').replace(/,/g, '');
  if (!isValidAmountInput(amount)) throw new Error(t('invalidAmount'));
  return {
    record_type: 'transaction', ...common, amount: normalizeAmountInput(amount), currency: read('cw-rec-currency'),
    data: { ...data, direction: read('cw-rec-direction'), category: read('cw-rec-category') }
  };
}
