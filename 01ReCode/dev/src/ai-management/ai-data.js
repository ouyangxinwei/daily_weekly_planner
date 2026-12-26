// AI tool records: schema, migration, backup format, merging and sorting. No DOM and no storage.
// The storage key, schema version and backup format are the same as in the live module.
export const KEY = 'planner:ai-work-management:v1';
const SCHEMA = 2;
const BACKUP_FORMAT = 'planner-ai-work-management-backup';
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

const SEEDS = [
  ['chatgpt','ChatGPT','https://chatgpt.com/'],
  ['claude','Claude','https://claude.ai/'],
  ['gemini','Gemini','https://gemini.google.com/'],
  ['meta-ai','Meta AI','https://www.meta.ai/'],
  ['perplexity','Perplexity','https://www.perplexity.ai/'],
  ['deepseek','DeepSeek','https://chat.deepseek.com/'],
  ['qwen','Qwen','https://chat.qwen.ai/'],
  ['workbuddy','WorkBuddy','https://www.workbuddy.ai/'],
  ['dola-ai','Dola AI','https://www.dola.com/'],
  ['kimi-ai','Kimi AI','https://www.kimi.com/']
];

// Categories of the first use. They are stored in Chinese and shown in the language of the page.
export const BUILT_IN_CATEGORIES = ['通用助手', '搜索与研究', '代码开发', '办公与效率', '内容创作', '其他'];
export const DEFAULT_CATEGORY = '其他';

export const now = () => new Date().toISOString();
export const newToolId = () => 'tool-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

// Returns a normalised http(s) URL, or '' when the value is not one.
export function safeUrl(value) {
  try {
    const url = new URL(String(value));
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch (_) { return ''; }
}

const isRating = value => Number.isInteger(value) && value >= 1 && value <= 5;
const hasToolBasics = tool => ['id', 'shortName', 'url'].every(key => typeof tool[key] === 'string');

// ISO time from a text or a number of milliseconds; null when it is no time.
function isoTime(value) {
  if (!value || !['string', 'number'].includes(typeof value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function seedData() {
  const stamp = now();
  return {
    schemaVersion: SCHEMA,
    updatedAt: stamp,
    categories: BUILT_IN_CATEGORIES.slice(),
    tools: SEEDS.map(([id, shortName, url]) => ({
      id, shortName, fullName: '', url, primaryFunction: '', category: DEFAULT_CATEGORY, voiceSupport: 'pending', note: '',
      rating: null, visible: true, clickCount: 0, lastClickedAt: null, createdAt: stamp, updatedAt: stamp
    }))
  };
}

// Unknown fields are kept. Version 1 has no rating; in version 2 a wrong rating makes the data invalid.
function normalizeTool(tool, schemaVersion) {
  const rating = isRating(tool?.rating) ? tool.rating : null;
  if (!tool || (schemaVersion === SCHEMA && tool.rating !== rating)) throw Error('Invalid rating');
  const normal = {
    ...tool, rating,
    id: Number.isInteger(tool.id) ? String(tool.id) : tool.id,
    lastClickedAt: isoTime(tool.lastClickedAt),
    createdAt: isoTime(tool.createdAt) || now(),
    updatedAt: isoTime(tool.updatedAt) || now()
  };
  if (!hasToolBasics(normal)) throw Error('Invalid tool');
  return normal;
}

// Accepts schema 1 and 2 and returns schema 2. The accounts of version 1 are dropped.
export function normalizeData(data) {
  if (!data || ![1, SCHEMA].includes(data.schemaVersion) || !Array.isArray(data.tools) || !Array.isArray(data.categories)) throw Error('Invalid schema');
  return {
    schemaVersion: SCHEMA,
    updatedAt: isoTime(data.updatedAt) || now(),
    categories: data.categories.slice(),
    tools: data.tools.map(tool => normalizeTool(tool, data.schemaVersion))
  };
}

// Editing and deleting work by id. Every page must give a repeated id the same new one: a, a-2.
function separateIds(tools) {
  const taken = new Set(tools.map(tool => tool.id));
  const seen = new Set();
  return tools.map(tool => {
    let { id } = tool;
    if (seen.has(id)) {
      for (let number = 2; taken.has(id); number++) id = tool.id + '-' + number;
      taken.add(id);
    }
    seen.add(id);
    return { ...tool, id };
  });
}

// Reads the stored text. migrated: it was data of version 1 and has to be saved again.
// Throws when the text is not understood; the caller must not overwrite it then.
export function parseStored(raw) {
  const parsed = JSON.parse(raw);
  const data = normalizeData(parsed);
  data.tools = separateIds(data.tools);
  return { data, migrated: parsed.schemaVersion !== SCHEMA || 'accounts' in parsed };
}

export function toBackup(data) {
  return { format: BACKUP_FORMAT, formatVersion: 1, exportedAt: now(), data: normalizeData(data) };
}

const text = value => (typeof value === 'string' ? value : '');

function importCategory(value) {
  if (typeof value !== 'string' || !value.trim()) throw Error('Invalid category');
  return value.trim();
}

function importTool(tool, seenIds) {
  if (!tool.id.trim() || seenIds.has(tool.id) || !tool.shortName.trim()) throw Error('Invalid tool');
  seenIds.add(tool.id);
  const url = safeUrl(tool.url);
  if (!url) throw Error('Invalid URL');
  if (tool.clickCount !== undefined && (!Number.isInteger(tool.clickCount) || tool.clickCount < 0)) throw Error('Invalid click count');
  if (tool.voiceSupport !== undefined && !['yes', 'no', 'pending'].includes(tool.voiceSupport)) throw Error('Invalid voice support');
  return {
    id: tool.id, shortName: tool.shortName.trim(), fullName: text(tool.fullName), url,
    primaryFunction: text(tool.primaryFunction), category: text(tool.category) || DEFAULT_CATEGORY,
    voiceSupport: tool.voiceSupport || 'pending', note: text(tool.note), rating: tool.rating,
    visible: tool.visible !== false, clickCount: tool.clickCount || 0, lastClickedAt: tool.lastClickedAt,
    createdAt: tool.createdAt, updatedAt: tool.updatedAt
  };
}

// Accepts a backup file or bare data. One invalid record rejects the whole file.
export function parseBackup(raw) {
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') throw Error('Invalid JSON object');
  if (parsed.format !== undefined && (parsed.format !== BACKUP_FORMAT || parsed.formatVersion !== 1)) throw Error('Unsupported backup format');
  const incoming = normalizeData(parsed.format === BACKUP_FORMAT ? parsed.data : parsed);
  const seenIds = new Set();
  return {
    schemaVersion: SCHEMA,
    updatedAt: incoming.updatedAt,
    categories: [...new Set(incoming.categories.map(importCategory))],
    tools: incoming.tools.map(tool => importTool(tool, seenIds))
  };
}

// Merges by tool id; local tools missing from the file are kept.
export function mergeData(data, incoming) {
  incoming.categories.forEach(category => { if (!data.categories.includes(category)) data.categories.push(category); });
  incoming.tools.forEach(tool => {
    const index = data.tools.findIndex(current => current.id === tool.id);
    if (index < 0) data.tools.push(tool); else data.tools[index] = tool;
  });
}

export function allCategories(data) {
  return [...new Set(data.categories.concat(data.tools.map(tool => tool.category).filter(Boolean)))];
}

function compareTools(filter) {
  if (filter.sort === 'clicks') return (a, b) => (b.clickCount || 0) - (a.clickCount || 0);
  if (filter.sort === 'recent') return (a, b) => String(b.lastClickedAt || '').localeCompare(String(a.lastClickedAt || ''));
  const byName = (a, b) => a.shortName.localeCompare(b.shortName);
  if (filter.sort !== 'rating') return byName;
  return (a, b) => {
    if (!a.rating !== !b.rating) return a.rating ? -1 : 1; // unrated tools always come last
    return ((a.rating || 0) - (b.rating || 0)) * filter.ratingDirection || byName(a, b);
  };
}

export function visibleTools(data, filter) {
  const query = filter.q.trim().toLowerCase();
  return data.tools
    .filter(tool => filter.hidden || tool.visible !== false)
    .filter(tool => !query || [tool.shortName, tool.fullName, tool.primaryFunction, tool.category, tool.note].some(value => String(value || '').toLowerCase().includes(query)))
    .filter(tool => !filter.category || filter.category === tool.category)
    .filter(tool => !filter.rating || String(tool.rating || 'unrated') === filter.rating)
    .sort(compareTools(filter));
}
