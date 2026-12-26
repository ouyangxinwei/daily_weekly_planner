// Entry: editor, notes, import/export, events and lifecycle.
// Shared capabilities come only from the registry ctx. Data stays in this browser (no network access).
import { dayKey, LANGUAGES, NOTE_MAX, SCHEMA, stamp, TAB_IDS, uid, upgrade, WORKSPACE_VERSION } from './language-model.js';
import { filters, openScripts, pages, shownAnswers, state, toeic } from './language-state.js';
import { $, getRoot, setRoot, toast } from './language-dom.js';
import { act, drawQuestion, ensureStarted, findItem, load, save, setReportError, syncFromStorage } from './language-store.js';
import { clearPicks, pickOption, toeicIndex, toeicPages } from './language-toeic.js';
import { editorHtml, refreshContentList, render } from './language-view.js';

const IMPORT_MAX = 5 * 1024 * 1024;

// Shows the page with the latest data, also when another page has saved in the meantime.
function show() {
  syncFromStorage();
  if (!findItem(state.detailId)) state.detailId = null;
  if (state.tab === 'practice' && !state.detailId) drawQuestion();
  render();
}

// ---------- 编辑、删除、笔记 ----------
// Imported items may use a language outside the standard list: add it as an option so saving keeps it.
function selectLanguage(language) {
  const select = $('lw-lang');
  select.querySelectorAll('[data-extra]').forEach(option => option.remove());
  if (!LANGUAGES.includes(language)) {
    const option = new Option(language, language);
    option.dataset.extra = '';
    select.add(option);
  }
  select.value = language;
}

function openEditor(item) {
  if (state.readOnly) { toast('当前为只读模式，无法编辑。'); return; }
  state.editing = item?.id || null;
  $('lw-form').reset();
  $('lw-editor-title').textContent = item ? '编辑学习内容' : '新增学习内容';
  $('lw-title').value = item?.title || '';
  selectLanguage(item?.language || '英语');
  $('lw-type').value = item?.type || 'vocabulary';
  $('lw-unit').value = item?.unit || '';
  $('lw-level').value = item?.level || '';
  $('lw-category').value = item?.category && item.category !== '未分类' ? item.category : '';
  $('lw-prompt').value = item?.prompt || '';
  $('lw-answer').value = item?.answer || '';
  $('lw-options').value = (item?.options || []).join('\n');
  $('lw-notes').value = item?.notes || '';
  $('lw-editor').showModal();
  $('lw-title').focus();
}

// One option per line. Unchanged options stay as they are: imported ones may be empty or have several lines.
function readOptions(old) {
  const text = $('lw-options').value;
  if (old && text === old.options.join('\n').replace(/\r\n?/g, '\n')) return old.options;
  return text.split('\n').map(x => x.trim()).filter(Boolean);
}

function submitItem() {
  const title = $('lw-title').value.trim();
  if (!title) return;
  const old = state.editing && findItem(state.editing), t = stamp();
  const item = {
    ...(old || {}),
    id: old?.id || uid(),
    title,
    language: $('lw-lang').value,
    type: $('lw-type').value,
    unit: $('lw-unit').value.trim().slice(0, 60),
    level: $('lw-level').value.trim().slice(0, 30),
    category: $('lw-category').value.trim() || '未分类',
    prompt: $('lw-prompt').value.trim(),
    answer: $('lw-answer').value.trim(),
    options: readOptions(old),
    notes: $('lw-notes').value.trim(),
    status: old?.status || 'not_started',          // 编辑不改变学习状态
    lastStudiedAt: old?.lastStudiedAt || null,
    createdAt: old?.createdAt || t,
    updatedAt: t
  };
  const before = state.data.items.slice();
  if (old) state.data.items[state.data.items.indexOf(old)] = item;
  else state.data.items.unshift(item);
  if (!save()) { state.data.items = before; return; }
  $('lw-editor').close();
  if (!old) { state.tab = 'content'; state.data.settings.activeTab = 'content'; state.detailId = null; pages.content = 1; save(); }
  show();
  toast(old ? '学习内容已更新' : '学习内容已保存');
}

function deleteItem(id) {
  const item = findItem(id);
  if (!item) return;
  if (state.readOnly) { toast('当前为只读模式，无法删除。'); return; }
  if (!confirm('确定删除学习内容「' + item.title + '」？相关学习记录和笔记会保留。')) return;
  const before = state.data.items;
  state.data.items = state.data.items.filter(x => x.id !== id);
  if (!save()) { state.data.items = before; return; }
  if (state.detailId === id) state.detailId = null;
  if (state.quizId === id) state.quizId = null;
  show();
  toast('学习内容已删除，历史记录和笔记已保留');
}

function addNote(item) {
  const box = $('lw-note-new');
  const text = (box?.value || '').trim();
  if (!text) { toast('请先填写笔记内容。'); return; }
  if (text.length > NOTE_MAX) { toast('笔记不能超过 ' + NOTE_MAX + ' 字。'); return; }
  const t = stamp();
  state.data.notes.push({ id: uid(), itemId: item.id, text, createdAt: t, updatedAt: t });
  if (!save()) { state.data.notes.pop(); return; }
  box.value = '';
  show();
  toast('笔记已添加');
}

function updateNote(id) {
  const note = state.data.notes.find(n => n.id === id);
  const text = ($('lw-note-edit')?.value || '').trim();
  if (!note) return;
  if (!text) { toast('笔记内容不能为空。'); return; }
  if (text.length > NOTE_MAX) { toast('笔记不能超过 ' + NOTE_MAX + ' 字。'); return; }
  const prev = { text: note.text, updatedAt: note.updatedAt };
  note.text = text; note.updatedAt = stamp();
  if (!save()) { Object.assign(note, prev); return; }
  state.noteEditing = null;
  show();
  toast('笔记已更新');
}

function deleteNote(id) {
  if (!confirm('确定删除这条笔记？')) return;
  const before = state.data.notes;
  state.data.notes = state.data.notes.filter(n => n.id !== id);
  if (!save()) { state.data.notes = before; return; }
  show();
  toast('笔记已删除');
}

// ---------- 导入导出 ----------
function download(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const exportRaw = () => download(state.rawUnreadable, 'language-study-raw-' + dayKey() + '.json');

function exportBackup() {
  if (state.rawUnreadable) { exportRaw(); toast('原始数据已导出'); return; }
  download(JSON.stringify({ ...state.data, moduleType: 'language-workspace', app: 'daily-weekly-planner-language-workspace', workspaceVersion: WORKSPACE_VERSION, exportedAt: stamp() }, null, 2), 'language-study-backup-' + dayKey() + '.json');
  toast('学习数据备份已导出');
}

async function importBackup(file) {
  try {
    if (file.size > IMPORT_MAX) throw Error('文件超过 5 MB，原数据未改变。');
    let d;
    try { d = JSON.parse(await file.text()); } catch (e) { throw Error('文件不是有效的 JSON，原数据未改变。'); }
    if (d && d.moduleType && d.moduleType !== 'language-workspace') throw Error('这不是外语学习区的备份，原数据未改变。');
    const next = upgrade(d);
    if (!next) throw Error('文件格式不正确，原数据未改变。');
    const dropped = (Array.isArray(d.notes) ? d.notes.length : 0) - next.notes.length;
    const droppedText = dropped ? '文件中有 ' + dropped + ' 条笔记缺少必要信息，不会导入。\n' : '';
    if (!confirm(droppedText + '将导入 ' + next.items.length + ' 条学习内容、' + next.records.length + ' 条记录和 ' + next.notes.length + ' 条笔记，并替换当前工作区数据。继续吗？')) return;
    if (state.rawUnreadable) exportRaw(); // the import replaces the unreadable original
    const old = state.data, wasReadOnly = state.readOnly, oldRaw = state.rawUnreadable;
    state.data = next; state.readOnly = false; state.rawUnreadable = null;
    if (!save()) { state.data = old; state.readOnly = wasReadOnly; state.rawUnreadable = oldRaw; throw Error('保存失败，原数据保持不变。'); }
    state.tab = 'home'; state.detailId = null; state.quizId = null;
    Object.keys(pages).forEach(k => { pages[k] = 1; });
    show();
    toast('学习数据已导入');
  } catch (e) { toast(e.message || '导入失败'); }
}

// ---------- 事件 ----------
function setTab(next) {
  state.tab = TAB_IDS.includes(next) ? next : 'home';
  state.detailId = null; state.noteEditing = null; state.quizId = null; state.reveal = false;
  state.data.settings.activeTab = state.tab;
  if (!state.readOnly) save();
  show();
}

function openDetail(id) {
  const item = findItem(id);
  if (!item) return;
  state.detailFrom = state.tab; state.detailId = id; state.reveal = false; state.noteEditing = null;
  ensureStarted(item);
  show();
  getRoot().scrollIntoView({ block: 'start' });
}

const scrollToTop = () => getRoot().scrollIntoView({ block: 'start' });
// 整页重绘后把键盘焦点放回原来的按钮
function focusAfterShow(selector) {
  const n = getRoot().querySelector(selector);
  if (n) n.focus({ preventScroll: true });
}

function onClick(e) {
  const el = e.target.closest('[data-act]');
  if (!el || !getRoot().contains(el)) return;
  const id = el.dataset.id;
  if (syncFromStorage()) show();
  switch (el.dataset.act) {
    case 'tab': setTab(el.dataset.tab); break;
    case 'add': openEditor(); break;
    case 'edit': { const item = findItem(id); if (item) openEditor(item); break; }
    case 'delete': deleteItem(id); break;
    case 'detail': openDetail(id); break;
    case 'back': state.detailId = null; state.noteEditing = null; state.tab = state.detailFrom; show(); break;
    case 'reveal': state.reveal = !state.reveal; show(); break;
    case 'next': state.quizId = null; state.reveal = false; show(); break;
    case 'study': {
      const item = findItem(id);
      if (item && act(item, el.dataset.action)) {
        if (!state.detailId) { state.quizId = null; state.reveal = false; }
        show();
      }
      break;
    }
    case 'toeic-open': toeic.set = Number(el.dataset.set); toeic.test = Number(el.dataset.test); toeic.part = null; toeic.page = 0; show(); scrollToTop(); break;
    case 'toeic-part': toeic.part = Number(el.dataset.part); toeic.page = 0; show(); scrollToTop(); break;
    case 'toeic-nav':
      if (el.dataset.level === 'root') toeic.set = toeic.test = toeic.part = null; else toeic.part = null;
      show(); scrollToTop(); break;
    case 'toeic-page': toeic.page = Number(el.dataset.page) || 0; show(); scrollToTop(); break;
    case 'toeic-pick': if (pickOption(id, el.dataset.letter)) { show(); focusAfterShow('[data-act="toeic-pick"][data-id="' + CSS.escape(id) + '"][data-letter="' + el.dataset.letter + '"]'); } break;
    case 'toeic-script': {
      const key = el.dataset.key;
      if (openScripts.has(key)) openScripts.delete(key); else openScripts.add(key);
      show(); focusAfterShow('[data-act="toeic-script"][data-key="' + CSS.escape(key) + '"]'); break;
    }
    case 'toeic-answer': if (shownAnswers.has(id)) shownAnswers.delete(id); else shownAnswers.add(id); show(); break;
    case 'toeic-clear': {
      const list = toeicIndex().get(toeic.set)?.get(toeic.test)?.get(toeic.part);
      if (!list) break;
      const pageList = toeicPages(list, toeic.part);
      const pg = pageList[Math.min(Math.max(0, toeic.page), pageList.length - 1)];
      if (clearPicks(pg.items.map(x => x.id))) show();
      break;
    }
    case 'page': pages[el.dataset.list] = Number(el.dataset.page) || 1; if (el.dataset.list === 'content') refreshContentList(); else show(); break;
    case 'note-edit': state.noteEditing = id; show(); $('lw-note-edit')?.focus(); break;
    case 'note-cancel': state.noteEditing = null; show(); break;
    case 'note-delete': deleteNote(id); break;
    case 'export': exportBackup(); break;
    case 'import': $('lw-import-file')?.click(); break;
    case 'close-editor': $('lw-editor').close(); break;
  }
}

function onFilter(e) {
  const el = e.target.closest('[data-filter]');
  if (!el) return;
  filters[el.dataset.filter] = el.value;
  pages.content = 1;
  if (el.dataset.filter === 'q') refreshContentList();
  else if (el.dataset.filter === 'lang' || el.dataset.filter === 'type') show();
  else refreshContentList();
}

function onSubmit(e) {
  const form = e.target.closest('[data-form]');
  if (!form) return;
  e.preventDefault();
  syncFromStorage();
  if (form.dataset.form === 'item') submitItem();
  else if (form.dataset.form === 'note-add') { const item = findItem(state.detailId); if (item) addNote(item); }
  else if (form.dataset.form === 'note-edit') updateNote(form.dataset.id);
}

// ---------- 启动 ----------
function init(ctx) {
  const root = ctx.root;
  root.dataset.noTranslate = ''; // Chinese only: words being learned must not be translated by the platform
  setRoot(root);
  setReportError(ctx.reportError);
  root.innerHTML = '<div id="lw-view"></div><div class="lw-toast" id="lw-toast" role="status" aria-live="polite"></div>' + editorHtml();
  root.addEventListener('click', onClick);
  root.addEventListener('input', event => { if (event.target.dataset?.filter === 'q') onFilter(event); });
  root.addEventListener('change', event => {
    if (event.target.id === 'lw-import-file') {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (file) importBackup(file);
      return;
    }
    if (event.target.dataset?.filter && event.target.dataset.filter !== 'q') onFilter(event);
  });
  root.addEventListener('submit', onSubmit);
  load();
  state.tab = TAB_IDS.includes(state.data.settings.activeTab) ? state.data.settings.activeTab : 'home';
  if (ctx.workspace?.current?.() === 'language') show();
}

// Read-only helper for the existing migration tests.
window.LanguageWorkspace = Object.freeze({
  version: WORKSPACE_VERSION, schemaVersion: SCHEMA, upgrade: data => upgrade(JSON.parse(JSON.stringify(data)))
});

window.PlannerModules.register({
  id: 'language-learning', name: '外语学习区', owner: '项目所有者',
  mount: '#language-workspace-root', workspace: 'language', init, activate: () => show()
});
