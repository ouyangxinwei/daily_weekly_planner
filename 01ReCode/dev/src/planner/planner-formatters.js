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
