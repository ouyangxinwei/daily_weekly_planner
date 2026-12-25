import { createProjectHubService } from './project-hub-service.js';
import { getCopy } from './project-hub-copy.js';
import { validateRegistry } from './project-hub-validation.js';

const $ = id => document.getElementById(id);
const THEME_KEY = 'personal-planner:theme:v1';
let service;
let language = 'zh';
let editingId = null;
let copy = getCopy(language);

function text(node, value) { node.textContent = value == null ? '' : String(value); }
function setMessage(message, error = false) {
  const node = $('ph-message');
  text(node, message);
  node.hidden = !message;
  node.classList.toggle('ph-error', error);
}
function statusLabel(status) {
  return ({ planned:copy.statusPlanned, initialized:copy.statusInitialized, active:copy.statusActive, paused:copy.statusPaused, completed:copy.statusCompleted, archived:copy.statusArchived })[status] || status;
}
function priorityLabel(priority) {
  return ({ low:copy.priorityLow, normal:copy.priorityNormal, high:copy.priorityHigh })[priority] || priority;
}
function repoLabel(repository) {
  if (!repository) return copy.noRepository;
  return repository.mode === 'monorepo' ? copy.monorepo : copy.standalone;
}
function create(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) text(node, value);
  return node;
}
function formatDate(value) {
  try { return new Date(value).toLocaleDateString(language === 'ja' ? 'ja-JP' : language === 'en' ? 'en-US' : 'zh-CN'); }
  catch { return value; }
}
function downloadJson(data, filename = 'project-hub-registry.json') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type:'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = create('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
function currentFilters() {
  return {
    query: $('ph-search').value.trim().toLocaleLowerCase(),
    type: $('ph-filter-type').value,
    status: $('ph-filter-status').value,
    repo: $('ph-filter-repo').value
  };
}
function filteredProjects() {
  const registry = service.getRegistry();
  if (!registry) return [];
  const filter = currentFilters();
  return registry.projects.filter(project => {
    if (filter.type !== 'all' && project.type !== filter.type) return false;
    if (filter.status !== 'all' && project.status !== filter.status) return false;
    const mode = project.repository?.mode || 'none';
    if (filter.repo !== 'all' && filter.repo !== mode) return false;
    const haystack = [project.id, project.name, project.description, ...project.tags, ...project.techStack].join(' ').toLocaleLowerCase();
    return !filter.query || haystack.includes(filter.query);
  }).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
}
function renderStats() {
  const stats = service.summary();
  text($('ph-stat-total'), stats.total);
  text($('ph-stat-active'), stats.active);
  text($('ph-stat-planned'), stats.planned);
  text($('ph-stat-archived'), stats.archived);
}
function renderProject(project) {
  const card = create('article', 'ph-project-card');
  const head = create('div', 'ph-project-head');
  const titleWrap = create('div', 'ph-project-title');
  const type = create('span', `ph-type-tag ${project.type === 'app' ? 'is-app' : 'is-game'}`, project.type === 'app' ? 'APP' : 'GAME');
  const id = create('code', 'ph-project-id', project.id);
  const name = create('h3', '', project.name);
  titleWrap.append(type, id, name);
  const status = create('span', `ph-status-tag status-${project.status}`, statusLabel(project.status));
  head.append(titleWrap, status);
  const description = create('p', 'ph-project-description', project.description || '—');
  const meta = create('div', 'ph-project-meta');
  meta.append(create('span', '', `${copy.priority}: ${priorityLabel(project.priority)}`));
  meta.append(create('span', '', repoLabel(project.repository)));
  if (project.repository?.mode === 'monorepo') meta.append(create('code', '', project.repository.projectPath));
  if (project.techStack.length) meta.append(create('span', '', project.techStack.join(' · ')));
  if (project.tags.length) meta.append(create('span', 'ph-tags', project.tags.map(tag => `#${tag}`).join(' ')));
  const footer = create('div', 'ph-project-footer');
  const dates = create('small', '', `${copy.updatedAt}: ${formatDate(project.updatedAt)}`);
  const actions = create('div', 'ph-card-actions');
  if (project.repository?.url) {
    const link = create('a', 'ph-button ph-quiet ph-small', 'GitHub ↗');
    link.href = project.repository.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    actions.append(link);
  }
  if (project.status !== 'archived') {
    const edit = create('button', 'ph-button ph-quiet ph-small', copy.edit);
    edit.type = 'button';
    edit.addEventListener('click', () => openEditor(project));
    actions.append(edit);
  }
  const archive = create('button', 'ph-button ph-quiet ph-small', project.status === 'archived' ? copy.restore : copy.archive);
  archive.type = 'button';
  archive.addEventListener('click', () => {
    const restore = project.status === 'archived';
    if (!window.confirm(restore ? copy.confirmRestore : copy.confirmArchive)) return;
    const result = service.setArchived(project.id, !restore);
    if (!result.ok) return setMessage(result.error, true);
    render();
    setMessage(restore ? copy.restoredMessage : copy.archivedMessage);
  });
  actions.append(archive);
  footer.append(dates, actions);
  card.append(head, description, meta, footer);
  return card;
}
function render() {
  renderStats();
  const list = $('ph-project-list');
  list.replaceChildren();
  const projects = filteredProjects();
  text($('ph-result-count'), `${projects.length} ${copy.searchResults}`);
  if (!projects.length) {
    const empty = create('div', 'ph-empty');
    empty.append(create('div', 'ph-empty-icon', '◫'), create('h3', '', copy.emptyTitle), create('p', '', copy.emptyDescription));
    list.append(empty);
    return;
  }
  projects.forEach(project => list.append(renderProject(project)));
}
function updateCopy() {
  document.querySelectorAll('[data-copy]').forEach(node => {
    const value = copy[node.dataset.copy];
    if (value) text(node, value);
  });
  document.querySelectorAll('[data-copy-placeholder]').forEach(node => {
    const value = copy[node.dataset.copyPlaceholder];
    if (value) node.placeholder = value;
  });
  const title = $('ph-dialog-title');
  if (title) text(title, editingId ? copy.editTitle : copy.newTitle);
  render();
}
function updateRepoFields() {
  const mode = $('ph-repo-mode').value;
  $('ph-repo-fields').hidden = mode === 'none';
  $('ph-project-path-field').hidden = mode !== 'monorepo';
}
function openEditor(project = null) {
  editingId = project?.id || null;
  $('ph-form').reset();
  $('ph-type').disabled = Boolean(project);
  $('ph-type').value = project?.type || 'app';
  $('ph-id').value = project?.id || service.getNextId($('ph-type').value);
  $('ph-name').value = project?.name || $('ph-id').value;
  $('ph-description').value = project?.description || '';
  $('ph-status').value = project?.status === 'archived' ? 'planned' : (project?.status || 'planned');
  $('ph-priority').value = project?.priority || 'normal';
  $('ph-repo-mode').value = project?.repository?.mode || 'none';
  $('ph-repo-url').value = project?.repository?.url || '';
  $('ph-repo-branch').value = project?.repository?.defaultBranch || 'main';
  $('ph-repo-visibility').value = project?.repository?.visibility || 'unknown';
  $('ph-project-path').value = project?.repository?.projectPath || '';
  $('ph-tech').value = (project?.techStack || []).join(', ');
  $('ph-tags').value = (project?.tags || []).join(', ');
  $('ph-notes').value = project?.notes || '';
  $('ph-form-error').textContent = '';
  $('ph-form-eyebrow').textContent = project?.id || 'PROJECT';
  text($('ph-dialog-title'), project ? copy.editTitle : copy.newTitle);
  updateRepoFields();
  $('ph-dialog').showModal();
}
function formInput() {
  return {
    type: $('ph-type').value,
    name: $('ph-name').value,
    description: $('ph-description').value,
    status: $('ph-status').value,
    priority: $('ph-priority').value,
    repoMode: $('ph-repo-mode').value,
    repoUrl: $('ph-repo-url').value,
    defaultBranch: $('ph-repo-branch').value,
    visibility: $('ph-repo-visibility').value,
    projectPath: $('ph-project-path').value,
    techStack: $('ph-tech').value,
    tags: $('ph-tags').value,
    notes: $('ph-notes').value
  };
}
function submitForm(event) {
  event.preventDefault();
  const input = formInput();
  if (input.repoMode === 'monorepo' && !input.projectPath.trim()) {
    $('ph-form-error').textContent = copy.monorepoPathRequired;
    return;
  }
  try {
    const result = editingId ? service.update(editingId, input) : service.create(input);
    if (!result.ok) {
      $('ph-form-error').textContent = result.error || 'Save failed.';
      return;
    }
    $('ph-dialog').close();
    $('ph-type').disabled = false;
    render();
    setMessage(copy.saved);
  } catch (error) {
    $('ph-form-error').textContent = error.message || copy.invalidRepo;
  }
}
async function importFile(file) {
  if (!file) return;
  let payload;
  try { payload = JSON.parse(await file.text()); }
  catch { return setMessage('JSON parse error.', true); }
  const errors = validateRegistry(payload);
  if (errors.length) return setMessage(`${copy.importInvalid}${errors.slice(0,8).map(item => `${item.path}: ${item.message}`).join('；')}`, true);
  if (!window.confirm(copy.importConfirm)) return;
  const current = service.getRegistry();
  if (current) downloadJson(current, 'project-hub-before-import.json');
  const result = service.importRegistry(payload);
  if (!result.ok) return setMessage(result.error || 'Import failed.', true);
  $('ph-recovery').hidden = true;
  render();
  setMessage(copy.importDone);
}
function setTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = next === 'dark' ? '#11161e' : '#f7f8fc';
  $('ph-theme').textContent = copy.theme;
  try { localStorage.setItem(THEME_KEY, next); } catch { /* preference is optional */ }
}
function initTheme() {
  let theme = 'dark';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch { /* use default */ }
  document.documentElement.dataset.theme = theme;
  $('ph-theme').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
}

export function initProjectHubPage() {
  language = window.PlannerI18n?.getLanguage?.() || 'zh';
  copy = getCopy(language);
  $('ph-language').value = language;
  $('ph-language').addEventListener('change', event => {
    language = event.target.value;
    window.PlannerI18n?.setLanguage?.(language);
    copy = getCopy(language);
    updateCopy();
  });
  window.addEventListener('planner-language-change', event => {
    language = event.detail?.language || language;
    copy = getCopy(language);
    $('ph-language').value = language;
    updateCopy();
  });
  initTheme();

  service = createProjectHubService();
  if (!service.loadResult.ok) {
    $('ph-recovery').hidden = false;
    text($('ph-recovery'), copy.storageError + (service.loadResult.details?.length ? ' ' + service.loadResult.details.slice(0,5).map(item => item.path + ': ' + item.message).join('；') : ''));
    $('ph-new').disabled = true;
    $('ph-export').disabled = true;
  } else {
    if (service.loadResult.isNew) {
      // First visit creates the isolated registry key; no Planner data is read or changed.
      const result = service.initializeEmpty();
      if (!result.ok) {
        $('ph-recovery').hidden = false;
        text($('ph-recovery'), result.error || copy.storageError);
        $('ph-new').disabled = true;
        $('ph-export').disabled = true;
      }
    }
  }

  $('ph-new').addEventListener('click', () => openEditor());
  $('ph-close').addEventListener('click', () => { $('ph-dialog').close(); $('ph-type').disabled = false; });
  $('ph-cancel').addEventListener('click', () => { $('ph-dialog').close(); $('ph-type').disabled = false; });
  $('ph-form').addEventListener('submit', submitForm);
  $('ph-type').addEventListener('change', () => { $('ph-id').value = service.getNextId($('ph-type').value); $('ph-name').value = $('ph-id').value; });
  $('ph-repo-mode').addEventListener('change', updateRepoFields);
  ['ph-search','ph-filter-type','ph-filter-status','ph-filter-repo'].forEach(id => $(id).addEventListener('input', render));
  $('ph-export').addEventListener('click', () => {
    try { downloadJson(service.exportRegistry()); setMessage(copy.exportDone); }
    catch (error) { setMessage(error.message || copy.noData, true); }
  });
  $('ph-import').addEventListener('click', () => $('ph-import-file').click());
  $('ph-import-file').addEventListener('change', event => {
    importFile(event.target.files?.[0]);
    event.target.value = '';
  });
  updateCopy();
  render();
}