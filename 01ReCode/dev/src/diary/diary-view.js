// Markup only: page shell, dialog and entry templates.
const CATEGORIES = { tech: '技术', invest: '投资', language: '语言', life: '生活', other: '其他' };

const SHELL = `
      <div class="diary-head"><div><h2>开发日记</h2><p>记录已经发生的事情，按天记录、按周回顾。</p></div></div>
      <div class="diary-toolbar"><button class="secondary" type="button" data-prev>‹ 上一周</button><strong class="diary-week" data-week></strong><button class="secondary" type="button" data-next>下一周 ›</button><button class="secondary" type="button" data-today>回到本周</button><div class="diary-modes"><button class="secondary" type="button" data-mode-day aria-pressed="false">日视图</button><button class="secondary" type="button" data-mode-week aria-pressed="true">周视图</button></div></div>
      <form class="diary-search" data-search><input type="search" data-keyword placeholder="搜索历史日记标题、详情或标签"><button class="secondary">搜索</button><button type="button" class="secondary" data-clear>清除</button><select data-category><option value="all">全部分类</option><option value="tech">技术</option><option value="invest">投资</option><option value="language">语言</option><option value="life">生活</option><option value="other">其他</option></select></form>
      <p class="diary-label" data-label>本周记录</p><p class="diary-status" data-status role="status" aria-live="polite"></p><button class="secondary" type="button" data-retry hidden>重试</button><div data-days></div>
    
`;

const DIALOG = `
<form class="diary-form" id="diary-form"><div class="diary-head"><h2 id="diary-dialog-title" data-dialog-title>记一笔</h2><button type="button" class="close-btn" data-close-diary aria-label="关闭">×</button></div><div class="diary-form-grid"><label>日期<input name="date" type="date" required></label><label>分类<select name="category"><option value="tech">技术</option><option value="invest">投资</option><option value="language">语言</option><option value="life">生活</option><option value="other">其他</option></select></label><label class="wide">标题<input name="title" maxlength="200" required></label><label class="wide">标签（最多 5 个）<input name="tags" placeholder="逗号或空格分隔"></label><label>时长（分钟，可选）<input name="duration_min" type="number" min="0" max="1440"></label><label class="wide">详情（可选）<textarea name="content" maxlength="10000"></textarea></label></div><div class="diary-form-actions"><button type="button" class="secondary" data-close-diary>取消</button><button type="submit" class="primary">保存日记</button></div></form>
`;

// index.html only needs the empty mount section; markup that already exists is reused.
export function mountShell(host) {
  if (!host.querySelector('[data-days]')) host.innerHTML = SHELL;
}

// The dialog lives on body because the diary section is hidden outside diary mode.
export function mountDialog() {
  const existing = document.getElementById('diary-dialog');
  if (existing) return existing;
  const dialog = document.createElement('dialog');
  dialog.id = 'diary-dialog';
  dialog.className = 'diary-dialog';
  dialog.setAttribute('aria-labelledby', 'diary-dialog-title');
  dialog.innerHTML = DIALOG;
  document.body.append(dialog);
  return dialog;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function entryHtml(entry, t) {
  const id = esc(entry.id);
  const content = entry.content
    ? '<p>' + esc(entry.content).replace(/\n/g, '<br>') + '</p>'
    : '<p class="diary-muted">' + t('没有补充详情。') + '</p>';
  const tags = (entry.tags || []).map(tag => '<span>' + esc(tag) + '</span>').join('')
    + (entry.duration_min != null ? '<span>' + esc(entry.duration_min) + ' ' + t('分钟') + '</span>' : '');
  return `<article class="diary-entry"><button class="diary-entry-toggle" data-toggle="${id}" aria-expanded="false"><i></i><b>${esc(entry.title)}</b><span class="diary-category">${t(CATEGORIES[entry.category] || '其他')}</span></button><div class="diary-detail" data-detail="${id}" hidden>${content}<div class="diary-tags">${tags}</div><div class="diary-actions"><button class="secondary" data-edit="${id}">${t('编辑')}</button><button class="clear-btn" data-delete="${id}">${t('删除')}</button></div></div></article>`;
}

export function dayHtml(date, rows, { t, formatDate }) {
  const heading = esc(formatDate(date, { weekday: 'short' })) + ' ' + esc(formatDate(date, { month: '2-digit', day: '2-digit' }));
  const count = rows.length ? rows.length + ' ' + t('条记录') : t('空白日');
  const body = rows.length ? rows.map(row => entryHtml(row, t)).join('') : emptyHtml(t('这一天还没有记录。'));
  return `<section class="diary-day"><button class="diary-day-head" data-day="${esc(date)}"><b>${heading}</b><span>${count}</span></button>${body}</section>`;
}

export function emptyHtml(text) {
  return '<p class="diary-empty">' + text + '</p>';
}
