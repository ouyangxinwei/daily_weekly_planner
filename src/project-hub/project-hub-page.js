// Entry of project-hub.html: connects the list, the editor and the files with the service.
import '../platform/i18n.js';
import { createEditor } from './project-hub-editor.js';
import { failureText, locatedErrors } from './project-hub-errors.js';
import { exportRegistry, importFile } from './project-hub-files.js';
import { PROJECT_HUB_AI_PROMPT } from './project-hub-ai-prompt.js';
import { bindFilters, renderList } from './project-hub-list.js';
import { createProjectHubService } from './project-hub-service.js';
import { STORAGE_KEY } from './project-hub-storage.js';
import { language, t, translatePage } from './project-hub-text.js';

const THEME_KEY = 'personal-planner:theme:v1'; // shared with the planner
const VIEW_KEY = 'planner:project-hub:view:v1'; // 'cards' or 'rows', apart from the project data
const THEME_COLORS = { light: '#f7f8fc', dark: '#11161e' };
const $ = id => document.getElementById(id);

const service = createProjectHubService();
const editor = createEditor(service, {
  onSaved: () => {
    render();
    showMessage(() => t('saved'));
  },
  onClosed: dataUnavailable => (dataUnavailable ? window.location.reload() : render())
});

// ---------- Messages ----------
// Kept as functions, so they are shown again in the new language.
let message = null;
let recovery = null;

function showMessage(text, isError = false) {
  message = text;
  $('ph-message').classList.toggle('ph-error', isError);
  renderMessages();
}
// While the data cannot be used, only the import is possible.
function showRecovery(text) {
  recovery = text;
  $('ph-new').disabled = Boolean(text);
  $('ph-export').disabled = Boolean(text);
  renderMessages();
}
function renderMessages() {
  for (const [id, text] of [['ph-message', message], ['ph-recovery', recovery]]) {
    $(id).textContent = text ? text() : '';
    $(id).hidden = !text;
  }
}

// ---------- List ----------
let view = 'cards';

function showView(value) {
  view = value === 'rows' ? 'rows' : 'cards';
  document.querySelectorAll('[data-view]').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.view === view)));
}
function savedView() {
  try { return localStorage.getItem(VIEW_KEY); } catch { return null; }
}
function chooseView({ currentTarget }) {
  showView(currentTarget.dataset.view);
  try { localStorage.setItem(VIEW_KEY, view); } catch { /* the view still changes for this visit */ }
  render();
}
function changeStatus(project, status, question, done) {
  if (!window.confirm(t(question))) return;
  const result = service.setStatus(project.id, status);
  if (!result.ok) return showMessage(() => failureText(result), true);
  render();
  showMessage(() => t(done));
}
const actions = {
  edit: project => editor.open(project),
  archive: project => changeStatus(project, 'archived', 'confirmArchive', 'archivedMessage'),
  restore: project => changeStatus(project, 'planned', 'confirmRestore', 'restoredMessage')
};
function render() {
  const registry = service.getRegistry();
  if (registry) renderList(registry.projects, actions, view);
}

// ---------- Language and theme ----------
function showLanguage() {
  $('ph-language').value = language();
  translatePage();
  renderMessages();
  render();
}
function savedTheme() {
  try { return localStorage.getItem(THEME_KEY); } catch { return null; }
}
function showTheme(value) {
  const theme = value === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = THEME_COLORS[theme];
}
function toggleTheme() {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  showTheme(theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* the theme still changes for this visit */ }
}

async function copyAiPrompt() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(PROJECT_HUB_AI_PROMPT);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = PROJECT_HUB_AI_PROMPT;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.append(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      if (!copied) throw new Error('Clipboard copy was unavailable.');
    }
    showMessage(() => t('aiPromptCopied'));
  } catch {
    showMessage(() => t('aiPromptCopyFailed'), true);
  }
}

// ---------- Other tabs ----------
// This page has its own tab: going back closes it, and the planner stays signed in.
// Without a planner tab, the links open the planner as usual.
function returnToPlanner(event) {
  if (!window.opener || window.opener.closed) return;
  event.preventDefault();
  window.opener.focus();
  window.close();
}
function followOtherTabs({ key, newValue }) {
  if (key === THEME_KEY) showTheme(newValue);
  if (key !== STORAGE_KEY) return;
  if (editor.isOpen()) editor.adoptOtherTab();
  else window.location.reload();
}

async function importChosenFile({ target }) {
  const [file] = target.files;
  if (!file) return;
  const result = await importFile(service, file);
  target.value = ''; // the same file can be chosen again
  if (!result) return;
  if (result.ok) {
    showRecovery(null);
    render();
  }
  showMessage(result.message, !result.ok);
}

function start() {
  $('ph-new').addEventListener('click', () => editor.open());
  $('ph-copy-ai-prompt').addEventListener('click', copyAiPrompt);
  $('ph-export').addEventListener('click', () => {
    exportRegistry(service);
    showMessage(() => t('exportDone'));
  });
  $('ph-import').addEventListener('click', () => $('ph-import-file').click());
  $('ph-import-file').addEventListener('change', importChosenFile);
  $('ph-theme').addEventListener('click', toggleTheme);
  $('ph-language').addEventListener('change', event => window.PlannerI18n.setLanguage(event.target.value));
  document.querySelectorAll('[data-return]').forEach(link => link.addEventListener('click', returnToPlanner));
  window.addEventListener('planner-language-change', showLanguage);
  window.addEventListener('storage', followOtherTabs);
  bindFilters(render);
  document.querySelectorAll('[data-view]').forEach(node => node.addEventListener('click', chooseView));
  showView(savedView());

  showTheme(savedTheme());
  const { ok, details } = service.loadResult;
  if (!ok) showRecovery(() => [t('storageError'), ...locatedErrors(details, 6)].join('\n'));
  else if (!service.initialize().ok) showRecovery(() => t('saveFailed'));
  showLanguage();
}
start();
