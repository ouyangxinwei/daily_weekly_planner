// Meeting records: normalisation, import parsing and the AI prompt. No DOM and no storage.
import { textError } from './meetings-text.js';

export const REGIONS = ['tokyo', 'yokohama', 'online', 'other'];
export const FORMATS = ['offline', 'live', 'recorded', 'hybrid'];

const nowIso = () => new Date().toISOString();
const uid = () => 'lm-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export function todayJst() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}
// Full-width digits and signs become the usual ones: AI answers and web pages often contain them.
const plain = value => String(value ?? '').normalize('NFKC').trim();

// '9:00', '14:00:00', '2:30 PM', '14時30分', '午後2時' -> 'HH:MM'; '' when it is no time of the day.
function normTime(value) {
  const m = /^(上午|午前|下午|午後)?\s*(\d{1,2})(?::(\d{2})|\s*[時时点]\s*(半|\d{1,2}(?=\s*分))?|(?=\s*[ap]m))(?::\d{2})?\s*([ap]m)?/i.exec(plain(value));
  if (!m) return '';
  const [, before, hourText, minutes, minutesInWords, after] = m;
  let hour = Number(hourText);
  const minute = minutesInWords === '半' ? 30 : Number(minutes || minutesInWords || 0);
  const half = /下午|午後|pm/i.test(before || after) ? 'pm' : (before || after ? 'am' : '');
  if (half === 'pm' && hour < 12) hour += 12;
  if (half === 'am' && hour === 12) hour = 0;
  if (hour > 23 || minute > 59) return '';
  return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
}
// '2026-12-01', '2026/12/1', '2026年12月1日' -> 'YYYY-MM-DD'; '' when there is no such day.
function normDate(value) {
  const m = /^(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/.exec(plain(value));
  if (!m) return '';
  const s = m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
  const d = new Date(s + 'T00:00:00Z');
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? '' : s;
}
// ISO time from a text or a number of milliseconds, or `fallback`.
function normStamp(value, fallback) {
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) return value;
  const date = new Date(typeof value === 'number' ? value : NaN);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}
// Only web addresses are kept. 'example.com/x' gets the missing https://.
export function normUrl(value) {
  const text = String(value ?? '').trim().slice(0, 2000);
  const url = /^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(text) ? 'https://' + text : text;
  try { return /^https?:$/.test(new URL(url).protocol) ? url : ''; } catch (e) { return ''; }
}
export const isReminder = minutes => Number.isInteger(minutes) && minutes >= 0 && minutes <= 10080;

// Other names of a region or format, in lower case. They include the names that the page shows.
const REGION_NAMES = new Map(Object.entries({
  '线下-东京': 'tokyo', '东京': 'tokyo', '东京都': 'tokyo', '東京': 'tokyo', '東京都': 'tokyo',
  '线下-横滨': 'yokohama', '横滨': 'yokohama', '横滨市': 'yokohama', '横浜': 'yokohama', '横浜市': 'yokohama',
  '线上': 'online', '線上': 'online', 'オンライン': 'online'
}));
const FORMAT_NAMES = new Map(Object.entries({
  '线下': 'offline', '線下': 'offline', '会場': 'offline', 'オフライン': 'offline', 'in person': 'offline',
  '线上直播': 'live', '直播': 'live', 'ライブ配信': 'live', 'live online': 'live',
  '录播': 'recorded', '録画': 'recorded', '録画配信': 'recorded',
  '混合': 'hybrid', '线上线下': 'hybrid', 'ハイブリッド': 'hybrid'
}));
function named(value, known, names) {
  const name = String(value).trim().toLowerCase();
  return known.includes(name) ? name : names.get(name);
}

export const FEE_TYPES = ['unknown', 'free', 'paid'];
// Reads the fee from a text such as '無料', '1,000円' or '¥0'.
function feeFrom(value) {
  const text = plain(value);
  if (/無料|无料|免费|免費|free|無償|(^|[^\d,.])0\s*(円|元|yen|$)/i.test(text)) return 'free';
  if (/有料|付费|付費|paid|円|¥|yen|元|\$|\d/i.test(text)) return 'paid';
  return 'unknown';
}

// Normalize one record: from the form, from storage or from an imported file, in snake_case or camelCase.
// Returns null when the title or the start date is missing.
export function normalize(input, existing) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  // The first of these fields that has a value.
  const pick = (...keys) => keys.map(key => input[key]).find(value => value !== undefined && value !== null && value !== '') ?? '';
  const text = (limit, ...keys) => String(pick(...keys)).trim().slice(0, limit);
  const title = text(300, 'title', 'name', 'summary');
  const startDate = normDate(pick('startDate', 'start_date', 'date'));
  if (!title || !startDate) return null;
  const startTime = normTime(pick('startTime', 'start_time'));
  const endDate = normDate(pick('endDate', 'end_date'));
  const region = named(pick('region', 'category'), REGIONS, REGION_NAMES) || 'other';
  const reminder = pick('reminderMinutes', 'reminder_minutes');
  const cost = text(200, 'cost');
  const fee = feeFrom(pick('feeType', 'fee_type'));
  const now = nowIso();
  return {
    id: existing ? existing.id : (typeof input.id === 'string' && input.id.startsWith('lm-') ? input.id : uid()),
    title, startDate, startTime,
    endDate: endDate > startDate ? endDate : '',
    endTime: startTime ? normTime(pick('endTime', 'end_time')) : '',
    location: text(500, 'location'),
    cost,
    feeType: fee === 'unknown' ? feeFrom(cost) : fee,
    description: text(5000, 'description'),
    url: normUrl(pick('url')),
    region,
    format: named(pick('format', 'format_type'), FORMATS, FORMAT_NAMES) || (region === 'online' ? 'live' : 'offline'),
    reminderMinutes: reminder !== '' && isReminder(Number(reminder)) ? Number(reminder) : 15,
    createdAt: normStamp((existing || input).createdAt, now),
    updatedAt: existing ? now : normStamp(input.updatedAt, now)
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
// Reads the stored text. Throws when any record is invalid, so that nothing is lost by saving the rest.
export function readStored(text) {
  const list = JSON.parse(text);
  if (!Array.isArray(list)) throw textError('errArray');
  const ids = new Set();
  return list.map((record, index) => {
    const meeting = normalize(record);
    if (!meeting) throw textError('errRecord', { n: index + 1 });
    // Older versions could leave an id twice. Every page must give the second one the same new id: a-2.
    const id = record.id ? String(record.id) : meeting.id;
    let free = id;
    for (let number = 2; ids.has(free); number++) free = id + '-' + number;
    ids.add(free);
    return { ...meeting, id: free };
  });
}
// meetings: current records, used to skip duplicates.
// month: 'YYYY-MM' to keep only events overlapping that month, or null for no month filter.
export function parseImport(text, month, meetings) {
  const cleaned = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  let data;
  try { data = JSON.parse(cleaned); } catch (e) { throw textError('errJson', { m: e.message }); }
  if (!Array.isArray(data)) throw textError('errArray');
  const range = month ? monthRange(month) : null;
  const existing = new Set(meetings.map(m => m.title + '|' + m.startDate));
  const ids = new Set(meetings.map(m => m.id));
  const ok = []; let skip = 0; let outside = 0;
  for (const [index, raw] of data.entries()) {
    const m = normalize(raw);
    if (!m) throw textError('errRecord', { n: index + 1 });
    if (range && (m.startDate > range.end || (m.endDate || m.startDate) < range.start)) { outside++; continue; }
    const key = m.title + '|' + m.startDate;
    if (existing.has(key)) { skip++; continue; }
    existing.add(key);
    if (ids.has(m.id)) m.id = uid(); // editing and deleting work by id
    ids.add(m.id);
    ok.push(m);
  }
  return { ok, skip, outside, month: range ? month : null };
}
