// Cache and network access. The storage key and cached format are the same as in the live module.
import { functionUrl } from '../platform/shared/project.js';
import { number } from './stock-text.js';

const API = functionUrl('stock-market-api');
const KEY = 'planner:stock-dashboard:v1';
let reportError = () => {};

export function setReportError(handler) { reportError = handler; }

const FRESH_MS = 15 * 60 * 1000;
export const isFresh = data => Date.now() - data.fetchedAt < FRESH_MS;

// Data that can be shown. The cache and the answer of the server are checked the same way,
// so an unusable answer never replaces a good cache.
const hasStocks = value => Array.isArray(value?.stocks) && value.stocks.length > 0 && value.stocks.length <= 7
  && value.stocks.every(stock => Array.isArray(stock?.days) && stock.days.length > 0);

export function cache() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || 'null');
    return number(value?.fetchedAt) && hasStocks(value) ? value : null;
  } catch (error) {
    reportError(error, 'cache-read');
    return null;
  }
}
function save(value) {
  const saved = { ...value, fetchedAt: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch (error) {
    reportError(error, 'cache-save');
  }
  return saved;
}

export async function request() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(API, { method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw new Error('Stock API HTTP ' + response.status);
    const payload = await response.json();
    if (!payload.ok || !hasStocks(payload)) throw new Error(payload.error || 'Invalid stock data');
    return save(payload);
  } finally { clearTimeout(timer); }
}
