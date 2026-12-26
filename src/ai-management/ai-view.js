// HTML templates only. Every function returns a string; stored values are escaped here.
import { escapeHtml as esc } from '../platform/shared/html.js';
import { allCategories, DEFAULT_CATEGORY, safeUrl, visibleTools } from './ai-data.js';
import { categoryName, labelled, localTime, tr } from './ai-text.js';

const STARS = [1, 2, 3, 4, 5];
const VOICE_SUPPORT = { pending: '待确认', yes: '是', no: '否' };
const SORTS = { name: '按名称排序', rating: '按评分排序', clicks: '按点击次数排序', recent: '按最近点击排序' };

const t = (text, vars) => esc(tr(text, vars));
const option = (value, label, chosen) => `<option value="${esc(value)}"${value === chosen ? ' selected' : ''}>${esc(label)}</option>`;
const IMPORT_FIELD = '<input id="aiwm-import-file" type="file" accept=".json,application/json" hidden>';
const TOAST = '<div class="aiwm-toast" role="status" aria-live="polite" hidden></div>';

export function unreadableHtml() {
  return `<div class="aiwm-error" role="alert">
    ${t('本地数据读取失败，为避免覆盖，已进入只读状态。请先检查浏览器存储数据。')}
    <p>${t('可选择 JSON 备份文件恢复数据。')}</p>
    <button type="button" data-ai="import-json">${t('从 JSON 导入')}</button>${IMPORT_FIELD}${TOAST}
  </div>`;
}

// ---------- page ----------
export function pageHtml(data, filter) {
  return `<div class="aiwm-shell">
    ${headerHtml()}
    ${statisticsHtml(data.tools)}
    ${toolbarHtml(data, filter)}
    <div class="aiwm-table-wrap"><table class="aiwm-table">
      ${tableHeadHtml(filter)}
      <tbody id="aiwm-rows">${rowsHtml(data, filter)}</tbody>
    </table></div>
    ${footerHtml(data)}
    ${TOAST}
  </div>
  <dialog id="aiwm-dialog" class="aiwm-dialog"></dialog>`;
}

function headerHtml() {
  return `<header class="aiwm-header">
    <div><h2>${t('AI 工作管理')}</h2><p>${t('AI 工具资料库')}</p></div>
    <div class="aiwm-header-actions">
      <span class="aiwm-build-status">${t('本地数据')}</span>
      <button type="button" data-ai="export-json">${t('导出 JSON')}</button>
      <button type="button" data-ai="import-json">${t('导入 JSON')}</button>
      <button class="primary" type="button" data-ai="add-tool">＋ ${t('新增 AI 工具')}</button>
    </div>
  </header>
  ${IMPORT_FIELD}
  <div class="aiwm-notice">
    <strong>${t('数据管理')}</strong><span>${t('AI 工具资料保存在当前设备，可通过 JSON 文件备份和恢复；暂不提供云端同步。')}</span>
  </div>`;
}

function statisticsHtml(tools) {
  const ratings = tools.map(tool => tool.rating).filter(Boolean);
  const average = ratings.length ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1) : '—';
  const entry = (label, value) => `<div><small>${t(label)}</small><strong>${value}</strong></div>`;
  return `<section class="aiwm-stats">
    ${entry('AI 工具', tools.length)}${entry('已评价', ratings.length)}${entry('平均评分', average)}${entry('未评价', tools.length - ratings.length)}
  </section>`;
}

function toolbarHtml(data, filter) {
  const categories = allCategories(data).map(category => option(category, categoryName(category), filter.category));
  const ratings = [5, 4, 3, 2, 1].map(stars => option(String(stars), stars + ' ★', filter.rating));
  const sorts = Object.entries(SORTS).map(([value, label]) => option(value, tr(label), filter.sort));
  return `<div class="aiwm-toolbar">
    <input id="aiwm-search" type="search" value="${esc(filter.q)}" placeholder="${t('搜索工具名称、功能或备注')}">
    <select id="aiwm-category">${option('', tr('全部分类'), filter.category)}${categories.join('')}</select>
    <select id="aiwm-rating" aria-label="${t('评分筛选')}">
      ${option('', tr('全部评分'), filter.rating)}${option('unrated', tr('未评价'), filter.rating)}${ratings.join('')}
    </select>
    <select id="aiwm-sort">${sorts.join('')}</select>
    <button type="button" data-ai="toggle-hidden">${t(filter.hidden ? '隐藏已隐藏工具' : '显示隐藏工具')}</button>
  </div>`;
}

function tableHeadHtml(filter) {
  const heading = text => `<th>${t(text)}</th>`;
  const order = filter.sort !== 'rating' ? { aria: 'none', label: '点击排序', arrow: '↕' }
    : filter.ratingDirection === -1 ? { aria: 'descending', label: '降序', arrow: '▼' }
      : { aria: 'ascending', label: '升序', arrow: '▲' };
  return `<thead><tr>
    ${['AI 名称缩写', '主要功能', '语音支持'].map(heading).join('')}
    <th aria-sort="${order.aria}">
      <button type="button" class="aiwm-rating-sort" data-ai="sort-rating" aria-label="${esc(labelled('综合评分', tr(order.label)))}">
        ${t('综合评分')} <span aria-hidden="true">${order.arrow}</span>
      </button>
    </th>
    ${['备注', '点击次数', '操作'].map(heading).join('')}
  </tr></thead>`;
}

export function rowsHtml(data, filter) {
  const rows = visibleTools(data, filter).map(rowHtml).join('');
  return rows || `<tr><td colspan="7" class="aiwm-empty">${t('暂无可显示的工具。')}</td></tr>`;
}

function rowHtml(tool) {
  const action = (name, label) => `<button type="button" data-ai="${name}" data-id="${esc(tool.id)}">${t(label)}</button>`;
  return `<tr>
    <td>${linkHtml(tool)}<small>${esc(tool.fullName)}</small></td>
    <td>${esc(tool.primaryFunction || tr('待填写'))}<small>${esc(categoryName(tool.category))}</small></td>
    <td>${t(VOICE_SUPPORT[tool.voiceSupport] || VOICE_SUPPORT.pending)}</td>
    <td>${ratingHtml(tool)}</td>
    <td class="aiwm-note-cell">${esc(tool.note || '—')}</td>
    <td class="aiwm-number">${Number(tool.clickCount || 0)}</td>
    <td><div class="aiwm-row-actions">
      ${action('edit-tool', '编辑')}${action('visibility', tool.visible === false ? '显示' : '隐藏')}${action('delete-tool', '删除')}
    </div></td>
  </tr>`;
}

function linkHtml({ id, shortName, url }) {
  const address = safeUrl(url);
  if (!address) return `<span>${esc(shortName)}</span>`;
  return `<a class="aiwm-tool-link" href="${esc(address)}" target="_blank" rel="noopener noreferrer" data-ai-tool-link="${esc(id)}">${esc(shortName)}</a>`;
}

function ratingHtml({ id, rating }) {
  const label = rating ? rating + ' / 5' : tr('未评价');
  const stars = STARS.map(n => `<button type="button" data-ai="set-rating" data-id="${esc(id)}" data-rating="${n}"
    aria-label="${t('{n} 星', { n })}" aria-pressed="${rating === n}" class="${n <= rating ? 'is-filled' : ''}">★</button>`);
  return `<div class="aiwm-rating" aria-label="${esc(label)}">${stars.join('')}</div><small>${esc(label)}</small>`;
}

function footerHtml(data) {
  const lastClick = data.tools.map(tool => tool.lastClickedAt).filter(Boolean).sort().at(-1);
  return `<div class="aiwm-footer">
    <span>${t('本地保存（当前设备）')} · ${esc(labelled('数据最后修改', localTime(data.updatedAt)))}</span>
    <span>${esc(labelled('最后点击', localTime(lastClick)))}</span>
  </div>
  <p class="aiwm-muted aiwm-data-note">${t('数据独立保存在当前浏览器，不进入计划 JSON 备份或其他模块同步；请勿在备注中填写密码、Token 或 API Key。')}</p>`;
}

// ---------- edit window ----------
const NEW_TOOL = { id: '', shortName: '', fullName: '', url: '', primaryFunction: '', category: DEFAULT_CATEGORY, voiceSupport: 'pending', note: '', rating: null };

// tool: the tool to edit, or nothing for a new one.
export function toolFormHtml(data, tool) {
  const values = tool || NEW_TOOL;
  const field = (label, control) => `<label>${t(label)}${control}</label>`;
  const input = (name, value, attributes = '') => `<input name="${name}" value="${esc(value)}" ${attributes}>`;
  const categories = allCategories(data).map(category => `<option value="${esc(categoryName(category))}">`);
  const voices = Object.entries(VOICE_SUPPORT).map(([value, label]) => option(value, tr(label), values.voiceSupport));
  const ratings = STARS.map(stars => option(stars, stars + ' ★', values.rating));
  return `<div class="aiwm-dialog-inner">
    <header class="aiwm-dialog-head">
      <div><h3>${t(tool ? '编辑工具' : '新增工具')}</h3><p>${t('工具资料')}</p></div>
      <button type="button" data-ai="close" class="aiwm-close" aria-label="${t('关闭')}">×</button>
    </header>
    <form id="aiwm-tool-form" data-id="${esc(values.id)}">
      ${field('AI 名称缩写', input('shortName', values.shortName, 'required maxlength="80"'))}
      ${field('完整名称（选填）', input('fullName', values.fullName))}
      ${field('官网网址', input('url', values.url, 'type="url" required'))}
      ${field('主要功能（例如：日文修改、代码开发）', input('primaryFunction', values.primaryFunction))}
      ${field('分类', input('category', categoryName(values.category), 'list="aiwm-cats"') + `<datalist id="aiwm-cats">${categories.join('')}</datalist>`)}
      ${field('语音支持', `<select name="voiceSupport">${voices.join('')}</select>`)}
      ${field('综合评分', `<select name="rating">${option('', tr('未评价'))}${ratings.join('')}</select>`)}
      ${field('工具备注', `<textarea name="note" rows="4">\n${esc(values.note)}</textarea>`)}
      ${TOAST}
      <div class="aiwm-dialog-actions">
        <button type="button" data-ai="close">${t('取消')}</button><button class="primary">${t('保存')}</button>
      </div>
    </form>
  </div>`;
}
