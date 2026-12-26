// TOEIC question bank: browsing by set / test / part, picks and scoring.
import { LETTERS, TOEIC_PARTS } from './language-model.js';
import { openScripts, shownAnswers, state, toeic } from './language-state.js';
import { esc, statusBadge } from './language-dom.js';
import { ensureStarted, findItem, save } from './language-store.js';

const TOEIC_PAGE = { 1: 6, 2: 5 };          // Pt1、Pt2 每页题数；Pt3、Pt4 以 3 题一组为一页
const SCRIPT_MARK = '【原文】';
const QUESTION_MARK = '【题目】';

// 条目的 prompt 对 Pt3、Pt4 是「【原文】…【题目】…」，这里拆开显示，prompt 仍是唯一的数据来源
function splitPrompt(prompt) {
  const text = String(prompt ?? '');
  const i = text.indexOf(QUESTION_MARK);
  if (text.startsWith(SCRIPT_MARK) && i > 0) return { script: text.slice(SCRIPT_MARK.length, i).trim(), question: text.slice(i + QUESTION_MARK.length).trim() };
  return { script: '', question: text };
}

export const cardPreview = x => (x.exam ? splitPrompt(x.prompt).question : '') || x.prompt || x.answer || '';

function parseOptions(item) {
  return item.options.map((o, i) => {
    const m = /^([A-D])\)\s*([\s\S]*)$/.exec(o);
    const text = m ? m[2] : o;
    return { letter: m ? m[1] : (LETTERS[i] || ''), text, missing: text.startsWith('[待补充') };
  });
}

// 正确答案：answer 以 A–D 开头（后面是结尾或标点）才算，避免把 "A man is…" 当成选项 A
function correctLetter(item) {
  const m = /^\s*([A-D])\s*(?:$|[).．。:：、,，])/.exec(item.answer || '');
  return m ? m[1] : '';
}

// 点选记录保存在 settings.toeic.picks（题目 id → 选项字母），随备份一起导出、导入
function pickOf(id) {
  const picks = state.data.settings.toeic && state.data.settings.toeic.picks;
  const v = picks && typeof picks === 'object' ? picks[id] : '';
  return LETTERS.includes(v) ? v : '';
}

export function pickOption(id, letter) {
  const item = findItem(id);
  if (!item || !item.exam || !LETTERS.includes(letter)) return false;
  const prev = state.data.settings.toeic;
  const base = prev && prev.picks && typeof prev.picks === 'object' ? prev.picks : {};
  state.data.settings.toeic = { ...(prev || {}), picks: { ...base, [id]: letter } };
  if (!save()) { if (prev) state.data.settings.toeic = prev; else delete state.data.settings.toeic; return false; }
  ensureStarted(item);
  return true;
}

export function clearPicks(ids) {
  const prev = state.data.settings.toeic;
  if (!prev || !prev.picks || typeof prev.picks !== 'object') return false;
  const picks = { ...prev.picks };
  ids.forEach(id => { delete picks[id]; });
  state.data.settings.toeic = { ...prev, picks };
  if (!save()) { state.data.settings.toeic = prev; return false; }
  ids.forEach(id => shownAnswers.delete(id));
  return true;
}

// 套 → T → Part → 题目（按题号排序）
export function toeicIndex() {
  const idx = new Map();
  for (const x of state.data.items) {
    const e = x.exam;
    if (!e) continue;
    if (!idx.has(e.set)) idx.set(e.set, new Map());
    const tests = idx.get(e.set);
    if (!tests.has(e.test)) tests.set(e.test, new Map());
    const parts = tests.get(e.test);
    if (!parts.has(e.part)) parts.set(e.part, []);
    parts.get(e.part).push(x);
  }
  idx.forEach(tests => tests.forEach(parts => parts.forEach(list => list.sort((a, b) => a.exam.number - b.exam.number))));
  return idx;
}
const sortedKeys = m => [...m.keys()].sort((a, b) => a - b);

// Pt3、Pt4 每个题组一页；Pt1、Pt2 按固定题数分页
export function toeicPages(list, part) {
  const out = [];
  if (part >= 3) {
    const groups = new Map();
    list.forEach(x => { const k = x.exam.groupStart; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); });
    sortedKeys(groups).forEach(k => out.push({ items: groups.get(k) }));
  } else {
    const size = TOEIC_PAGE[part] || 5;
    for (let i = 0; i < list.length; i += size) out.push({ items: list.slice(i, i + size) });
  }
  out.forEach(p => {
    const a = p.items[0].exam.number, b = p.items[p.items.length - 1].exam.number;
    p.label = a === b ? String(a) : a + '–' + b;
  });
  return out;
}

function progress(list) {
  let done = 0, judged = 0, right = 0;
  for (const x of list) {
    const p = pickOf(x.id);
    if (!p) continue;
    done++;
    const c = correctLetter(x);
    if (c) { judged++; if (c === p) right++; }
  }
  return { done, total: list.length, judged, right };
}

function progressText(list) {
  const p = progress(list);
  return '已答 ' + p.done + '/' + p.total + (p.judged ? ' · 答对 ' + p.right + '/' + p.judged : '');
}

const scriptKey = x => [x.exam.set, x.exam.test, x.exam.part, x.exam.groupStart].join('-');

// 题组原文：默认折叠，先做题再看原文
export function toeicScript(item) {
  if (!item.exam || item.exam.part < 3) return '';
  const { script } = splitPrompt(item.prompt);
  if (!script) return '';
  const key = scriptKey(item), open = openScripts.has(key);
  const lines = script.split(/\r?\n/).filter(l => l.trim());
  return '<div class="lw-script' + (open ? ' open' : '') + '"><button type="button" class="lw-script-btn" data-act="toeic-script" data-key="' + esc(key) + '" aria-expanded="' + open + '">' +
    (open ? '▾ 收起原文' : '▸ 显示原文（先做题，再看原文）') + '</button>' +
    (open ? '<div class="lw-script-body">' + lines.map((l, i) => '<p' + (i === 0 ? ' class="lw-script-intro"' : '') + '>' + esc(l) + '</p>').join('') + '</div>' : '') + '</div>';
}

// 一道题：题干 + 可点选的选项 + 对错反馈
export function toeicQuestion(item) {
  const e = item.exam;
  const question = splitPrompt(item.prompt).question.replace(/^Number\s+\d+\.\s*/i, '');
  const pick = pickOf(item.id), right = correctLetter(item), hasAnswer = Boolean((item.answer || '').trim());
  const showAnswer = hasAnswer && (Boolean(pick) || shownAnswers.has(item.id));
  const id = esc(item.id);
  const options = parseOptions(item).map(o => {
    if (!o.letter) return '<div class="lw-opt lw-opt-static"><span class="lw-opt-text">' + esc(o.text) + '</span></div>';
    let cls = '', mark = '', note = '';
    if (pick && right) {
      if (o.letter === right) { cls = ' is-correct'; mark = '✓'; note = pick === right ? '你的选择，回答正确' : '正确答案'; }
      else if (o.letter === pick) { cls = ' is-wrong'; mark = '✗'; note = '你的选择，回答错误'; }
    } else if (pick === o.letter) { cls = ' is-picked'; mark = '●'; note = '你的选择'; }
    if (o.missing) cls += ' is-missing';
    return '<button type="button" class="lw-opt' + cls + '" data-act="toeic-pick" data-id="' + id + '" data-letter="' + o.letter + '" aria-pressed="' + (pick === o.letter) + '"><b>' + o.letter + '</b><span class="lw-opt-text">' + esc(o.text) + '</span>' +
      (mark ? '<i aria-hidden="true">' + mark + '</i><span class="sr-only">' + note + '</span>' : '') + '</button>';
  }).join('');
  let feedback = '';
  if (pick && right) feedback = pick === right ? '<span class="lw-fb ok">✓ 回答正确</span>' : '<span class="lw-fb bad">✗ 回答错误，正确答案是 ' + right + '</span>';
  else if (pick) feedback = '<span class="lw-fb">已记录你的选择 ' + pick + (hasAnswer ? '' : '（尚未填写正确答案）') + '</span>';
  const answerBtn = hasAnswer && !pick ? '<button type="button" class="lw-link" data-act="toeic-answer" data-id="' + id + '">' + (shownAnswers.has(item.id) ? '隐藏答案' : '查看答案') + '</button>' : '';
  const detailBtn = state.detailId !== item.id ? '<button type="button" class="lw-link" data-act="detail" data-id="' + id + '">详情与笔记</button>' : '';
  return '<section class="lw-exq" data-qid="' + id + '"><div class="lw-exq-head"><span class="lw-exq-no">Q' + e.number + '</span>' +
    (/look at the graphic/i.test(question) ? '<span class="lw-exq-tag">需看图表（题库未含图片）</span>' : '') +
    '<span class="lw-exq-state">' + statusBadge(item.status) + '</span></div>' +
    (question ? '<p class="lw-exq-text">' + esc(question) + '</p>' : '') +
    (options ? '<div class="lw-opts" role="group" aria-label="第 ' + e.number + ' 题选项">' + options + '</div>' : '') +
    '<div class="lw-exq-foot">' + feedback + answerBtn + detailBtn + '</div>' +
    (showAnswer ? '<div class="lw-answer visible"><strong>答案</strong><p>' + esc(item.answer) + '</p>' + (item.notes ? '<strong>解析</strong><p>' + esc(item.notes) + '</p>' : '') + '</div>' : '') + '</section>';
}

function crumbsHtml(trail) {
  return '<nav class="lw-crumbs" aria-label="题库位置">' + trail.map((t, i) => i === trail.length - 1
    ? '<span aria-current="page">' + esc(t.label) + '</span>'
    : '<button type="button" class="lw-link" data-act="toeic-nav" data-level="' + t.level + '">' + esc(t.label) + '</button><i aria-hidden="true">›</i>').join('') + '</nav>';
}

function toeicSetsHtml(idx) {
  const sets = sortedKeys(idx);
  return '<div class="lw-panel"><div class="lw-panel-head"><div><h3>托业题库</h3><p>按「套 → T → Part」浏览。Pt3、Pt4 的同一题组放在一页，原文可折叠，选项可直接点选。</p></div><span class="lw-count">' + sets.length + ' 套</span></div>' +
    '<div class="lw-sets">' + sets.map(s => {
      const tests = idx.get(s);
      return '<article class="lw-set"><h4>第 ' + s + ' 套</h4><div class="lw-set-tests">' + sortedKeys(tests).map(t =>
        '<button type="button" class="lw-set-test" data-act="toeic-open" data-set="' + s + '" data-test="' + t + '"><strong>T' + t + '</strong><small>' + esc(progressText([...tests.get(t).values()].flat())) + '</small></button>'
      ).join('') + '</div></article>';
    }).join('') + '</div></div>';
}

function toeicPartsHtml(parts, trail) {
  return '<div class="lw-panel">' + crumbsHtml(trail) +
    '<div class="lw-panel-head"><div><h3>第 ' + toeic.set + ' 套 T' + toeic.test + '</h3><p>选择要练习的 Part。</p></div><span class="lw-count">' + esc(progressText([...parts.values()].flat())) + '</span></div>' +
    '<div class="lw-parts">' + [1, 2, 3, 4].map(p => {
      const list = parts.get(p) || [];
      const name = 'Pt' + p + ' ' + TOEIC_PARTS[p];
      if (!list.length) return '<div class="lw-part is-empty"><strong>' + name + '</strong><small>暂无题目</small></div>';
      const pr = progress(list);
      return '<button type="button" class="lw-part" data-act="toeic-part" data-part="' + p + '"><strong>' + name + '</strong><small>' + list.length + ' 题 · ' + toeicPages(list, p).length + (p >= 3 ? ' 组' : ' 页') + '</small>' +
        '<span class="lw-bar"><i style="width:' + Math.round(pr.done / list.length * 100) + '%"></i></span><small>' + esc(progressText(list)) + '</small></button>';
    }).join('') + '</div></div>';
}

function toeicPageHtml(list, trail) {
  const part = toeic.part, word = part >= 3 ? '组' : '页';
  const pageList = toeicPages(list, part);
  toeic.page = Math.min(Math.max(0, toeic.page), pageList.length - 1);
  const pg = pageList[toeic.page], last = toeic.page === pageList.length - 1;
  const chips = pageList.length > 1 ? '<div class="lw-chips" role="group" aria-label="切换' + word + '">' + pageList.map((p, i) =>
    '<button type="button" class="lw-chip' + (i === toeic.page ? ' current' : '') + (p.items.every(x => pickOf(x.id)) ? ' done' : '') + '" data-act="toeic-page" data-page="' + i + '"' + (i === toeic.page ? ' aria-current="true"' : '') + '>' + p.label + '</button>').join('') + '</div>' : '';
  return '<div class="lw-panel lw-exam">' + crumbsHtml([...trail, { label: 'Pt' + part + ' ' + TOEIC_PARTS[part] }]) +
    '<div class="lw-panel-head"><div><h3>第 ' + toeic.set + ' 套 T' + toeic.test + ' · Pt' + part + ' ' + TOEIC_PARTS[part] + '</h3><p>第 ' + (toeic.page + 1) + ' / ' + pageList.length + ' ' + word + ' · Q' + pg.label + '</p></div><span class="lw-count">' + esc(progressText(list)) + '</span></div>' +
    chips + toeicScript(pg.items[0]) + pg.items.map(toeicQuestion).join('') +
    '<div class="lw-exam-foot"><button type="button" class="lw-secondary" data-act="toeic-page" data-page="' + (toeic.page - 1) + '"' + (toeic.page === 0 ? ' disabled' : '') + '>← 上一' + word + '</button>' +
    (pg.items.some(x => pickOf(x.id)) ? '<button type="button" class="lw-link" data-act="toeic-clear">清除本' + (part >= 3 ? '组' : '页') + '选择</button>' : '') +
    (last ? '<button type="button" class="lw-primary" data-act="toeic-nav" data-level="test">完成，返回 Part 列表</button>' : '<button type="button" class="lw-primary" data-act="toeic-page" data-page="' + (toeic.page + 1) + '">下一' + word + ' →</button>') + '</div></div>';
}

export function toeicTabHtml() {
  const idx = toeicIndex();
  if (!idx.size) return '<div class="lw-panel"><div class="lw-panel-head"><div><h3>托业题库</h3><p>按「套 → T → Part」浏览，Pt3、Pt4 同一题组放在一页。</p></div></div><div class="lw-empty">还没有托业题。<br>请先在「数据管理」导入托业题库的 JSON 文件。<br><button type="button" class="lw-primary" data-act="tab" data-tab="settings">前往数据管理</button></div></div>';
  // 当前位置失效（数据被删除或替换）时退回上一层
  const parts = idx.get(toeic.set)?.get(toeic.test);
  if (!parts) { toeic.set = toeic.test = toeic.part = null; return toeicSetsHtml(idx); }
  if (toeic.part && !parts.has(toeic.part)) toeic.part = null;
  const trail = [{ label: '托业题库', level: 'root' }, { label: '第 ' + toeic.set + ' 套 T' + toeic.test, level: 'test' }];
  // Part 列表页里「第 N 套 T」是当前位置，不再做成链接
  return toeic.part ? toeicPageHtml(parts.get(toeic.part), trail) : toeicPartsHtml(parts, [trail[0], { label: trail[1].label }]);
}
