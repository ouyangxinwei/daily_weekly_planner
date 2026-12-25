// Page rendering: tabs, lists, details, practice and the editor form.
import { ACTIONS, labelType, LANGUAGES, NOTE_MAX, SCHEMA, STATUS, STATUS_ORDER, TABS, TYPE_LABELS, TYPES, WORKSPACE_VERSION } from './language-model.js';
import { filters, pages, state } from './language-state.js';
import { $, esc, fmtDate, fmtTime, statusBadge } from './language-dom.js';
import { BACKUP_KEY, ensureStarted, findItem, hasMigrationBackup, items, KEY, syncFromStorage } from './language-store.js';
import { cardPreview, toeicQuestion, toeicScript, toeicTabHtml } from './language-toeic.js';

const PAGE_SIZE = 10;
const SORTS = [['studied', '最近学习'], ['updated', '最近更新'], ['created', '创建时间'], ['title', '名称']];
const NO_UNIT = '__none__';

// ---------- 列表、筛选、分页 ----------
function sortList(list) {
  const by = filters.sort;
  return list.slice().sort((a, b) => {
    if (by === 'title') return a.title.localeCompare(b.title);
    if (by === 'created') return (b.createdAt || '').localeCompare(a.createdAt || '');
    if (by === 'updated') return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    if (!a.lastStudiedAt !== !b.lastStudiedAt) return a.lastStudiedAt ? -1 : 1;
    return (b.lastStudiedAt || b.updatedAt || '').localeCompare(a.lastStudiedAt || a.updatedAt || '');
  });
}

function baseFiltered() {
  return items().filter(x => (!filters.lang || x.language === filters.lang) && (!filters.type || x.type === filters.type));
}

function filteredContent() {
  const q = filters.q.trim().toLocaleLowerCase();
  return sortList(baseFiltered().filter(x =>
    (!filters.status || x.status === filters.status) &&
    (!filters.unit || (filters.unit === NO_UNIT ? !x.unit : x.unit === filters.unit)) &&
    (!q || [x.title, x.prompt, x.answer, x.notes, x.category, x.unit, x.level].join(' ').toLocaleLowerCase().includes(q))
  ));
}

function unitOptions() {
  const list = baseFiltered();
  const units = [...new Set(list.map(x => x.unit).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const opts = units.map(u => [u, u]);
  if (list.some(x => !x.unit)) opts.push([NO_UNIT, '未分单元']);
  if (filters.unit && !opts.some(o => o[0] === filters.unit)) filters.unit = '';
  return opts;
}

function paginate(list, key) {
  const total = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  if (pages[key] > total) pages[key] = total;
  if (pages[key] < 1) pages[key] = 1;
  const page = pages[key];
  const slice = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  if (total <= 1) return { slice, html: '' };
  let from = 1, to = total;
  if (total > 5) { from = Math.max(1, Math.min(page - 2, total - 4)); to = from + 4; }
  const btn = (p, label, disabled, current) => '<button type="button" class="lw-page' + (current ? ' active' : '') + '" data-act="page" data-list="' + key + '" data-page="' + p + '"' + (disabled ? ' disabled' : '') + (current ? ' aria-current="page"' : '') + '>' + label + '</button>';
  let html = '<nav class="lw-pagination" aria-label="分页">' + btn(page - 1, '上一页', page === 1);
  for (let p = from; p <= to; p++) html += btn(p, String(p), false, p === page);
  html += btn(page + 1, '下一页', page === total) + '<span class="lw-page-info">' + page + ' / ' + total + '</span></nav>';
  return { slice, html };
}

// ---------- 渲染 ----------
function cards(list, emptyText) {
  if (!list.length) return '<div class="lw-empty">' + (emptyText || '这里还没有内容。点击「新增学习内容」开始建立自己的学习资料。') + '</div>';
  return '<div class="lw-cards">' + list.map(x =>
    '<article class="lw-item" data-item="' + esc(x.id) + '">' +
      '<div class="lw-item-top"><span class="lw-pill">' + esc(x.language) + ' · ' + labelType(x.type) + '</span>' + statusBadge(x.status) + '</div>' +
      '<h4>' + esc(x.title) + '</h4>' +
      ((x.unit || x.level) ? '<div class="lw-tags">' + (x.unit ? '<span>单元：' + esc(x.unit) + '</span>' : '') + (x.level ? '<span>难度：' + esc(x.level) + '</span>' : '') + '</div>' : '') +
      '<p>' + esc(cardPreview(x).slice(0, 160)) + '</p>' +
      '<div class="lw-item-foot"><small>' + esc(x.category || '未分类') + ' · ' + (x.lastStudiedAt ? '最近学习 ' + fmtDate(x.lastStudiedAt) : '尚未学习') + '</small>' +
      '<div><button type="button" class="lw-link" data-act="detail" data-id="' + esc(x.id) + '">学习</button><button type="button" class="lw-link" data-act="edit" data-id="' + esc(x.id) + '">编辑</button><button type="button" class="lw-link" data-act="delete" data-id="' + esc(x.id) + '">删除</button></div></div>' +
    '</article>').join('') + '</div>';
}

function statusActions(item) {
  if (item.status === 'mastered') return '<button type="button" class="lw-secondary" data-act="study" data-action="relearn" data-id="' + esc(item.id) + '">重新学习</button>';
  return '<button type="button" class="lw-secondary" data-act="study" data-action="complete" data-id="' + esc(item.id) + '">完成本次学习</button>' +
    '<button type="button" class="lw-secondary" data-act="study" data-action="review" data-id="' + esc(item.id) + '">需要复习</button>' +
    '<button type="button" class="lw-primary" data-act="study" data-action="master" data-id="' + esc(item.id) + '">我已掌握</button>';
}

function studyBody(item) {
  // 托业题：原文折叠、选项可点选，与「托业题库」页一致
  if (item.exam) return toeicScript(item) + toeicQuestion(item) + '<div class="lw-quiz-actions">' + statusActions(item) + '</div>';
  const [promptLabel, answerLabel] = TYPE_LABELS[item.type] || TYPE_LABELS.other;
  return '<div class="lw-section-label">' + promptLabel + '</div>' +
    '<div class="lw-question">' + esc(item.prompt || '（尚未填写学习内容）') + '</div>' +
    (item.options.length ? '<div class="lw-options">' + item.options.map(o => '<div>' + esc(o) + '</div>').join('') + '</div>' : '') +
    '<div class="lw-answer ' + (state.reveal ? 'visible' : '') + '"><strong>' + answerLabel + '</strong><p>' + esc(item.answer || '尚未填写') + '</p>' +
    (item.notes ? '<strong>解析</strong><p>' + esc(item.notes) + '</p>' : '') + '</div>' +
    '<div class="lw-quiz-actions"><button type="button" class="lw-secondary" data-act="reveal">' + (state.reveal ? '隐藏' + answerLabel : '显示' + answerLabel) + '</button>' + statusActions(item) + '</div>';
}

function notesHtml(item) {
  const list = state.data.notes.filter(n => n.itemId === item.id).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return '<div class="lw-panel lw-notes"><div class="lw-panel-head"><div><h3>个人笔记</h3><p>记录自己的理解、例句和易错点。</p></div><span class="lw-count">' + list.length + ' 条</span></div>' +
    '<form class="lw-note-form" data-form="note-add"><textarea id="lw-note-new" rows="3" maxlength="' + NOTE_MAX + '" placeholder="写下新的笔记"></textarea><button class="lw-primary" type="submit">添加笔记</button></form>' +
    (list.length ? '<div class="lw-note-list">' + list.map(n => state.noteEditing === n.id
      ? '<form class="lw-note" data-form="note-edit" data-id="' + esc(n.id) + '"><textarea id="lw-note-edit" rows="3" maxlength="' + NOTE_MAX + '">' + esc(n.text) + '</textarea><div class="lw-note-actions"><button type="button" class="lw-link" data-act="note-cancel">取消</button><button class="lw-primary" type="submit">保存</button></div></form>'
      : '<article class="lw-note"><p>' + esc(n.text) + '</p><div class="lw-note-actions"><small>' + fmtTime(n.updatedAt) + '</small><span><button type="button" class="lw-link" data-act="note-edit" data-id="' + esc(n.id) + '">编辑</button><button type="button" class="lw-link" data-act="note-delete" data-id="' + esc(n.id) + '">删除</button></span></div></article>'
    ).join('') + '</div>' : '<div class="lw-empty">还没有笔记。</div>') + '</div>';
}

function detailHtml(item) {
  return '<div class="lw-panel lw-detail"><div class="lw-panel-head"><button type="button" class="lw-link" data-act="back">← 返回</button><div class="lw-detail-tools"><button type="button" class="lw-link" data-act="edit" data-id="' + esc(item.id) + '">编辑</button><button type="button" class="lw-link" data-act="delete" data-id="' + esc(item.id) + '">删除</button></div></div>' +
    '<div class="lw-quiz-meta"><span>' + esc(item.language) + ' · ' + labelType(item.type) + (item.unit ? ' · ' + esc(item.unit) : '') + (item.level ? ' · ' + esc(item.level) : '') + '</span>' + statusBadge(item.status) + '</div>' +
    '<h4 class="lw-detail-title">' + esc(item.title) + '</h4>' +
    '<p class="lw-detail-sub">分类：' + esc(item.category) + ' · ' + (item.lastStudiedAt ? '最近学习 ' + fmtTime(item.lastStudiedAt) : '尚未学习') + '</p>' +
    studyBody(item) + '</div>' + notesHtml(item);
}

function practiceHtml() {
  const pool = items().filter(x => x.status !== 'mastered');
  if (!pool.length) return '<div class="lw-empty">' + (items().length ? '所有内容都已标记掌握。' : '请先新增学习内容，再开始练习。') + '<br><button type="button" class="lw-primary" data-act="add">新增内容</button></div>';
  let item = state.quizId && pool.find(x => x.id === state.quizId);
  if (!item) {
    const review = pool.filter(x => x.status === 'review');
    const from = review.length ? review : pool;
    item = from[Math.floor(Math.random() * from.length)];
    state.quizId = item.id;
    state.reveal = false;
    ensureStarted(item);
  }
  return '<div class="lw-quiz"><div class="lw-quiz-meta"><span>' + esc(item.language) + ' · ' + labelType(item.type) + (item.unit ? ' · ' + esc(item.unit) : '') + '</span>' + statusBadge(item.status) + '</div>' +
    '<h4>' + esc(item.title) + '</h4>' + studyBody(item) +
    '<div class="lw-quiz-actions"><button type="button" class="lw-link" data-act="next">下一题 →</button></div></div>';
}

function contentListHtml() {
  const { slice, html } = paginate(filteredContent(), 'content');
  return cards(slice, items().length ? '没有符合条件的内容。' : null) + html;
}

function recordsHtml() {
  const list = state.data.records.slice().sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  if (!list.length) return '<div class="lw-empty">还没有学习记录。</div>';
  const { slice, html } = paginate(list, 'records');
  return '<div class="lw-records">' + slice.map(r =>
    '<div><span class="lw-record-dot ' + esc(r.status) + '"></span><div><strong>' + esc(r.title) + '</strong><small>' + esc(r.language) + (r.type ? ' · ' + labelType(r.type) : '') + ' · ' + esc((ACTIONS[r.action] || [r.result || ''])[0]) + ' → ' + esc(STATUS[r.status] || '') + ' · ' + fmtTime(r.at) + '</small></div></div>'
  ).join('') + '</div>' + html;
}

function renderTab() {
  const list = items();
  const count = s => list.filter(x => x.status === s).length;
  if (state.detailId) {
    const item = findItem(state.detailId);
    if (item) return detailHtml(item);
    state.detailId = null;
  }
  if (state.tab === 'home') {
    const recent = list.slice().sort((a, b) => (b.lastStudiedAt || b.updatedAt || '').localeCompare(a.lastStudiedAt || a.updatedAt || '')).slice(0, 4);
    return '<div class="lw-stats">' +
      '<article><span>学习内容</span><strong>' + list.length + '</strong><small>已建立的学习资料</small></article>' +
      STATUS_ORDER.map(s => '<article class="lw-stat-' + s + '"><span>' + STATUS[s] + '</span><strong>' + count(s) + '</strong><small>' + ({ not_started: '尚未开始', learning: '正在学习', completed: '已学完一遍', review: '等待复习', mastered: '确认掌握' }[s]) + '</small></article>').join('') +
      '</div><div class="lw-panel"><div class="lw-panel-head"><div><h3>最近学习内容</h3><p>从这里继续上次的学习</p></div><button type="button" class="lw-link" data-act="tab" data-tab="content">查看全部 →</button></div>' + cards(recent) + '</div>' +
      '<div class="lw-panel lw-quick"><h3>快速开始</h3><p>新增词汇、语法、阅读、听力或练习题，在详情页或练习中心记录学习结果。学习记录累计 ' + state.data.records.length + ' 条。</p><button type="button" class="lw-primary" data-act="add">新增学习内容</button></div>';
  }
  if (state.tab === 'content') {
    const opt = (v, l, sel) => '<option value="' + esc(v) + '"' + (sel === v ? ' selected' : '') + '>' + esc(l) + '</option>';
    return '<div class="lw-panel"><div class="lw-panel-head"><div><h3>学习内容</h3><p>按语言、类型和学习单元组织资料，支持搜索、状态筛选和排序。</p></div><span class="lw-count">' + list.length + ' 条</span></div>' +
      '<div class="lw-filters">' +
        '<input id="lw-search" data-filter="q" type="search" placeholder="搜索名称、内容、释义、单元" value="' + esc(filters.q) + '">' +
        '<select data-filter="lang" aria-label="语言筛选">' + opt('', '全部语言', filters.lang) + LANGUAGES.map(l => opt(l, l, filters.lang)).join('') + '</select>' +
        '<select data-filter="type" aria-label="类型筛选">' + opt('', '全部类型', filters.type) + TYPES.map(t => opt(t[0], t[1], filters.type)).join('') + '</select>' +
        '<select data-filter="unit" aria-label="学习单元筛选">' + opt('', '全部单元', filters.unit) + unitOptions().map(u => opt(u[0], u[1], filters.unit)).join('') + '</select>' +
        '<select data-filter="status" aria-label="状态筛选">' + opt('', '全部状态', filters.status) + STATUS_ORDER.map(s => opt(s, STATUS[s], filters.status)).join('') + '</select>' +
        '<select data-filter="sort" aria-label="排序">' + SORTS.map(s => opt(s[0], '排序：' + s[1], filters.sort)).join('') + '</select>' +
      '</div><div id="lw-card-list">' + contentListHtml() + '</div></div>';
  }
  if (state.tab === 'toeic') return toeicTabHtml();
  if (state.tab === 'practice') return '<div class="lw-panel"><div class="lw-panel-head"><div><h3>练习中心</h3><p>从未掌握的内容中抽取，需要复习的内容优先。</p></div></div>' + practiceHtml() + '</div>';
  if (state.tab === 'mistakes') {
    const review = sortList(list.filter(x => x.status === 'review'));
    const { slice, html } = paginate(review, 'mistakes');
    return '<div class="lw-panel"><div class="lw-panel-head"><div><h3>错题管理</h3><p>集中复习标记为需要复习的内容。</p></div><span class="lw-count">' + review.length + ' 条</span></div>' + cards(slice, '没有需要复习的内容。') + html + '</div>';
  }
  if (state.tab === 'records') return '<div class="lw-panel"><div class="lw-panel-head"><div><h3>学习记录</h3><p>每次学习操作及操作后的状态。</p></div><span class="lw-count">' + state.data.records.length + ' 条</span></div>' + recordsHtml() + '</div>';
  return '<div class="lw-panel"><div class="lw-panel-head"><div><h3>数据管理</h3><p>独立保存在当前浏览器，不影响计划工作区的任何模块，也不参与云同步。</p></div></div>' +
    '<div class="lw-setting-row"><div><strong>' + (state.rawUnreadable ? '导出原始数据' : '导出学习数据') + '</strong><p>' + (state.rawUnreadable ? '下载当前浏览器中无法识别的原始数据，便于排查与恢复。' : '下载全部学习内容、状态、记录和笔记的 JSON 备份。') + '</p></div><button type="button" class="lw-secondary" data-act="export">导出 JSON</button></div>' +
    '<div class="lw-setting-row"><div><strong>导入学习数据</strong><p>支持 V1 与 V2 备份；校验后确认导入，替换当前工作区数据。</p></div><button type="button" class="lw-secondary" data-act="import">选择文件</button><input hidden id="lw-import-file" type="file" accept="application/json,.json"></div>' +
    '<div class="lw-setting-row"><div><strong>数据存储</strong><p>' + KEY + '</p></div><span class="lw-pill">本地独立存储</span></div>' +
    '<div class="lw-setting-row"><div><strong>升级前备份</strong><p>' + BACKUP_KEY + '</p></div><span class="lw-pill">' + (hasMigrationBackup() ? '已保存 V1 原始数据' : '无') + '</span></div>' +
    '<div class="lw-setting-row"><div><strong>版本</strong><p>外语学习区 V' + WORKSPACE_VERSION + ' · 数据结构 schemaVersion ' + SCHEMA + '</p></div><span class="lw-pill">V2</span></div></div>';
}

export function render() {
  syncFromStorage();
  const view = $('lw-view');
  if (!view) return;
  const nav = TABS.map(t => '<button type="button" data-act="tab" data-tab="' + t[0] + '" class="' + (state.tab === t[0] && !state.detailId ? 'active' : '') + '"' + (state.tab === t[0] && !state.detailId ? ' aria-current="page"' : '') + '><span>' + t[2] + '</span>' + t[1] + '</button>').join('');
  view.innerHTML = '<div class="lw-heading"><div><div class="lw-eyebrow">LANGUAGE LEARNING WORKSPACE</div><h2>外语学习</h2><p>把语言知识、练习和复习记录放在一个独立空间。</p></div><button type="button" class="lw-primary" data-act="add">＋ 新增学习内容</button></div>' +
    (state.readOnly ? '<div class="lw-alert" role="alert">学习数据无法识别或无法写入，已按只读方式打开，原数据未修改。请在「数据管理」导出数据后再处理。</div>' : '') +
    '<nav class="lw-nav" aria-label="外语学习导航">' + nav + '</nav><div class="lw-body">' + renderTab() + '</div>';
}

export function refreshContentList() {
  const box = $('lw-card-list');
  if (box) box.innerHTML = contentListHtml();
}

export function editorHtml() {
  return '<dialog class="lw-dialog" id="lw-editor"><form id="lw-form" class="lw-editor" data-form="item"><div class="lw-dialog-head"><div><div class="lw-eyebrow">CONTENT EDITOR</div><h3 id="lw-editor-title">新增学习内容</h3></div><button type="button" class="lw-icon" data-act="close-editor" aria-label="关闭">×</button></div>' +
    '<label>内容名称<input id="lw-title" maxlength="160" required placeholder="例如：常见商务英语表达"></label>' +
    '<div class="lw-two"><label>学习语言<select id="lw-lang">' + LANGUAGES.map(l => '<option>' + l + '</option>').join('') + '</select></label><label>内容类型<select id="lw-type">' + TYPES.map(t => '<option value="' + t[0] + '">' + t[1] + '</option>').join('') + '</select></label></div>' +
    '<div class="lw-two"><label>学习单元<input id="lw-unit" maxlength="60" placeholder="例如：N1 词汇第 3 课"></label><label>难度 / 等级<input id="lw-level" maxlength="30" placeholder="例如：N1、B1、TOEIC 800"></label></div>' +
    '<label>分类<input id="lw-category" maxlength="60" placeholder="例如：商务英语"></label>' +
    '<label>学习内容 / 题干<textarea id="lw-prompt" rows="4" maxlength="5000"></textarea></label>' +
    '<label>答案 / 释义<textarea id="lw-answer" rows="3" maxlength="3000"></textarea></label>' +
    '<label>选项（每行一项，可选）<textarea id="lw-options" rows="3" maxlength="2000"></textarea></label>' +
    '<label>解析<textarea id="lw-notes" rows="3" maxlength="3000"></textarea></label>' +
    '<div class="lw-dialog-actions"><button type="button" class="lw-secondary" data-act="close-editor">取消</button><button class="lw-primary" type="submit">保存内容</button></div></form></dialog>';
}
