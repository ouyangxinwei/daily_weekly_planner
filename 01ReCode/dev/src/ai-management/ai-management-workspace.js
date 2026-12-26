// Entry: state, user actions and lifecycle. Shared capabilities come only from the registry ctx.
import {
  KEY, MAX_BACKUP_BYTES, isCurrentData, mergeData, newToolId, now, parseBackup, readStored, safeUrl, seedData, toBackup, writeStored
} from './ai-data.js';
import { pageHtml, setI18n, toolFormHtml, tr, unreadableHtml } from './ai-view.js';

const SAVE_FAILED = '本地保存失败，原数据已保留。';
// Actions that stay available while stored data cannot be written.
const READ_ONLY_ACTIONS = ['close', 'toggle-hidden', 'import-json', 'sort-rating'];

const filter = { q: '', category: '', rating: '', sort: 'rating', ratingDirection: -1, hidden: false };
let root = null;
let reportError = () => {};
let state = null;
let readOnly = false;
let renderPending = false;

const $ = id => root.querySelector('#' + id);
const findTool = id => state?.tools.find(tool => tool.id === id);

// ---------- storage ----------
function save(keepUpdatedAt = false) {
  if (readOnly || !state) return false;
  try {
    if (!keepUpdatedAt) state.updatedAt = now();
    writeStored(state);
    return true;
  } catch (error) {
    reportError(error, 'save');
    return false;
  }
}

// Applies a change and saves it; restores the previous state when saving fails.
function commit(change) {
  const before = JSON.stringify(state);
  change();
  if (save()) return true;
  state = JSON.parse(before);
  return false;
}

function load() {
  try {
    state = readStored();
    if (state) return;
    state = seedData();
    if (!save()) readOnly = true;
  } catch (error) {
    state = null;
    readOnly = true;
    reportError(error, 'load');
  }
}

// ---------- page ----------
function toast(text) {
  const box = $('aiwm-toast');
  if (!box) return;
  box.textContent = tr(text);
  box.hidden = false;
}

// Rendering replaces the edit dialog too, so it waits until an open dialog is closed.
function render() {
  if ($('aiwm-dialog')?.open) {
    renderPending = true;
    return;
  }
  renderPending = false;
  root.innerHTML = state ? pageHtml(state, filter) : unreadableHtml();
}

function openForm(tool) {
  const dialog = $('aiwm-dialog');
  dialog.innerHTML = toolFormHtml(state, tool);
  dialog.showModal();
}

function closeDialog() {
  const dialog = $('aiwm-dialog');
  if (dialog?.open) dialog.close();
  if (renderPending) render();
}

// ---------- backup ----------
function exportJson() {
  if (!state || readOnly) return toast('当前数据不可导出。');
  try {
    const url = URL.createObjectURL(new Blob([JSON.stringify(toBackup(state), null, 2)], { type: 'application/json;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ai-work-management-' + now().replace(/[:.]/g, '-').slice(0, 19) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('JSON 备份已导出。');
  } catch (error) {
    reportError(error, 'export');
    toast('JSON 导出失败。');
  }
}

// Used only when the stored data is unreadable: the file replaces it after confirmation.
function restore(incoming) {
  if (!confirm(tr('当前本地数据无法读取。将使用此 JSON 文件恢复 AI 工具资料，继续吗？'))) return;
  const wasReadOnly = readOnly;
  state = incoming;
  readOnly = false;
  const saved = save(true);
  if (!saved) {
    state = null;
    readOnly = wasReadOnly;
  }
  render();
  toast(saved ? 'JSON 数据恢复完成。' : SAVE_FAILED);
}

function mergeImport(incoming) {
  const updated = incoming.tools.filter(tool => findTool(tool.id)).length;
  const message = tr('导入采用按 ID 合并：文件中不存在的本地工具会保留；相同 ID 的工具会以文件内容更新。') + '\n'
    + tr('新增工具') + '：' + (incoming.tools.length - updated) + '，' + tr('更新工具') + '：' + updated + '\n'
    + tr('旧版本中的账号资料将被忽略，不会导入。') + '\n\n' + tr('确认导入吗？');
  if (!confirm(message)) return;
  const saved = commit(() => mergeData(state, incoming));
  render();
  toast(saved ? 'JSON 数据导入完成。' : SAVE_FAILED);
}

async function importJsonFile(file) {
  if (!file) return;
  try {
    if (file.size > MAX_BACKUP_BYTES) throw Error('Backup too large');
    const incoming = parseBackup(await file.text());
    if (state) mergeImport(incoming); else restore(incoming);
  } catch (error) {
    // An invalid file is a user error: shown on the page, not reported.
    console.error('[AI Work Management] import failed', error);
    toast('JSON 文件无效或版本不兼容，未修改本地数据。');
  }
}

// ---------- actions ----------
const actions = {
  'export-json': exportJson,
  'import-json': () => $('aiwm-import-file')?.click(),
  'add-tool': () => openForm(null),
  'edit-tool': id => openForm(findTool(id)),
  close: closeDialog,
  'set-rating'(id, button) {
    if (!findTool(id)) return;
    if (!commit(() => { findTool(id).rating = Number(button.dataset.rating); })) return toast(SAVE_FAILED);
    render();
  },
  'sort-rating'() {
    filter.ratingDirection = filter.sort === 'rating' ? -filter.ratingDirection : -1;
    filter.sort = 'rating';
    render();
  },
  'toggle-hidden'() {
    filter.hidden = !filter.hidden;
    render();
  },
  visibility(id) {
    if (!commit(() => { const tool = findTool(id); tool.visible = tool.visible === false; })) return toast(SAVE_FAILED);
    render();
  },
  'delete-tool'(id) {
    if (!confirm(tr('确定删除此 AI 工具吗？'))) return;
    if (!commit(() => { state.tools = state.tools.filter(tool => tool.id !== id); })) return toast(SAVE_FAILED);
    render();
    toast('工具已删除');
  }
};

function countClick(link) {
  const id = link.dataset.aiToolLink;
  if (readOnly || !findTool(id)) return;
  commit(() => {
    const tool = findTool(id);
    tool.clickCount = (tool.clickCount || 0) + 1;
    tool.lastClickedAt = now();
  });
  const cell = link.closest('tr')?.querySelector('.aiwm-number');
  if (cell) cell.textContent = String(findTool(id).clickCount || 0);
}

function onClick(event) {
  const link = event.target.closest('[data-ai-tool-link]');
  if (link) countClick(link);
  const button = event.target.closest('[data-ai]');
  if (!button) return;
  const action = button.dataset.ai;
  if (readOnly && !READ_ONLY_ACTIONS.includes(action)) return toast('暂时无法保存。');
  actions[action]?.(button.dataset.id, button);
}

function onSubmit(event) {
  const form = event.target;
  if (form.id !== 'aiwm-tool-form') return;
  event.preventDefault();
  if (readOnly) return toast('暂时无法保存。');
  const values = Object.fromEntries(new FormData(form).entries());
  const url = safeUrl(values.url);
  const rating = values.rating === '' ? null : Number(values.rating);
  if (!values.shortName.trim()) return toast('工具名称不能为空。');
  if (!url) return toast('请填写有效的官网网址。');
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) return toast('评分必须为 1～5 星。');

  const saved = commit(() => {
    const stamp = now();
    const old = findTool(form.dataset.id);
    const tool = {
      id: old?.id || newToolId(), shortName: values.shortName.trim(), fullName: values.fullName.trim(), url,
      primaryFunction: values.primaryFunction.trim(), category: values.category.trim() || '其他',
      voiceSupport: values.voiceSupport, note: values.note.trim(), rating,
      visible: old?.visible !== false, clickCount: old?.clickCount || 0, lastClickedAt: old?.lastClickedAt || null,
      createdAt: old?.createdAt || stamp, updatedAt: stamp
    };
    if (old) Object.assign(old, tool); else state.tools.push(tool);
    if (!state.categories.includes(tool.category)) state.categories.push(tool.category);
  });
  if (!saved) return toast(SAVE_FAILED);
  closeDialog();
  render();
  toast('工具已保存');
}

function onInput(event) {
  if (event.target.id !== 'aiwm-search') return;
  filter.q = event.target.value;
  const position = event.target.selectionStart;
  render();
  const search = $('aiwm-search');
  search?.focus();
  search?.setSelectionRange(position, position);
}

function onChange(event) {
  const { id, value } = event.target;
  if (id === 'aiwm-import-file') {
    const file = event.target.files?.[0];
    event.target.value = '';
    importJsonFile(file);
    return;
  }
  if (id === 'aiwm-category') filter.category = value;
  else if (id === 'aiwm-rating') filter.rating = value;
  else if (id === 'aiwm-sort') {
    if (filter.sort !== 'rating' && value === 'rating') filter.ratingDirection = -1;
    filter.sort = value;
  } else return;
  render();
}

// Another tab saved newer data: show it here instead of overwriting it later.
function onStorage(event) {
  if (event.key !== KEY || !event.newValue) return;
  try {
    const data = JSON.parse(event.newValue);
    if (!isCurrentData(data)) return;
    state = data;
    readOnly = false; // another tab has saved valid data again
    render();
  } catch (_) { /* ignore unreadable data from another tab */ }
}

function init(ctx) {
  root = ctx.root;
  reportError = ctx.reportError;
  setI18n(ctx.i18n);
  root.addEventListener('click', onClick);
  root.addEventListener('submit', onSubmit);
  // Escape closes the dialog without closeDialog(). The event does not bubble, so it is captured here.
  root.addEventListener('close', () => { if (renderPending) render(); }, true);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onChange);
  window.addEventListener('planner-language-change', render);
  window.addEventListener('storage', onStorage);
  load();
  render();
}

window.PlannerModules.register({
  id: 'ai-management', name: 'AI 工作管理', owner: '项目所有者',
  mount: '#aiwm-app', workspace: 'ai', init, activate: render
});
