// Market data and page actions shared by the tests of this module.
import { createCloud, json } from '../shared/fake-cloud.js';

export const KEY = 'planner:stock-dashboard:v1';
export const API = 'stock-market-api';
export const BOX = '#stock-dashboard';
export const MINUTE = 60000;
export const SYMBOLS = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA'];

const day = (date, close, changePercent) =>
  ({ date, open: close, high: close + 1, low: close - 1, close, volume: 52_300_000, changePercent });

const stock = (symbol, fields) => ({
  symbol, name: symbol, currency: 'USD', latestClose: 1234.5, dayChangePercent: 1.25, weekChange: 12.5, weekChangePercent: 2,
  days: [day('2026-12-21', 1200, 0), day('2026-12-22', 1210, 0.83), day('2026-12-23', 1190, -1.65), day('2026-12-24', 1234.5, 1.25)],
  ...fields
});

// The answer of the cloud function: all seven stocks without the missing ones. AAPL rises, MSFT falls, NVDA is unchanged.
export function market(missingSymbols = []) {
  const moves = {
    MSFT: { dayChangePercent: -1.5, weekChange: -3, weekChangePercent: -0.5, isProvisional: true },
    NVDA: { dayChangePercent: 0, weekChange: 0, weekChangePercent: null }
  };
  return {
    ok: true, missingSymbols, periodStart: '2026-12-21', periodEnd: '2026-12-24', fetchedAt: '2026-12-24T21:00:00.000Z',
    stocks: SYMBOLS.filter(symbol => !missingSymbols.includes(symbol)).map(symbol => stock(symbol, moves[symbol]))
  };
}

// localStorage with data that was read this many minutes ago.
export const saved = (ageMinutes, data = market()) =>
  ({ [KEY]: JSON.stringify({ ...data, fetchedAt: Date.now() - ageMinutes * MINUTE }) });

export function cloudWith(answer = () => json(market())) {
  const cloud = createCloud();
  cloud.on(API, answer);
  return cloud;
}

export const requestCount = app => app.cloud.find(API).length;
export const status = app => app.text('[data-stock-status]');
export const refreshButton = app => app.$('[data-stock-refresh]');
export const refresh = app => app.click('[data-stock-refresh]');
export const cards = app => app.$$(BOX + ' .stock-card');
