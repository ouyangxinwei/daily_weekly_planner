// Rules of a diary entry: what may be saved, and how two changes of one entry go together. No page access.
export const CATEGORIES = { tech: '技术', invest: '投资', language: '语言', life: '生活', other: '其他' };
const MAX = { title: 200, content: 10000, duration: 1440, tags: 5 };
const FIELDS = ['date', 'title', 'category', 'tags', 'duration_min', 'content'];

export const parseTags = text => [...new Set(text.split(/[，,\s]+/).filter(Boolean))];

// values: the texts of the form. Returns { entry } to save, or { field, message } for the first wrong field.
export function checkEntry(values, today) {
  const wrong = (field, message) => ({ field, message });
  const title = values.title.trim();
  const duration = values.duration_min.trim();
  const tags = parseTags(values.tags);
  if (!title) return wrong('title', '标题不能为空。');
  if (title.length > MAX.title) return wrong('title', '标题最多 200 个字符。');
  if (duration !== '' && !(Number.isInteger(+duration) && +duration >= 0 && +duration <= MAX.duration)) {
    return wrong('duration_min', '时长请输入 0 到 1440 的整数。');
  }
  if (tags.length > MAX.tags) return wrong('tags', '标签最多 5 个。');
  if (values.content.length > MAX.content) return wrong('content', '详情最多 10000 个字符。');
  return {
    entry: {
      date: values.date || today, title, category: values.category, tags,
      duration_min: duration === '' ? null : +duration, content: values.content
    }
  };
}

// Whether a row can be shown.
export const isEntry = row => Boolean(row) && typeof row.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.date)
  && typeof row.title === 'string' && (row.tags == null || Array.isArray(row.tags));

// One field in a form that can be compared: the cloud sorts tags, and a text box changes line breaks.
function comparable(entry, field) {
  if (field === 'tags') return JSON.stringify([...(entry.tags || [])].sort());
  if (field === 'content') return String(entry.content || '').replace(/\r\n?/g, '\n');
  return String(entry[field] ?? '');
}
const same = (a, b, field) => comparable(a, field) === comparable(b, field);

export const sameEntry = (a, b) => FIELDS.every(field => same(a, b, field));

// base: the entry when the form opened; mine: what the form holds; latest: the entry in the cloud now.
// Fields the form did not change keep the latest value. conflict: a field was changed in both places.
export function mergeEdit(base, mine, latest) {
  const entry = {};
  let conflict = false;
  for (const field of FIELDS) {
    const changedHere = !same(mine, base, field);
    entry[field] = changedHere ? mine[field] : latest[field];
    if (changedHere && !same(latest, base, field) && !same(latest, mine, field)) conflict = true;
  }
  return { entry, conflict };
}
