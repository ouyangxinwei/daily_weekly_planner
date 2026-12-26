// Frame shared by the overview and analysis pages: panel, labels, loading, errors and refresh.
import { $, button, el, showMessage } from '../../shared/company-dom.js';
import { formatAmountMicros } from '../../rules/company-records-rules.js';
import { ENTRY_MAX_AGE_MS, loadRecordSets } from '../business-data.js';
import { openProjectById } from '../business-dialogs.js';
import { openRelatedRecord } from '../business-editor.js';
import { openCustomer } from '../business-nav.js';
import { state } from '../business-state.js';
import { t } from '../business-text.js';

const SET_NAMES = { customer: 'customers', project: 'projects', task: 'tasks', follow_up: 'followups', transaction: 'transactions' };

// Complete sets by name: loadSets(['customer', 'project'], 0) -> { customers, projects }
export async function loadSets(types, maxAgeMs) {
  const sets = await loadRecordSets(types, maxAgeMs);
  const data = Object.fromEntries(types.map((type, index) => [SET_NAMES[type], sets[index]]));
  // Links from these pages need the names of customers and projects.
  if (data.customers) state.customers = data.customers;
  if (data.projects) state.projects = data.projects;
  return data;
}

// Creates a page for the navigation.
//   prefix    id prefix of the page elements; `<prefix>-refresh` and `<prefix>-feedback` must exist
//   labels    { id suffix: text key or function }
//   contents  id suffixes emptied after a failure and by clear()
//   loading / failed   text keys
//   load(maxAgeMs)     reads the data
//   render(data)       fills the page; also called again when the language changes
//   bind(rerender)     optional: extra events
export function createPage({ tab, label = tab, panelId, panelClass, prefix, markup, labels, contents, loading, failed, load, render, bind }) {
  const node = suffix => $(prefix + '-' + suffix);
  let data = null;
  let latest = 0; // a newer load replaces an older one that is still running

  function updateLabels() {
    for (const [suffix, key] of Object.entries(labels)) node(suffix).textContent = typeof key === 'function' ? key() : t(key);
  }
  function rerender() {
    updateLabels();
    if (data) render(data);
  }
  async function reload(maxAgeMs = ENTRY_MAX_AGE_MS) {
    const current = ++latest;
    const refreshButton = node('refresh');
    refreshButton.disabled = true;
    updateLabels();
    showMessage(prefix + '-feedback', t(loading));
    try {
      const loaded = await load(maxAgeMs);
      if (current !== latest) return;
      data = loaded;
      render(data);
      showMessage(prefix + '-feedback');
    } catch (error) {
      if (current !== latest) return;
      data = null;
      contents.forEach(suffix => node(suffix).replaceChildren());
      showMessage(prefix + '-feedback', error.message || t(failed), 'error');
    } finally {
      if (current === latest) refreshButton.disabled = false;
    }
  }

  return {
    tab, label, panelId,
    createPanel() {
      const panel = el('section', 'cw-panel ' + panelClass);
      panel.id = panelId;
      panel.innerHTML = markup;
      return panel;
    },
    bindPanel() {
      updateLabels();
      node('refresh').addEventListener('click', () => reload(0));
      bind?.(rerender);
    },
    open: () => { reload(); },
    refresh: () => reload(),
    relabel: () => { if (data) rerender(); else reload(); }, // without data: shows the message again
    clear() {
      latest++;
      data = null;
      contents.forEach(suffix => node(suffix).replaceChildren());
      showMessage(prefix + '-feedback');
      node('refresh').disabled = false;
    }
  };
}

// ---------- Building blocks ----------
export const upperFirst = text => text[0].toUpperCase() + text.slice(1);

export const RECORD_TYPE_LABELS = { customer: 'customerRecord', project: 'project', task: 'task', follow_up: 'followup' };

export function openRecord(type, record) {
  if (type === 'customer') openCustomer(record.id);
  else if (type === 'project') openProjectById(record.id);
  else openRelatedRecord(type === 'task' ? 'tasks' : 'followups', record);
}

// Small card with a label and a number; a button when it has an action.
export function kpi(className, labelKey, value, onClick) {
  const card = onClick ? button('', className, onClick) : el('article', className);
  card.append(el(onClick ? 'span' : 'small', '', t(labelKey)), el('strong', '', String(value)));
  return card;
}

export function progressTrack(trackClass, fillClass, percent) {
  const track = el('span', trackClass), fill = el('span', fillClass);
  fill.style.width = percent + '%';
  track.append(fill);
  return track;
}

// Income, expense, net and planned amounts: [text key, text, css class]
export function amounts(totals, currency, keyPrefix) {
  const money = micros => formatAmountMicros(micros, currency);
  return [
    [keyPrefix + 'Income', money(totals.income), 'cw-amount-income'],
    [keyPrefix + 'Expense', money(totals.expense), 'cw-amount-expense'],
    [keyPrefix + 'Net', money(totals.net), totals.net < 0n ? 'cw-amount-expense' : 'cw-amount-income'],
    [keyPrefix + 'Planned', money(totals.plannedIncome) + ' / ' + money(totals.plannedExpense), '']
  ];
}

export function amountRows(rowClass, totals, currency, keyPrefix) {
  return amounts(totals, currency, keyPrefix).map(([key, text, className]) => {
    const row = el('div', rowClass);
    row.append(el('span', '', t(key)), el('strong', className, text));
    return row;
  });
}

// Replaces the content of a host, or shows a note when there is nothing to list.
export function fill(id, nodes, emptyClass, emptyKey) {
  $(id).replaceChildren(...(nodes.length || !emptyKey ? nodes : [el('p', emptyClass, t(emptyKey))]));
}
