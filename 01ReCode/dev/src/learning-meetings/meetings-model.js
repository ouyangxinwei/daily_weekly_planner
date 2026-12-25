// Meeting records: normalisation, import parsing and the AI prompt. No DOM and no storage.
import { T } from './meetings-text.js';

export const REGIONS = ['tokyo', 'yokohama', 'online', 'other'];
export const FORMATS = ['offline', 'live', 'recorded', 'hybrid'];

const nowIso = () => new Date().toISOString();
const uid = () => 'lm-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export function todayJst() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}
function normTime(v) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(v || '').trim());
  if (!m) return '';
  const hh = Number(m[1]), mm = Number(m[2]);
  if (hh > 23 || mm > 59) return '';
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}
function normDate(v) {
  const m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(String(v || '').trim());
  if (!m) return '';
  const s = m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
  const d = new Date(s + 'T00:00:00Z');
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? '' : s;
}
const REGION_ALIASES = { '线下-东京': 'tokyo', '东京': 'tokyo', '東京': 'tokyo', '线下-横滨': 'yokohama', '横滨': 'yokohama', '横浜': 'yokohama', '线上': 'online', 'オンライン': 'online' };
const FORMAT_ALIASES = { '线下': 'offline', '線下': 'offline', '会場': 'offline', '线上直播': 'live', '直播': 'live', 'ライブ配信': 'live', '录播': 'recorded', '録画': 'recorded', '混合': 'hybrid', 'ハイブリッド': 'hybrid' };

// Normalize one record (from the form, the cloud, or AI JSON in snake_case or camelCase).
export const FEE_TYPES = ['unknown', 'free', 'paid'];
function feeFromCost(cost) {
  const c = String(cost || '');
  if (/無料|免费|免費|free|無償|(^|[^\d,])0\s*円/i.test(c)) return 'free';
  if (/有料|円|¥|￥|yen|元|\$|\d/i.test(c)) return 'paid';
  return 'unknown';
}
export function normalize(input, existing) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const pick = (...keys) => { for (const k of keys) if (input[k] !== undefined && input[k] !== null) return input[k]; return ''; };
  const title = String(pick('title', 'name', 'summary')).trim().slice(0, 300);
  const startDate = normDate(pick('startDate', 'start_date', 'date'));
  if (!title || !startDate) return null;
  const startTime = normTime(pick('startTime', 'start_time'));
  let endDate = normDate(pick('endDate', 'end_date'));
  if (endDate && endDate < startDate) endDate = '';
  if (endDate === startDate) endDate = '';
  const endTime = startTime ? normTime(pick('endTime', 'end_time')) : '';
  const regionRaw = String(pick('region', 'category')).trim();
  const formatRaw = String(pick('format', 'format_type')).trim();
  const region = REGIONS.includes(regionRaw.toLowerCase()) ? regionRaw.toLowerCase() : (REGION_ALIASES[regionRaw] || 'other');
  const format = FORMATS.includes(formatRaw.toLowerCase()) ? formatRaw.toLowerCase() : (FORMAT_ALIASES[formatRaw] || (region === 'online' ? 'live' : 'offline'));
  let url = String(pick('url')).trim().slice(0, 2000);
  try { if (url && !/^https?:$/.test(new URL(url).protocol)) url = ''; } catch (e) { url = ''; }
  const reminderRaw = Number(pick('reminderMinutes', 'reminder_minutes'));
  const reminderMinutes = Number.isInteger(reminderRaw) && reminderRaw >= 0 && reminderRaw <= 10080 ? reminderRaw : 15;
  const cost = String(pick('cost')).trim().slice(0, 200);
  const feeRaw = String(pick('feeType', 'fee_type')).trim().toLowerCase();
  const feeType = feeRaw === 'free' || feeRaw === 'paid' ? feeRaw : feeFromCost(cost);
  const stamp = nowIso();
  return {
    id: existing ? existing.id : (typeof input.id === 'string' && input.id.startsWith('lm-') ? input.id : uid()),
    title, startDate, startTime, endDate, endTime,
    location: String(pick('location')).trim().slice(0, 500),
    cost, feeType,
    description: String(pick('description')).trim().slice(0, 5000),
    url, region, format, reminderMinutes,
    createdAt: existing ? existing.createdAt : (typeof input.createdAt === 'string' && !Number.isNaN(Date.parse(input.createdAt)) ? input.createdAt : stamp),
    updatedAt: typeof input.updatedAt === 'string' && !existing && !Number.isNaN(Date.parse(input.updatedAt)) ? input.updatedAt : stamp
  };
}
export const sortKey = m => m.startDate + 'T' + (m.startTime || '00:00');
export const isPast = m => (m.endDate || m.startDate) < todayJst();

export function monthRange(month) {
  if (!/^\d{4}-\d{2}$/.test(month || '')) return null;
  const [y, mo] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return { year: y, month: mo, start: month + '-01', end: month + '-' + String(last).padStart(2, '0') };
}
export function aiPrompt(month, source) {
  const r = monthRange(month) || monthRange(todayJst().slice(0, 7));
  return [
    '你是活动信息整理助手。请从我提供的文字（网页、邮件、活动列表等）中提取学习会议、讲座、研讨会和展会，只输出一个 JSON 数组，不要输出任何解释或 Markdown 代码块标记。',
    '只提取在 ' + r.year + ' 年 ' + r.month + ' 月（' + r.start + ' ～ ' + r.end + '）期间举行的活动；跨月的多日活动只要有日期落在该月也要输出。',
    '每个元素包含以下字段：',
    '- title：活动名称（必填）',
    '- start_date：开始日期 YYYY-MM-DD（必填；只写了月日时，年份按 ' + r.year + ' 年）',
    '- start_time：开始时间 HH:MM（24 小时制，日本时间）；全天活动或不确定时写 null',
    '- end_date：结束日期 YYYY-MM-DD；当天结束或不确定写 null',
    '- end_time：结束时间 HH:MM；不确定写 null',
    '- location：会场名称和地址（线上活动写平台名或 "オンライン"）；不确定写 ""',
    '- cost：费用金额（如 "無料"、"1,000円"）；不确定写 ""',
    '- fee_type：只能是 "free"（无料）、"paid"（有料）、"unknown"（未注明）之一',
    '- description：一两句话的内容简介',
    '- url：活动网址；没有写 ""',
    '- region：只能是 "tokyo"、"yokohama"、"online"、"other" 之一（按会场地址判断）',
    '- format：只能是 "offline"（线下）、"live"（线上直播）、"recorded"（录播/随时观看）、"hybrid"（线上线下同时）之一',
    '所有时间按日本时间（Asia/Tokyo）。',
    '',
    '以下是要整理的活动信息：',
    '"""',
    String(source || '').trim() || '（在这里粘贴活动信息）',
    '"""'
  ].join('\n');
}
// Every meeting needs its own id: editing and deleting work by id. A taken id is replaced.
export function withUniqueId(meeting, ids) {
  if (ids.has(meeting.id)) meeting.id = uid();
  ids.add(meeting.id);
  return meeting;
}
// meetings: current records, used to skip duplicates.
// month: 'YYYY-MM' to keep only events overlapping that month, or null for no month filter.
export function parseImport(text, month, meetings) {
  const cleaned = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  let data;
  try { data = JSON.parse(cleaned); } catch (e) { throw new Error(T('errJson', { m: e.message }) + T('jsonHint')); }
  if (!Array.isArray(data)) throw new Error(T('errArray'));
  const range = month ? monthRange(month) : null;
  const existing = new Set(meetings.map(m => m.title + '|' + m.startDate));
  const ids = new Set(meetings.map(m => m.id));
  const ok = []; let skip = 0; let outside = 0;
  for (const raw of data) {
    const m = normalize(raw);
    if (!m) throw new TypeError('导入数据第 ' + (ok.length + skip + outside + 1) + ' 条记录格式无效；为避免静默丢失，未生成导入预览。');
    if (range && (m.startDate > range.end || (m.endDate || m.startDate) < range.start)) { outside++; continue; }
    const key = m.title + '|' + m.startDate;
    if (existing.has(key)) { skip++; continue; }
    existing.add(key); ok.push(withUniqueId(m, ids));
  }
  return { ok, skip, outside, month: range ? month : null };
}
