// List, form and AI import views. Views read the shared state and call the actions passed in.
import { T, show } from './meetings-text.js';
import { FEE_TYPES, FORMATS, REGIONS, aiPrompt, isPast, monthRange, sortKey, todayJst } from './meetings-model.js';
import { state } from './meetings-state.js';
import { createElement as h } from '../platform/shared/dom.js';

// index.html only needs the empty mount section; markup that already exists is reused.
export function mountShell(host) {
  if (host.querySelector('#learning-meetings-root')) return;
  host.innerHTML = '<div class="dialog-head lm-workspace-head"><h2 id="learning-meetings-title">学习会议</h2></div><p class="lm-subtitle" id="learning-meetings-subtitle"></p><div id="learning-meetings-root"></div>';
}

export { h };
const safeName = s => s.replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40);

export function createViews({ render, setMessage, exportCalendar, exportJson, importJsonFile, submitForm, editMeeting, removeMeeting, clearAll, previewImport, importPending }) {
  function badge(text, cls) { return h('span', { className: 'lm-badge ' + (cls || ''), text }); }
  function whenText(m) {
    const range = m.endDate ? m.startDate + ' – ' + m.endDate : m.startDate;
    if (!m.startTime) return range + ' · ' + T('allDay');
    return range + ' ' + m.startTime + (m.endTime ? '–' + m.endTime : '');
  }
  function itemView(m) {
    return h('article', { className: 'lm-item' + (isPast(m) ? ' is-past' : ''), 'data-meeting-id': m.id }, [
      h('div', { className: 'lm-item-head' }, [
        h('strong', { text: m.title }),
        h('span', { className: 'lm-badges' }, [badge(T('r_' + m.region)), badge(T('f_' + m.format), 'lm-format'), m.feeType !== 'unknown' ? badge(T('fee_' + m.feeType), 'lm-fee') : null])
      ]),
      h('div', { className: 'lm-when', text: whenText(m) }),
      m.location ? h('div', { className: 'lm-meta', text: '📍 ' + m.location }) : null,
      m.cost ? h('div', { className: 'lm-meta', text: '💴 ' + m.cost }) : null,
      m.description ? h('p', { className: 'lm-desc', text: m.description }) : null,
      h('div', { className: 'lm-actions' }, [
        m.url ? h('a', { className: 'lm-link', href: m.url, target: '_blank', rel: 'noopener noreferrer', text: T('open') }) : null,
        h('button', { type: 'button', className: 'secondary', text: T('exportOne'), onclick: () => exportCalendar([m], 'meeting-' + safeName(m.title) + '-' + m.startDate + '.ics') }),
        h('button', { type: 'button', className: 'secondary', text: T('edit'), onclick: () => editMeeting(m.id) }),
        h('button', { type: 'button', className: 'secondary lm-danger', text: T('remove'), onclick: () => removeMeeting(m) })
      ])
    ]);
  }
  const ONLINE_FORMATS = ['live', 'recorded', 'hybrid'];
  const OFFLINE_FORMATS = ['offline', 'hybrid'];
  function matchesFilters(m) {
    if (state.filters.format === 'online' && !ONLINE_FORMATS.includes(m.format)) return false;
    if (state.filters.format === 'offline' && !OFFLINE_FORMATS.includes(m.format)) return false;
    if (state.filters.fee !== 'all' && m.feeType !== state.filters.fee) return false;
    if (state.filters.region !== 'all' && m.region !== state.filters.region) return false;
    return true;
  }
  function filterBar(shown, total) {
    const sel = (key, label, options) => {
      const s = h('select', { 'aria-label': label, onchange: e => { state.filters[key] = e.target.value; render(); } });
      options.forEach(([val, text]) => s.append(h('option', { value: val, text, selected: state.filters[key] === val })));
      return h('label', { className: 'lm-filter' }, [h('span', { text: label }), s]);
    };
    return h('div', { className: 'lm-filters' }, [
      sel('format', T('filterFormat'), [['all', T('fAll')], ['online', T('fmtOnline')], ['offline', T('fmtOffline')]]),
      sel('fee', T('filterFee'), [['all', T('fAll')], ['free', T('fee_free')], ['paid', T('fee_paid')]]),
      sel('region', T('filterRegion'), [['all', T('fAll')], ['tokyo', T('r_tokyo')], ['yokohama', T('r_yokohama')]]),
      h('span', { className: 'lm-filter-count', text: T('filterCount', { n: shown, total }) })
    ]);
  }
  function shownMeetings() {
    const sorted = state.meetings.filter(matchesFilters).sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
    return { sorted, upcoming: sorted.filter(m => !isPast(m)), past: sorted.filter(isPast).reverse() };
  }
  function exportAll() {
    render(); // the file must contain what the list shows: take over what another page has saved
    const { sorted, upcoming } = shownMeetings();
    exportCalendar(upcoming.length ? upcoming : sorted, 'learning-meetings-' + todayJst() + '.ics');
  }
  function listView() {
    const { sorted, upcoming, past } = shownMeetings();
    const toolbar = h('div', { className: 'lm-toolbar' }, [
      h('button', { type: 'button', className: 'primary', text: T('add'), onclick: () => { state.editingId = null; state.view = 'form'; render(); } }),
      h('button', { type: 'button', className: 'secondary', text: T('aiOpen'), onclick: () => { Object.assign(state, { pendingImport: null, aiPaste: '', view: 'ai' }); render(); } }),
      h('button', { type: 'button', className: 'secondary', text: T('exportAll'), onclick: exportAll }),
      h('button', { type: 'button', className: 'secondary', text: T('exportJson'), onclick: exportJson }),
      h('button', { type: 'button', className: 'secondary', text: T('importJson'), onclick: importJsonFile }),
      h('button', { type: 'button', className: 'secondary lm-danger', id: 'btn-clear-meetings', text: T('clearAll'), onclick: clearAll }),
      h('span', { className: 'lm-count-info', id: 'meeting-count-info', text: T('countInfo', { n: state.meetings.length }) })
    ]);
    const localNote = h('p', { className: 'lm-note', text: T('localNote') });
    if (!state.meetings.length) return [toolbar, localNote, h('p', { className: 'lm-empty', text: T('empty') })];
    const bar = filterBar(sorted.length, state.meetings.length);
    if (!sorted.length) return [toolbar, localNote, bar, h('p', { className: 'lm-empty', text: T('noMatch') })];
    const section = (label, list) => list.length ? h('section', { className: 'lm-section' }, [h('h3', { text: label + '（' + list.length + '）' }), ...list.map(itemView)]) : null;
    return [toolbar, localNote, bar, h('p', { className: 'lm-note', text: T('reminderNote') }), section(T('upcoming'), upcoming), section(T('past'), past)];
  }
  function field(label, input) { return h('label', { className: 'lm-field' }, [h('span', { text: label }), input]); }
  function formView() {
    const m = state.editingId ? state.meetings.find(x => x.id === state.editingId) : null;
    const v = k => (m ? String(m[k] ?? '') : '');
    const input = (name, type, extra) => h('input', Object.assign({ name, type: type || 'text', value: name === 'reminderMinutes' ? (m ? m.reminderMinutes : 15) : v(name) }, extra || {}));
    const select = (name, values, prefix) => {
      const s = h('select', { name });
      values.forEach(val => s.append(h('option', { value: val, text: T(prefix + val), selected: (m ? m[name] : values[0]) === val })));
      return s;
    };
    const form = h('form', { className: 'lm-form', novalidate: true }, [
      h('h3', { text: m ? T('editTitle') : T('newTitle') }),
      field(T('fTitle') + ' *', input('title', 'text', { maxlength: 300, required: true })),
      h('div', { className: 'lm-grid' }, [
        field(T('fStartDate') + ' *', input('startDate', 'date', { required: true })),
        field(T('fStartTime'), input('startTime', 'time')),
        field(T('fEndDate'), input('endDate', 'date')),
        field(T('fEndTime'), input('endTime', 'time')),
        field(T('fRegion'), select('region', REGIONS, 'r_')),
        field(T('fFormat'), select('format', FORMATS, 'f_'))
      ]),
      h('small', { className: 'lm-hint', text: T('timeHint') }),
      field(T('fLocation'), input('location', 'text', { maxlength: 500 })),
      h('div', { className: 'lm-grid' }, [
        field(T('fCost'), input('cost', 'text', { maxlength: 200 })),
        field(T('fFee'), select('feeType', FEE_TYPES, 'fee_')),
        field(T('fReminder'), input('reminderMinutes', 'number', { min: 0, max: 10080, step: 1 }))
      ]),
      field(T('fUrl'), input('url', 'url', { maxlength: 2000 })),
      field(T('fDescription'), h('textarea', { name: 'description', rows: 3, maxlength: 5000, text: v('description') })),
      h('div', { className: 'dialog-actions' }, [
        h('button', { type: 'button', className: 'secondary', text: T('cancel'), onclick: () => { state.view = 'list'; render(); } }),
        h('button', { type: 'submit', className: 'primary', text: T('save') })
      ])
    ]);
    form.addEventListener('submit', event => { event.preventDefault(); submitForm(form); });
    return [form];
  }
  async function copyPrompt() {
    if (!monthRange(state.aiMonth)) { setMessage('errMonth', {}, true); return; }
    if (!state.aiSource.trim()) { setMessage('errSource', {}, true); return; }
    try { await navigator.clipboard.writeText(aiPrompt(state.aiMonth, state.aiSource)); }
    catch (e) {
      if (!copyShownPrompt()) { setMessage('errCopy', {}, true); return; }
    }
    setMessage('copied');
  }
  // The older way to copy, for browsers that refuse the first one. It needs the visible, selected text.
  function copyShownPrompt() {
    state.promptOpen = true;
    render();
    document.querySelector('.lm-prompt').select();
    return document.execCommand('copy');
  }
  function previewPasted() {
    if (!monthRange(state.aiMonth)) { setMessage('errMonth', {}, true); return; }
    previewImport(state.aiMonth);
  }
  function aiView() {
    if (!state.aiMonth) state.aiMonth = todayJst().slice(0, 7);
    const promptBox = h('textarea', { className: 'lm-prompt', rows: 8, readonly: true });
    const showPrompt = () => { promptBox.value = aiPrompt(state.aiMonth, state.aiSource); };
    showPrompt();
    const monthInput = h('input', { type: 'month', id: 'meeting-filter-month', value: state.aiMonth, oninput: e => { state.aiMonth = e.target.value; showPrompt(); } });
    const source = h('textarea', { className: 'lm-source', id: 'meeting-input-text', rows: 8, placeholder: T('sourcePlaceholder'), oninput: e => { state.aiSource = e.target.value; showPrompt(); } });
    source.value = state.aiSource;
    const details = h('details', { className: 'lm-prompt-details', open: state.promptOpen, ontoggle: e => { state.promptOpen = e.target.open; } }, [h('summary', { text: T('showPrompt') }), promptBox]);
    const paste = h('textarea', { className: 'lm-paste', rows: 8, placeholder: T('pastePlaceholder'), oninput: e => { state.aiPaste = e.target.value; } });
    paste.value = state.aiPaste;
    const children = [
      h('h3', { text: T('aiTitle') }),
      h('div', { className: 'lm-import-box' }, [
        h('p', { className: 'lm-note', text: T('aiStep1') }),
        field(T('fMonth'), monthInput),
        field(T('sourceLabel'), source)
      ]),
      h('div', { className: 'lm-import-box' }, [
        h('p', { className: 'lm-note', text: T('aiStep2') }),
        h('div', { className: 'lm-toolbar' }, [h('button', { type: 'button', className: 'secondary', text: T('copy'), onclick: copyPrompt })]),
        details
      ]),
      h('div', { className: 'lm-import-box' }, [
        h('p', { className: 'lm-note', text: T('aiStep3') }),
        paste,
        state.importError ? h('p', { id: 'parse-error-area', className: 'lm-message lm-danger-text', role: 'alert', text: show(state.importError) }) : null
      ])
    ];
    if (state.pendingImport) {
      const info = state.pendingImport.month
        ? T('previewInfoMonth', { ok: state.pendingImport.ok.length, outside: state.pendingImport.outside, skip: state.pendingImport.skip })
        : T('previewInfo', { ok: state.pendingImport.ok.length, skip: state.pendingImport.skip });
      children.push(h('p', { className: 'lm-note', text: info }));
      children.push(h('div', { className: 'lm-preview' }, state.pendingImport.ok.map(m => h('div', { text: whenText(m) + ' · ' + m.title }))));
    }
    children.push(h('div', { className: 'dialog-actions' }, [
      h('button', { type: 'button', className: 'secondary', text: T('back'), onclick: () => { state.pendingImport = null; state.view = 'list'; render(); } }),
      h('button', { type: 'button', className: 'secondary', text: T('preview'), onclick: previewPasted }),
      state.pendingImport && state.pendingImport.ok.length ? h('button', { type: 'button', className: 'primary', text: T('importConfirm', { n: state.pendingImport.ok.length }), onclick: importPending }) : null
    ]));
    return children;
  }

  return { listView, formView, aiView };
}
