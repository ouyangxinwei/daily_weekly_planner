// Markup only: page shell, dialog and entry templates. No data is kept here.
// The module translates its own texts, so that nothing the user typed is translated:
// data-t, data-t-placeholder and data-t-label name the Chinese text to show.
import { escapeHtml as esc } from '../platform/shared/html.js';
import { CATEGORIES } from './diary-rules.js';

const options = Object.entries(CATEGORIES).map(([value, name]) => `<option value="${value}" data-t="${name}"></option>`).join('');
const button = (attributes, text, style = 'secondary') => `<button class="${style}" type="button" ${attributes} data-t="${text}"></button>`;
const label = (text, control, wide = '') => `<label class="${wide}"><span data-t="${text}"></span>${control}</label>`;

const SHELL = `
<div class="diary-head"><div><h2 data-t="开发日记"></h2><p data-t="记录已经发生的事情，按天记录、按周回顾。"></p></div></div>
<div class="diary-toolbar">
  ${button('data-prev', '‹ 上一周')}<strong class="diary-week" data-week></strong>${button('data-next', '下一周 ›')}${button('data-today', '回到本周')}
  <div class="diary-modes">${button('data-mode-day', '日视图')}${button('data-mode-week', '周视图')}</div>
</div>
<form class="diary-search" data-search>
  <input type="search" data-keyword data-t-placeholder="搜索历史日记标题、详情或标签">
  <button class="secondary" data-t="搜索"></button>${button('data-clear', '清除')}
  <select data-category><option value="all" data-t="全部分类"></option>${options}</select>
</form>
<p class="diary-label" data-label></p><p class="diary-status" data-status role="status" aria-live="polite"></p>
${button('data-retry hidden', '重试')}<div data-days></div>`;

const DIALOG = `
<form class="diary-form" id="diary-form">
  <div class="diary-head"><h2 id="diary-dialog-title" data-dialog-title data-t="记一笔"></h2><button type="button" class="close-btn" data-close-diary data-t-label="关闭">×</button></div>
  <div class="diary-form-grid">
    ${label('日期', '<input name="date" type="date" required>')}
    ${label('分类', `<select name="category">${options}</select>`)}
    ${label('标题', '<input name="title" maxlength="200" required>', 'wide')}
    ${label('标签（最多 5 个）', '<input name="tags" data-t-placeholder="逗号或空格分隔">', 'wide')}
    ${label('时长（分钟，可选）', '<input name="duration_min" type="number" min="0" max="1440">')}
    ${label('详情（可选）', '<textarea name="content" maxlength="10000"></textarea>', 'wide')}
  </div>
  <div class="diary-form-actions">${button('data-close-diary', '取消')}<button type="submit" class="primary" data-t="保存日记"></button></div>
</form>`;

export function translate(root, t) {
  root.querySelectorAll('[data-t]').forEach(element => { element.textContent = t(element.dataset.t); });
  root.querySelectorAll('[data-t-placeholder]').forEach(element => { element.placeholder = t(element.dataset.tPlaceholder); });
  root.querySelectorAll('[data-t-label]').forEach(element => { element.setAttribute('aria-label', t(element.dataset.tLabel)); });
}

// index.html only needs the empty mount section.
export function mountShell(host) {
  host.dataset.noTranslate = '';
  host.innerHTML = SHELL;
}

// The dialog lives on body because the diary section is hidden outside diary mode.
export function mountDialog() {
  const dialog = document.createElement('dialog');
  dialog.id = 'diary-dialog';
  dialog.className = 'diary-dialog';
  dialog.dataset.noTranslate = '';
  dialog.setAttribute('aria-labelledby', 'diary-dialog-title');
  dialog.innerHTML = DIALOG;
  document.body.append(dialog);
  return dialog;
}

function entryHtml(entry, { t, expanded }) {
  const id = esc(entry.id);
  const open = expanded.has(entry.id);
  const content = entry.content
    ? '<p>' + esc(entry.content).replace(/\n/g, '<br>') + '</p>'
    : '<p class="diary-muted">' + t('没有补充详情。') + '</p>';
  const tags = (entry.tags || []).map(tag => '<span>' + esc(tag) + '</span>').join('')
    + (entry.duration_min != null ? '<span>' + esc(entry.duration_min) + ' ' + t('分钟') + '</span>' : '');
  return `<article class="diary-entry"><button class="diary-entry-toggle" data-toggle="${id}" aria-expanded="${open}"><i></i><b>${esc(entry.title)}</b><span class="diary-category">${t(CATEGORIES[entry.category] || '其他')}</span></button><div class="diary-detail" data-detail="${id}"${open ? '' : ' hidden'}>${content}<div class="diary-tags">${tags}</div><div class="diary-actions"><button class="secondary" data-edit="${id}">${t('编辑')}</button><button class="clear-btn" data-delete="${id}">${t('删除')}</button></div></div></article>`;
}

export function dayHtml(date, rows, tools) {
  const { t, formatDate } = tools;
  const heading = esc(formatDate(date, { weekday: 'short' })) + ' ' + esc(formatDate(date, { month: '2-digit', day: '2-digit' }));
  const count = rows.length ? rows.length + ' ' + t('条记录') : t('空白日');
  const body = rows.length ? rows.map(row => entryHtml(row, tools)).join('') : emptyHtml(t('这一天还没有记录。'));
  return `<section class="diary-day"><button class="diary-day-head" data-day="${esc(date)}"><b>${heading}</b><span>${count}</span></button>${body}</section>`;
}

export function emptyHtml(text) {
  return '<p class="diary-empty">' + text + '</p>';
}
