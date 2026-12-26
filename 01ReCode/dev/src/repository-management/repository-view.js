// The window of the module: its markup, the list, the form and the import preview. No data is kept here.
import { createElement } from '../platform/shared/dom.js';
import { categoriesOf, statistics, tagsOf, wordList } from './repository-model.js';
import { nameOf, T, valueFromName, valuesOf } from './repository-text.js';

const PROMPT = '../../docs/github-repository-export-prompt.md'; // in the root of the repository

// data-rm-text, -placeholder and -label name the text to show, see translate().
// data-rm-change marks buttons that change the list; they are disabled while that is not possible.
const field = (id, label, control, wide = '') => `<div class="rm-field ${wide}"><label for="repository-${id}" data-rm-text="${label}"></label>${control}</div>`;
const filter = (id, label) => `<label><span class="sr-only" data-rm-text="${label}"></span><select id="repository-${id}-filter"></select></label>`;
// The message follows the form and the preview, so that it can be seen there however long the list is.
const SHELL = `
<div class="rm-shell">
  <header class="rm-header">
    <div class="rm-header-copy">
      <h2 id="repository-management-title" data-rm-text="title"></h2>
      <p class="rm-subtitle" data-rm-text="subtitle"></p>
    </div>
    <div class="rm-actions">
      <button class="secondary" id="repository-add" type="button" data-rm-change data-rm-text="add"></button>
      <button class="secondary" id="repository-export" type="button" data-rm-text="export"></button>
      <button class="secondary" id="repository-import" type="button" data-rm-change data-rm-text="import"></button>
      <a class="rm-link-button" id="repository-github-prompt" href="${PROMPT}" target="_blank" rel="noopener noreferrer" data-rm-text="githubPrompt"></a>
      <button class="secondary rm-clear-button" id="repository-clear" type="button" data-rm-change data-rm-text="clearAll"></button>
      <button class="close-btn" id="repository-close" type="button" data-rm-label="close">×</button>
    </div>
  </header>
  <div class="rm-stats" id="repository-stats" aria-live="polite"></div>
  <div class="rm-toolbar">
    <input class="rm-search" id="repository-search" type="search" data-rm-placeholder="search">
    ${filter('category', 'categoryFilter')}
    ${filter('status', 'statusFilter')}
    ${filter('tag', 'tagFilter')}
  </div>
  <form class="rm-editor rm-hidden" id="repository-editor" novalidate>
    <h3 id="repository-editor-title"></h3>
    <div class="rm-form-grid">
      ${field('name', 'name', '<input id="repository-name" maxlength="120" required>')}
      ${field('url', 'url', '<input id="repository-url" type="url" placeholder="https://github.com/owner/repository" required>')}
      ${field('category', 'category', '<input id="repository-category" maxlength="60" list="repository-category-options"><datalist id="repository-category-options"></datalist>')}
      ${field('status', 'status', '<select id="repository-status"></select>')}
      ${field('priority', 'priority', '<select id="repository-priority"></select>')}
      ${field('branch', 'branch', '<input id="repository-branch" maxlength="120">')}
      ${field('tech', 'techList', '<input id="repository-tech" placeholder="JavaScript, Python, FastAPI">', 'rm-wide')}
      ${field('tags', 'tagList', '<input id="repository-tags" data-rm-placeholder="tagExample">', 'rm-wide')}
      ${field('notes', 'notes', '<textarea id="repository-notes" maxlength="5000"></textarea><small class="rm-hint" data-rm-text="notesHint"></small>', 'rm-wide')}
    </div>
    <div class="rm-editor-actions">
      <button class="secondary" id="repository-cancel-edit" type="button" data-rm-text="cancel"></button>
      <button class="primary" type="submit" data-rm-text="save"></button>
    </div>
  </form>
  <section class="rm-preview rm-hidden" id="repository-import-preview">
    <h3 data-rm-text="importTitle"></h3>
    <div class="rm-stats" id="repository-import-summary"></div>
    <p class="rm-muted" data-rm-text="importRule"></p>
    <pre class="rm-preview-list" id="repository-import-details"></pre>
    <div class="rm-editor-actions">
      <button class="secondary" id="repository-import-cancel" type="button" data-rm-text="discard"></button>
      <button class="primary" id="repository-import-confirm" type="button" data-rm-text="confirmImport"></button>
    </div>
  </section>
  <p class="rm-status" id="repository-status-message" role="status" aria-live="polite"></p>
  <section class="rm-list" id="repository-list" aria-live="polite"></section>
  <input id="repository-import-file" type="file" accept="application/json,.json" hidden>
</div>`;

let root = null;
export const $ = id => root.querySelector('#repository-' + id);
export const setShown = (id, shown) => $(id).classList.toggle('rm-hidden', !shown);

export function mountView(dialog) {
  root = dialog;
  root.dataset.noTranslate = ''; // the platform must not translate what the user wrote
  root.innerHTML = SHELL;
  translate();
}

// ---------- Texts and choices ----------
function setOptions(select, options, value) {
  select.replaceChildren(...options.map(([optionValue, label]) => createElement('option', { value: optionValue, text: label })));
  select.value = value;
  if (select.selectedIndex < 0) select.selectedIndex = 0; // the chosen value no longer exists
}
const choices = kind => valuesOf(kind).map(value => [value, nameOf(kind, value)]);

// Texts that do not depend on the list. Called once at the start and after a change of the language.
export function translate() {
  root.querySelectorAll('[data-rm-text]').forEach(element => { element.textContent = T(element.dataset.rmText); });
  root.querySelectorAll('[data-rm-placeholder]').forEach(element => { element.placeholder = T(element.dataset.rmPlaceholder); });
  root.querySelectorAll('[data-rm-label]').forEach(element => { element.setAttribute('aria-label', T(element.dataset.rmLabel)); });
  setOptions($('status'), choices('status'), $('status').value);
  setOptions($('priority'), choices('priority'), $('priority').value);
  $('category-options').replaceChildren(...choices('category').map(([, name]) => createElement('option', { value: name })));
  document.getElementById('open-repository-management').textContent = T('title');
}

// ---------- Filters, statistics and list ----------
export const readFilters = () => ({
  search: $('search').value, category: $('category-filter').value, status: $('status-filter').value, tag: $('tag-filter').value
});
export function clearFilters() {
  $('search').value = '';
  ['category-filter', 'status-filter', 'tag-filter'].forEach(id => { $(id).value = ''; });
}
export function renderFilters(records) {
  const { category, status, tag } = readFilters();
  const named = (kind, values) => values.map(value => [value, nameOf(kind, value)]);
  setOptions($('category-filter'), [['', T('allCategories')], ...named('category', categoriesOf(records))], category);
  setOptions($('status-filter'), [['', T('allStatuses')], ...choices('status')], status);
  setOptions($('tag-filter'), [['', T('allTags')], ...named('tag', tagsOf(records))], tag);
}

const stat = ([key, value]) => createElement('div', { className: 'rm-stat' }, [createElement('span', { text: T(key) }), createElement('strong', { text: String(value) })]);
export const renderStatistics = records => $('stats').replaceChildren(...(records ? Object.entries(statistics(records)).map(stat) : []));

const pill = (text, unfinished) => createElement('span', { className: 'rm-pill' + (unfinished ? ' rm-unfinished' : ''), text });
const line = (key, value) => value && createElement('p', { text: T(key) + ': ' + value });
const cardButton = (key, action) => createElement('button', { type: 'button', className: 'secondary', 'data-rm-change': true, text: T(key), onclick: action });

function card(item, { onEdit, onDelete }) {
  return createElement('article', { className: 'rm-card' }, [
    createElement('div', { className: 'rm-card-head' }, [
      createElement('h3', { text: item.name }),
      pill(nameOf('priority', item.priority) + ' · ' + T('priority'))
    ]),
    createElement('a', { href: item.url, target: '_blank', rel: 'noopener noreferrer', text: item.url }),
    createElement('div', { className: 'rm-meta' }, [
      pill(nameOf('category', item.category)),
      pill(nameOf('status', item.status)),
      ...item.tags.map(tag => pill(nameOf('tag', tag), tag === '未完成'))
    ]),
    line('branch', item.defaultBranch),
    line('tech', item.techStack.join(' · ')),
    line('notes', item.notes),
    createElement('div', { className: 'rm-card-actions' }, [
      cardButton('edit', () => onEdit(item.id)),
      cardButton('delete', () => onDelete(item.id))
    ])
  ]);
}
// emptyText: the text to show when there is no record.
export function renderList(records, emptyText, actions) {
  const empty = emptyText && createElement('div', { className: 'rm-empty', text: T(emptyText) });
  $('list').replaceChildren(...(records.length ? records.map(item => card(item, actions)) : [empty].filter(Boolean)));
}

// ---------- Form ----------
// Built-in names are shown in the language of the page; readForm() returns the values to save.
export function writeForm({ name = '', url = '', defaultBranch = '', category = '待分类', techStack = [], status = '待整理', priority = '中', tags = [], notes = '' } = {}) {
  $('name').value = name;
  $('url').value = url;
  $('branch').value = defaultBranch;
  $('category').value = nameOf('category', category);
  $('tech').value = [].concat(techStack).join(', ');
  $('status').value = status;
  $('priority').value = priority;
  $('tags').value = wordsShown(tags);
  $('notes').value = notes;
}
const wordsShown = tags => (Array.isArray(tags) ? tags : wordList(tags)).map(tag => nameOf('tag', tag)).join(', ');

export const readForm = () => ({
  name: $('name').value,
  url: $('url').value,
  defaultBranch: $('branch').value,
  category: valueFromName('category', $('category').value.trim()),
  techStack: $('tech').value,
  status: $('status').value,
  priority: $('priority').value,
  tags: wordList($('tags').value).map(tag => valueFromName('tag', tag)).join(', '),
  notes: $('notes').value
});

// ---------- Import preview ----------
export function renderPreview(merge) {
  setShown('import-preview', Boolean(merge));
  const parts = merge ? ['added', 'updated', 'skipped'] : [];
  $('import-summary').replaceChildren(...parts.map(key => stat([key, merge[key].length])));
  $('import-details').textContent = parts.map(key => T(key) + ': ' + merge[key].join('、')).join('\n');
}
