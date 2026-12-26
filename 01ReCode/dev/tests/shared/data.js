// Dates and example records used by several tests.
const pad = number => String(number).padStart(2, '0');

// Local calendar day, `offset` days from today.
export function day(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

// Calendar day in Japan, used by the weather.
export const dayInJapan = (offset = 0) => new Date(Date.now() + 9 * 3600000 + offset * 86400000).toISOString().slice(0, 10);

// Local time as written by <input type="datetime-local">.
export function localMinute(offsetMinutes = 0) {
  const date = new Date(Date.now() + offsetMinutes * 60000);
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

// Stored Planner partition with one plan.
export function planState(id, title, fields = {}) {
  const now = new Date().toISOString();
  const plan = { id, title, note: '', referenceUrl: '', category: '其他', period: 'daily', priority: 3, createdAt: now, updatedAt: now, ...fields };
  return JSON.stringify({ schemaVersion: 1, categories: ['其他'], plans: [plan], completions: {}, trash: [] });
}

// `offset` moves the first day, for example -3 for an old forecast.
export function weatherCity(temperature, offset = 0) {
  return {
    current: { temperature_2m: temperature, weather_code: 1, wind_speed_10m: 12 },
    daily: {
      time: Array.from({ length: 7 }, (_, index) => dayInJapan(index + offset)),
      weather_code: [0, 1, 3, 61, 2, 95, 1],
      temperature_2m_max: Array.from({ length: 7 }, (_, index) => temperature + index),
      temperature_2m_min: Array(7).fill(1),
      precipitation_probability_max: [0, 10, 20, 80, 15, 90, 5],
      precipitation_sum: [0, 0, 0, 4, 0, 8, 0],
      wind_speed_10m_max: [8, 12, 18, 35, 15, 40, 10]
    }
  };
}

const stockDay = (date, close) => ({ date, open: close, high: close, low: close, close, volume: 1000, changePercent: 1 });
export const stockAnswer = (missingSymbols = []) => ({
  ok: true, missingSymbols,
  stocks: [{ symbol: 'AAPL', name: 'Apple', currency: 'USD', latestClose: 9, dayChangePercent: 1, weekChange: 1, weekChangePercent: 1, days: [stockDay('2026-12-23', 8), stockDay('2026-12-24', 9)] }]
});

export const companyRecords = () => ({
  customer: [{ id: 'c1', title: 'C-ONE', business_type: 'trade', status: 'active', created_at: '2026-12-01T00:00:00Z', data: { contact_name: 'n', unknown_field: 'keep' } }],
  project: [{ id: 'p1', record_type: 'project', title: 'P-ONE', status: 'active', parent_record_id: 'c1', record_date: day(-10), due_date: day(10), data: { progress_percent: 20 } }],
  task: [{ id: 't1', record_type: 'task', title: 'K-ONE', status: 'todo', parent_record_id: 'p1', due_date: day(7), data: {} }],
  follow_up: [{ id: 'f1', record_type: 'follow_up', title: 'F-ONE', status: 'pending', parent_record_id: 'c1', record_date: '2026-12-20T00:00:00Z', data: { customer_id: 'c1', unknown_field: 'keep', next_follow_up_date: day(2) } }],
  transaction: [{ id: 'x1', record_type: 'transaction', title: 'X-ONE', amount: '5', currency: 'JPY', status: 'completed', record_date: '2026-12-20', data: { direction: 'income' } }]
});
