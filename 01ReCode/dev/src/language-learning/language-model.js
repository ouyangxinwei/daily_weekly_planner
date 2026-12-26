// Data model: constants, normalisation and V1 -> V2 upgrade. No DOM and no storage.

export const SCHEMA = 2;
export const WORKSPACE_VERSION = '2.1.0';
export const NOTE_MAX = 3000;

export const LANGUAGES = ['英语', '日语', '德语', '俄语', '其他'];
export const TYPES = [['vocabulary', '词汇'], ['grammar', '语法'], ['reading', '阅读'], ['listening', '听力'], ['question', '练习题'], ['other', '其他']];
export const STATUS = { not_started: '未学习', learning: '学习中', completed: '已完成', review: '需要复习', mastered: '已掌握' };
export const STATUS_ORDER = ['not_started', 'learning', 'completed', 'review', 'mastered'];
export const ACTIONS = {
  start: ['开始学习', 'learning'],
  complete: ['完成本次学习', 'completed'],
  review: ['标记为需要复习', 'review'],
  master: ['标记为已掌握', 'mastered'],
  relearn: ['重新学习', 'learning']
};
const V1_STATUS = { new: 'not_started', mistake: 'review', mastered: 'mastered' };
const V1_RESULT_ACTION = { mastered: 'master', mistake: 'review' };
export const TABS = [['home', '学习首页', '⌂'], ['content', '学习内容', '▤'], ['toeic', '托业题库', '♪'], ['practice', '练习中心', '✎'], ['mistakes', '错题管理', '↻'], ['records', '学习记录', '◷'], ['settings', '数据管理', '⚙']];
export const TAB_IDS = TABS.map(t => t[0]);
// 按内容类型决定详情页的区块标题
export const TYPE_LABELS = {
  vocabulary: ['单词 / 词组', '释义'],
  grammar: ['知识点', '说明'],
  reading: ['原文', '翻译 / 答案'],
  listening: ['听力原文', '翻译 / 答案'],
  question: ['题干', '答案'],
  other: ['内容', '答案 / 释义']
};
// 托业题库：题目条目带有 exam 字段（套 / T / Part / 题号 / 题组），在「托业题库」页按层级浏览。
// 正确答案写在条目的 answer 里，以 A–D 开头即可判对错，例如 "C" 或 "C) xxx"。
export const TOEIC_PARTS = { 1: '照片题', 2: '应答题', 3: '对话', 4: '独白' };
const TOEIC_GROUP_BASE = { 3: 32, 4: 71 };  // 题组起始题号，只用于没有 exam 字段的旧数据
export const LETTERS = ['A', 'B', 'C', 'D'];

export const uid = () => crypto.randomUUID ? crypto.randomUUID() : 'ls-' + Date.now() + '-' + Math.random().toString(16).slice(2);
export const stamp = () => new Date().toISOString();
const str = (v, max) => String(v ?? '').slice(0, max);
// Calendar day of the user, for file names. toISOString() would give the day in London.
export const dayKey = (date = new Date()) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-');
// Times are ISO texts. Files made by other programs may use numbers, which the lists cannot sort.
const isoTime = v => {
  if (typeof v === 'string') return v;
  return typeof v === 'number' && !Number.isNaN(new Date(v).getTime()) ? new Date(v).toISOString() : '';
};
export const labelType = t => (TYPES.find(x => x[0] === t) || TYPES[TYPES.length - 1])[1];
export const fresh = () => ({ schemaVersion: SCHEMA, items: [], records: [], notes: [], settings: { activeTab: 'home' } });

// 托业题的定位信息。旧版导入数据没有 exam 字段时，按 id（toeic-s06-t1-pt3-q044）推算；无法识别时返回 null，按普通内容处理
function normalizeExam(x) {
  const int = v => (Number.isInteger(v) && v > 0 ? v : 0);
  const e = x.exam && typeof x.exam === 'object' ? x.exam : null;
  let set, test, part, number, start = 0, end = 0;
  if (e) {
    set = int(e.set); test = int(e.test); part = int(e.part); number = int(e.number);
    start = int(e.groupStart); end = int(e.groupEnd);
  } else {
    const m = /^toeic-s(\d+)-t(\d+)-pt(\d)-q(\d+)$/.exec(String(x.id));
    if (!m) return null;
    [set, test, part, number] = m.slice(1).map(Number);
  }
  if (!set || !test || !TOEIC_PARTS[part] || !number) return null;
  const out = { set, test, part, number };
  if (part >= 3) {
    if (!start) { const base = TOEIC_GROUP_BASE[part]; start = base + Math.floor((number - base) / 3) * 3; }
    if (!end) end = start + 2;
    if (number < start || number > end) return null;
    out.groupStart = start; out.groupEnd = end;
  }
  return out;
}

function normalizeItem(x) {
  if (!x || typeof x !== 'object' || !x.id) return null;
  const type = TYPES.some(t => t[0] === x.type) ? x.type : 'other';
  const status = STATUS[x.status] ? x.status : (V1_STATUS[x.status] || 'not_started');
  const item = {
    ...x,
    id: String(x.id),
    title: str(x.title, 160) || '未命名内容',
    language: str(x.language, 30) || '其他',
    type,
    category: str(x.category, 60) || '未分类',
    unit: str(x.unit, 60).trim(),
    level: str(x.level, 30).trim(),
    prompt: String(x.prompt ?? ''),
    answer: String(x.answer ?? ''),
    options: Array.isArray(x.options) ? x.options.map(o => String(o)) : [],
    notes: String(x.notes ?? ''),
    status,
    lastStudiedAt: isoTime(x.lastStudiedAt) || null,
    createdAt: isoTime(x.createdAt) || stamp(),
    updatedAt: isoTime(x.updatedAt) || isoTime(x.createdAt) || stamp()
  };
  const exam = normalizeExam(x);
  if (exam) item.exam = exam; else delete item.exam;
  return item;
}

function normalizeRecord(r) {
  if (!r || typeof r !== 'object') return null;
  const action = ACTIONS[r.action] ? r.action : (V1_RESULT_ACTION[r.result] || 'review');
  const record = { ...r, id: r.id || uid(), action, status: STATUS[r.status] ? r.status : ACTIONS[action][1], at: isoTime(r.at) || stamp() };
  if (r.itemId) record.itemId = String(r.itemId);
  return record;
}

function normalizeNote(n) {
  if (!n || typeof n !== 'object' || !n.itemId) return null;
  const createdAt = isoTime(n.createdAt) || stamp();
  return { id: String(n.id || uid()), itemId: String(n.itemId), text: str(n.text, NOTE_MAX), createdAt, updatedAt: isoTime(n.updatedAt) || createdAt };
}

// Imported files may use an id twice. The later entry gets a new one ("a" -> "a-2"); otherwise
// deleting one of them would delete both.
function separateIds(list) {
  const taken = new Set(list.map(x => x.id)), seen = new Set();
  for (const x of list) {
    if (seen.has(x.id)) {
      let number = 2;
      while (taken.has(x.id + '-' + number)) number++;
      x.id += '-' + number;
      taken.add(x.id);
    }
    seen.add(x.id);
  }
}

// 把 V1 或 V2 对象转换为合法的 V2 对象；无法识别时返回 null
export function upgrade(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.items) || !Array.isArray(d.records)) return null;
  if (d.schemaVersion !== 1 && d.schemaVersion !== SCHEMA) return null;
  const items = d.items.map(normalizeItem);
  const records = d.records.map(normalizeRecord);
  if (items.some(x => !x) || records.some(x => !x)) return null;
  separateIds(items);
  const typeOf = new Map(items.map(x => [x.id, x.type]));
  records.forEach(r => { if (!r.type && typeOf.has(r.itemId)) r.type = typeOf.get(r.itemId); });
  if (d.schemaVersion === 1) {
    // V1 没有最近学习时间：从最后一条学习记录推算
    const last = new Map();
    records.forEach(r => { if (!last.has(r.itemId) || r.at > last.get(r.itemId)) last.set(r.itemId, r.at); });
    items.forEach(x => { x.lastStudiedAt = last.get(x.id) || null; });
  }
  const notes = Array.isArray(d.notes) ? d.notes.map(normalizeNote).filter(Boolean) : [];
  separateIds(notes);
  const activeTab = TAB_IDS.includes(d.settings?.activeTab) ? d.settings.activeTab : 'home';
  return { schemaVersion: SCHEMA, items, records, notes, settings: { ...(d.settings || {}), activeTab } };
}
