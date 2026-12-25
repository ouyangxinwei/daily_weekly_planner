// Pure Planner date formatters. Locale and fallback text are supplied by the caller.
// No DOM, storage, global state, or application API is accessed here.

export function formatDueAt(value, locale) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

export function formatDateTime(value, locale) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date);
}

// Format a validated sync timestamp while keeping the caller's localized fallback copy.
export function formatSyncTimestamp(value, locale, fallback) {
  return value ? formatDateTime(value, locale) : fallback;
}

export function formatLocalDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function formatCalendarDate(value, locale) {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  }).format(value);
}

export function normalizeVersionDisplay(value) {
  const raw = String(value || '').trim();
  const version = raw.charAt(0).toLowerCase() === 'v' ? raw.slice(1) : raw;
  const parts = version.split('.');
  if (parts.length < 2 || parts.length > 4 || parts.some(part => part === '' || !Number.isInteger(Number(part)))) return null;
  return 'V' + parts.join('.');
}

// Parse release-note Markdown without touching the DOM. Keep the host's existing heading
// and bullet recognition rules; callers remain responsible for rendering textContent safely.
export function parseReleaseHistory(markdown) {
  const entries = [];
  let current = null;
  for (const line of String(markdown ?? '').split(/\r?\n/)) {
    const heading = line.match(/^#{1,2}\s+(V\d+(?:\.\d+)?[^\n]*)/);
    if (heading) {
      current = { title: heading[1].replace(/\s+—\s+/, ' · '), items: [] };
      entries.push(current);
      continue;
    }
    if (current && /^[-*]\s+/.test(line)) current.items.push(line.replace(/^[-*]\s+/, ''));
  }
  return entries;
}

// Pure copy selection for the Planner's time-of-day greeting.
export function getPlannerGreeting(module, hour) {
  if (module === 'memo') return '把重要的事情先记下来。';
  if (module === 'organize') return '把值得保留的内容整理起来。';
  if (module === 'work') return '把工作事项有序推进。';
  if (module === 'language') return '记录每一次语言学习。';
  if (module === 'results') return '记录成绩，也记录每一步进步。';
  if (module === 'future') return '为想去的方向留下一份记录。';
  return hour < 11 ? '给今天留一点空间。' : hour < 18 ? '慢慢来，进度刚刚好。' : '今天也辛苦了。';
}

// Pure module-specific labels used throughout Planner UI copy.
export function getModuleNoun(module) {
  return ({
    plan: '计划',
    work: '工作',
    language: '学习记录',
    organize: '整理项目',
    results: '成绩记录',
    future: '未来目标',
    memo: '备忘'
  })[module] || '计划';
}

export function getModuleRecordLabel(module) {
  const noun = getModuleNoun(module);
  return noun.endsWith('记录') ? noun : noun + '记录';
}

// Preserve the Planner's existing module-aware copy substitutions.
export function formatModuleText(value, module) {
  const text = String(value);
  if (module === 'plan') return text;
  const noun = getModuleNoun(module);
  return text.replace(/整理内容|整理项目|整理/g, noun).replace(/计划/g, noun);
}
