// Calendar date helpers shared by the Company rules. Date keys are 'YYYY-MM-DD'.
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

const pad = number => String(number).padStart(2, '0');

// First 10 characters as a real calendar date, or '' when the value is not one.
export function normalizeDateKey(value) {
  const key = String(value ?? '').slice(0, 10);
  if (!DATE_KEY.test(key)) return '';
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? key : '';
}

export function getLocalDateKey(date = new Date()) {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

// Value for <input type="datetime-local">, which shows and returns local time.
export function toLocalDateTimeInput(value) {
  const date = value ? new Date(value) : new Date();
  return getLocalDateKey(date) + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

export function addDays(dateKey, days) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

// Throws unless `today` is exactly one valid date key.
export function requireDateKey(today) {
  const date = normalizeDateKey(today);
  if (!date || date !== today) throw new TypeError('A valid local date key is required.');
  return date;
}
