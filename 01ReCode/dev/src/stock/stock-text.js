// UI text, company names and locale-dependent formatting.
const SYMBOLS = [
  { symbol: 'AAPL', name: 'Apple', zh: '苹果', ja: 'Apple' },
  { symbol: 'MSFT', name: 'Microsoft', zh: '微软', ja: 'Microsoft' },
  { symbol: 'NVDA', name: 'NVIDIA', zh: '英伟达', ja: 'NVIDIA' },
  { symbol: 'AMZN', name: 'Amazon', zh: '亚马逊', ja: 'Amazon' },
  { symbol: 'GOOGL', name: 'Alphabet', zh: '谷歌', ja: 'Alphabet' },
  { symbol: 'META', name: 'Meta', zh: 'Meta', ja: 'Meta' },
  { symbol: 'TSLA', name: 'Tesla', zh: '特斯拉', ja: 'Tesla' },
];
const COPY = {
  zh: { region: '美股七巨头行情', title: '美股七巨头', loading: '正在读取最近交易周行情…', refresh: '立即刷新', refreshing: '刷新中…', updated: '行情已更新', cached: '15 分钟缓存有效', offline: '网络请求失败，正在显示历史缓存', failed: '股票行情暂时无法获取，请稍后重试', partial: '部分股票暂时无法取得行情', period: '最近交易周', latest: '最新收盘', daily: '当日', weekly: '本周', days: '每日收盘价', detail: '每日 OHLCV 详情', date: '日期', open: '开盘', high: '最高', low: '最低', close: '收盘', volume: '成交量', noData: '暂无可用数据', provisional: '当日行情可能尚未收盘', source: '数据来源：Yahoo Finance 非官方公开行情接口', note: '日线行情可能延迟或暂时不可用，仅供信息参考，不构成投资建议。', lastUpdated: '数据更新时间', cache: '离线缓存数据' },
  en: { region: 'Magnificent Seven quotes', title: 'Magnificent Seven', loading: 'Loading the latest trading-week data…', refresh: 'Refresh', refreshing: 'Refreshing…', updated: 'Market data updated', cached: '15-minute cache is valid', offline: 'Network request failed; showing cached data', failed: 'Stock data is temporarily unavailable. Please try again.', partial: 'Some stock quotes are temporarily unavailable', period: 'Latest trading week', latest: 'Latest close', daily: 'Daily', weekly: 'This week', days: 'Daily closing prices', detail: 'Daily OHLCV details', date: 'Date', open: 'Open', high: 'High', low: 'Low', close: 'Close', volume: 'Volume', noData: 'No data available', provisional: 'Current-day data may not be final', source: 'Source: unofficial public Yahoo Finance chart endpoint', note: 'Daily prices may be delayed or temporarily unavailable. For information only; not investment advice.', lastUpdated: 'Data updated', cache: 'Cached data' },
  ja: { region: 'マグニフィセント・セブンの株価', title: 'マグニフィセント・セブン', loading: '直近の取引週データを取得中…', refresh: '更新', refreshing: '更新中…', updated: '株価データを更新しました', cached: '15分間のキャッシュが有効です', offline: '通信に失敗したため、保存済みデータを表示しています', failed: '株価データを取得できません。しばらくしてから再試行してください。', partial: '一部の銘柄データを取得できません', period: '直近の取引週', latest: '最新終値', daily: '前日比', weekly: '週間', days: '日別終値', detail: '日別 OHLCV 詳細', date: '日付', open: '始値', high: '高値', low: '安値', close: '終値', volume: '出来高', noData: 'データなし', provisional: '当日の株価は確定前の可能性があります', source: 'データ提供元：Yahoo Finance 非公式公開チャート API', note: '日次データには遅延や一時的な取得不可の場合があります。情報提供のみを目的とし、投資助言ではありません。', lastUpdated: '更新時刻', cache: 'キャッシュデータ' }
};

let i18n = null;
export function setI18n(api) { i18n = api; }

function language() {
  const current = i18n?.getLanguage?.();
  return current === 'en' || current === 'ja' ? current : 'zh';
}
export function locale() { return { zh: 'zh-CN', en: 'en-US', ja: 'ja-JP' }[language()]; }
export function copy() { return COPY[language()]; }

export function companyName(stock) {
  const known = SYMBOLS.find(item => item.symbol === stock.symbol);
  if (!known) return stock.name;
  return language() === 'en' ? known.name : known[language()];
}

export function number(value) { return typeof value === 'number' && Number.isFinite(value); }

export function money(value, currency = 'USD') {
  if (!number(value)) return '—';
  try {
    return new Intl.NumberFormat(locale(), {
      style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2
    }).format(value);
  } catch (_) { return '$' + value.toFixed(2); }
}
export function percent(value) {
  if (!number(value)) return '—';
  return (value > 0 ? '+' : '') + value.toFixed(2) + '%';
}
export function signedMoney(value, currency) {
  if (!number(value)) return '—';
  return (value > 0 ? '+' : value < 0 ? '−' : '') + money(Math.abs(value), currency);
}
export function changeClass(value) {
  return !number(value) || value === 0 ? 'stock-neutral' : value > 0 ? 'stock-up' : 'stock-down';
}
export function formatDate(value, weekday = false) {
  if (!value) return '—';
  const date = new Date(value + 'T12:00:00Z');
  return new Intl.DateTimeFormat(locale(), {
    timeZone: 'America/New_York', month: 'numeric', day: 'numeric', ...(weekday ? { weekday: 'short' } : {})
  }).format(date);
}
export function compactNumber(value) {
  return number(value) ? new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(value) : '—';
}
export function japanTime(timestamp) {
  return new Intl.DateTimeFormat(locale(), {
    timeZone: 'Asia/Tokyo', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date(timestamp)) + ' (JST)';
}
