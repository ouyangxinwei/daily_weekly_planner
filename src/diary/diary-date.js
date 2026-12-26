// Local-date helpers. Dates are 'YYYY-MM-DD' strings; noon avoids daylight-saving edge cases.
export function toDateString(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
export function parseDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}
export function addDays(value, days) {
  const date = parseDate(value);
  date.setDate(date.getDate() + days);
  return toDateString(date);
}
// Monday of the week that contains the date.
export function weekStart(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return toDateString(monday);
}


// Pure display formatter. The caller owns language selection and display options.
export function formatDiaryDate(value, language = 'zh', options = {}) {
  const locale = language === 'ja' ? 'ja-JP' : language === 'en' ? 'en-US' : 'zh-CN';
  return new Intl.DateTimeFormat(locale, options).format(parseDate(value));
}
