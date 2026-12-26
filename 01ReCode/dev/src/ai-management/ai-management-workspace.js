// Entry: storage, user actions and lifecycle. Shared capabilities come only from the registry ctx.
// Data stays in this browser's localStorage and moves between devices with JSON export / import.
import {
  allCategories, DEFAULT_CATEGORY, KEY, MAX_BACKUP_BYTES, mergeData, newToolId, now, parseBackup, parseStored, safeUrl, seedData, toBackup
} from './ai-data.js';
import { categoryFromName, setI18n, tr } from './ai-text.js';
import { pageHtml, rowsHtml, toolFormHtml, unreadableHtml } from './ai-view.js';

const SAVE_FAILED = '本地保存失败，原数据已保留。';

const filter = { q: '', category: '', rating: '', sort: 'rating', ratingDirection: -1, hidden: false };
let root = null;
let reportError = () => {};
let state = null;         // the tools and categories; null while the stored data cannot be read
let lastRaw;              // the stored text that `state` comes from; undefined before the first read
let pageOutdated = false; // the page does not show the latest state yet

const $ = id => root.querySelector('#' + id);
const findTool = (id, data = state) => data?.tools.find(tool => tool.id === id);

// ---------- storage ----------
// Another page may have saved since this one last read or wrote the data. Take over that version before
// acting, so that saving here never overwrites it. Returns true when the data changed.
// Data that is not understood stays as it is: state is null then, and only a restore can save.
function syncFromStorage() {
  let raw;
  try { raw = localStorage.getItem(KEY); }
  catch (error) {
    reportError(error, 'load');
    return false;
  }
  if (raw === lastRaw || (raw === null && lastRaw !== undefined)) return false;
  lastRaw = raw;
  pageOutdated = true;
  if (raw === null) {
    state = seedData();
    save(state);
    return true;
  }
  try {
    const { data, migrated } = parseStored(raw);
    state = data;
    if (migrated && !save(data)) state = null; // version 1 stays as it is, read-only
  } catch (error) {
    state = null;
    reportError(error, 'load');
  }
  return true;
}

// The only place that writes. Returns false when nothing was saved; `state` is unchanged then.
function save(data) {
  if (lastRaw === undefined) return false; // the storage refused reading: nobody knows what is in it
  const raw = JSON.stringify(data);
  try { localStorage.setItem(KEY, raw); }
  catch (error) {
    reportError(error, 'save');
    return false;
  }
  lastRaw = raw;
  state = data;
  pageOutdated = true;
  return true;
}

// Applies a change to the latest data and saves it. Returns false, with a message, when nothing was saved.
function commit(change) {
  syncFromStorage();
  if (!state) return fail('本地数据无法读取，更改没有保存。请先从 JSON 恢复。');
  const next = structuredClone(state);
  change(next);
  next.updatedAt = now();
  return save(next) || fail(SAVE_FAILED);
}

// The same for one tool, which another page may have deleted meanwhile.
function commitTool(id, change) {
  return toolExists(id) && commit(data => change(findTool(id, data)));
}
function toolExists(id) {
  syncFromStorage();
  return Boolean(findTool(id)) || fail('此工具已不存在，可能已在其他页面删除。');
}

// ---------- page ----------
// An open window covers the page, so its messages appear inside it.
function toast(text) {
  const dialog = $('aiwm-dialog');
  const box = (dialog?.open ? dialog : root).querySelector('.aiwm-toast');
  box.textContent = tr(text);
  box.hidden = false;
}
function fail(text) {
  if (pageOutdated) render();
  toast(text);
  return false;
}

// Rendering replaces the edit window too, so it waits until an open window is closed.
function render() {
  syncFromStorage();
  pageOutdated = true;
  if ($('aiwm-dialog')?.open) return;
  pageOutdated = false;
  if (state && !allCategories(state).includes(filter.category)) filter.category = '';
  root.innerHTML = state ? pageHtml(state, filter) : unreadableHtml();
}
function renderIfOutdated() {
  if (pageOutdated) render();
}

function openForm(tool) {
  renderIfOutdated();
  const dialog = $('aiwm-dialog');
  if (!dialog) return; // the data has just become unreadable: the page says so
  dialog.innerHTML = toolFormHtml(state, tool);
  dialog.showModal();
}
function closeDialog() {
  const dialog = $('aiwm-dialog');
  if (dialog?.open) dialog.close();
  renderIfOutdated();
}

// ---------- files ----------
const fileTime = () => now().replace(/[:.]/g, '-').slice(0, 19);

function saveFile(text, name, type) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportJson() {
  syncFromStorage();
  renderIfOutdated();
  if (!state) return toast('当前数据不可导出。');
  try {
    saveFile(JSON.stringify(toBackup(state), null, 2), 'ai-work-management-' + fileTime() + '.json', 'application/json');
    toast('JSON 备份已导出。');
  } catch (error) {
    reportError(error, 'export');
    toast('JSON 导出失败。');
  }
}

async function importJsonFile(file) {
  let incoming;
  try {
    if (file.size > MAX_BACKUP_BYTES) throw Error('Backup too large');
    incoming = parseBackup(await file.text());
  } catch (error) {
    // An invalid file is a user error: shown on the page, not reported.
    console.warn('[AI Work Management] import refused', error);
    toast('JSON 文件无效或版本不兼容，未修改本地数据。');
    return;
  }
  importData(incoming);
}

function mergeQuestion(incoming) {
  const updated = incoming.tools.filter(tool => findTool(tool.id)).length;
  return tr('导入采用按 ID 合并：文件中不存在的本地工具会保留；相同 ID 的工具会以文件内容更新。') + '\n'
    + tr('新增工具：{added}，更新工具：{updated}', { added: incoming.tools.length - updated, updated }) + '\n'
    + tr('旧版本中的账号资料将被忽略，不会导入。') + '\n\n' + tr('确认导入吗？');
}

// Merges the file, or replaces data that cannot be read.
function importData(incoming) {
  syncFromStorage();
  const restoring = !state;
  const agreed = confirm(restoring ? tr('当前本地数据无法读取。将使用此 JSON 文件恢复 AI 工具资料，继续吗？') : mergeQuestion(incoming));
  if (!agreed) return renderIfOutdated();
  if (syncFromStorage()) return importData(incoming); // the question was about older data: ask again
  if (restoring) return restore(incoming);
  if (!commit(data => mergeData(data, incoming))) return;
  render();
  toast('JSON 数据导入完成。');
}

function restore(incoming) {
  if (lastRaw) saveFile(lastRaw, 'ai-work-management-before-recovery-' + fileTime() + '.txt', 'text/plain');
  if (!save(incoming)) return fail(SAVE_FAILED);
  render();
  toast('JSON 数据恢复完成。');
}

// ---------- actions ----------
const actions = {
  'export-json': exportJson,
  'import-json': () => $('aiwm-import-file').click(),
  'add-tool'() {
    syncFromStorage();
    openForm(null);
  },
  'edit-tool'(id) {
    if (toolExists(id)) openForm(findTool(id));
  },
  close: closeDialog,
  'set-rating'(id, button) {
    if (commitTool(id, tool => { tool.rating = Number(button.dataset.rating); })) render();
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
    if (commitTool(id, tool => { tool.visible = tool.visible === false; })) render();
  },
  'delete-tool'(id) {
    if (!confirm(tr('确定删除此 AI 工具吗？'))) return;
    if (!commit(data => { data.tools = data.tools.filter(tool => tool.id !== id); })) return;
    render();
    toast('工具已删除');
  }
};

function countClick(link) {
  const counted = commitTool(link.dataset.aiToolLink, tool => {
    tool.clickCount = (tool.clickCount || 0) + 1;
    tool.lastClickedAt = now();
  });
  if (counted) render();
}

function onClick(event) {
  const link = event.target.closest('[data-ai-tool-link]');
  if (link) countClick(link);
  const button = event.target.closest('[data-ai]');
  if (button) actions[button.dataset.ai](button.dataset.id, button);
}
// The middle button opens a link too, but it does not cause a 'click'.
function onOtherButton(event) {
  const link = event.target.closest('[data-ai-tool-link]');
  if (link && event.button === 1) countClick(link);
}

function onSubmit(event) {
  const form = event.target;
  if (form.id !== 'aiwm-tool-form') return;
  event.preventDefault();
  const values = Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, value.trim()]));
  const url = safeUrl(values.url);
  if (!values.shortName) return toast('工具名称不能为空。');
  if (!url) return toast('请填写有效的官网网址。');

  const saved = commit(data => {
    const stamp = now();
    // A tool that another page has deleted meanwhile is added again: what was typed must not be lost.
    const old = findTool(form.dataset.id, data);
    // The form shows the built-in categories in the language of the page.
    const { value: categoryShown, defaultValue: categoryBefore } = form.elements.category;
    const category = categoryShown === categoryBefore ? old?.category || DEFAULT_CATEGORY : categoryFromName(values.category, allCategories(data));
    const tool = {
      id: old?.id || newToolId(), shortName: values.shortName, fullName: values.fullName, url,
      primaryFunction: values.primaryFunction, category, voiceSupport: values.voiceSupport, note: values.note, rating: values.rating ? Number(values.rating) : null,
      visible: old?.visible !== false, clickCount: old?.clickCount || 0, lastClickedAt: old?.lastClickedAt || null,
      createdAt: old?.createdAt || stamp, updatedAt: stamp
    };
    if (old) Object.assign(old, tool); else data.tools.push(tool);
    if (!data.categories.includes(tool.category)) data.categories.push(tool.category);
  });
  if (!saved) return;
  closeDialog();
  toast('工具已保存');
}

// Only the rows change: replacing the search field would break off typing with an input method.
function onInput(event) {
  if (event.target.id !== 'aiwm-search') return;
  filter.q = event.target.value;
  $('aiwm-rows').innerHTML = rowsHtml(state, filter);
}

function onChange(event) {
  const { id, value, files } = event.target;
  if (id === 'aiwm-import-file') {
    const [file] = files;
    event.target.value = ''; // the same file can be chosen again
    if (file) importJsonFile(file);
    return;
  }
  if (id === 'aiwm-category') filter.category = value;
  else if (id === 'aiwm-rating') filter.rating = value;
  else if (id === 'aiwm-sort') Object.assign(filter, { sort: value, ratingDirection: -1 });
  else return;
  render();
}

// ---------- lifecycle ----------
function init(ctx) {
  root = ctx.root;
  reportError = ctx.reportError;
  setI18n(ctx.i18n);
  root.dataset.noTranslate = ''; // what the user typed must not be translated; own texts go through tr()
  root.addEventListener('click', onClick);
  root.addEventListener('auxclick', onOtherButton);
  root.addEventListener('submit', onSubmit);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onChange);
  root.addEventListener('close', renderIfOutdated, true); // Escape closes the window without closeDialog(); this event does not bubble
  window.addEventListener('planner-language-change', render);
  window.addEventListener('planner-auth-change', closeDialog); // an open window would block the sign-in page
  window.addEventListener('storage', event => { if (event.key === KEY && syncFromStorage()) render(); });
  render();
}

window.PlannerModules.register({
  id: 'ai-management', name: 'AI 工作管理', owner: '项目所有者',
  mount: '#aiwm-app', workspace: 'ai', init, activate: render
});
