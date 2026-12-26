import { openApp } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { stockAnswer } from '../shared/data.js';
import { createCloud, json, offline } from '../shared/fake-cloud.js';

const KEY = 'planner:stock-dashboard:v1';
const MINUTE = 60000;
const API = 'stock-market-api';
const BOX = '#stock-dashboard';
const saved = ageMinutes => ({ [KEY]: JSON.stringify({ ...stockAnswer(), fetchedAt: Date.now() - ageMinutes * MINUTE }) });
const requestCount = app => app.cloud.find(API).length;

function cloudWith(answer) {
  const cloud = createCloud();
  cloud.on(API, answer);
  return cloud;
}

export const tests = {
  async '首次打开请求一次；手动刷新总是请求'() {
    const app = await openApp();
    equal(requestCount(app), 1, 'one request');
    contains(app.text(BOX), 'AAPL', 'the stock is shown');
    await app.click('[data-stock-refresh]');
    equal(requestCount(app), 2, 'manual refresh');
    noErrors(app);
  },
  async '15 分钟内用缓存，超过后重新请求'() {
    equal(requestCount(await openApp({ storage: saved(10) })), 0, 'young cache');
    equal(requestCount(await openApp({ storage: saved(20) })), 1, 'old cache');
  },
  async '断网：显示历史缓存，切换语言后状态不变'() {
    const app = await openApp({ storage: saved(20), cloud: cloudWith(offline) });
    contains(app.text(BOX), 'AAPL', 'cached stock');
    contains(app.text(BOX), '缓存', 'cache notice');
    const chinese = app.text(BOX);
    await app.language('en');
    check(!/[\u4e00-\u9fff]/.test(app.text(BOX)), 'English only', app.text(BOX));
    await app.language('zh');
    equal(app.text(BOX), chinese, 'same state after changing the language');
  },
  async '断网且没有缓存：显示失败，可以重试'() {
    const app = await openApp({ cloud: cloudWith(offline) });
    check(!app.text(BOX).includes('AAPL'), 'no stock');
    check(!app.$('[data-stock-refresh]').disabled, 'refresh can be used');
  },
  async '部分股票缺失时说明缺少哪一只'() {
    const app = await openApp({ cloud: cloudWith(() => json(stockAnswer(['TSLA']))) });
    contains(app.text(BOX), 'TSLA', 'missing symbol');
  }
};
