// Failed requests, the offline cache, a broken cache, full storage and missing stocks.
import { openApp } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { json, offline } from '../shared/fake-cloud.js';
import { BOX, KEY, cloudWith, market, refresh, refreshButton, requestCount, saved, status } from './stock-helpers.js';

const withoutDays = () => ({ ok: true, stocks: [{ symbol: 'AAPL' }] });

const FAILURES = {
  '断网': offline,
  '服务出错': () => json({ ok: false, error: 'x' }, 502),
  '回应不是 JSON': () => new Response('<html>Bad gateway</html>'),
  '回应中没有股票': () => json({ ok: true, stocks: [] }),
  '回应中的股票没有每日数据': () => json(withoutDays())
};

const failureTests = Object.fromEntries(Object.entries(FAILURES).map(([name, answer]) => [
  name + '：有缓存时显示旧缓存且不覆盖，没有时提示并可重试', async () => {
    const storage = saved(20);
    let app = await openApp({ storage, cloud: cloudWith(answer) });
    equal(status(app), '网络请求失败，正在显示历史缓存', 'status');
    contains(app.text(BOX), 'AAPL', 'cached stock');
    contains(app.text(BOX), '离线缓存数据', 'marked as cached');
    equal(localStorage.getItem(KEY), storage[KEY], 'the cache is kept');
    app = await openApp({ cloud: cloudWith(answer) });
    contains(status(app), '暂时无法获取', 'failure message');
    check(!app.text(BOX).includes('AAPL'), 'no stock', app.text(BOX));
    check(!refreshButton(app).disabled, 'refresh can be used');
    app.cloud.on('stock-market-api', () => json(market()));
    await refresh(app);
    equal(status(app), '行情已更新', 'status after trying again');
    contains(app.text(BOX), 'AAPL', 'stock after trying again');
    noErrors(app);
  }
]));

export const tests = {
  ...failureTests,
  async '手动刷新失败：15 分钟内的缓存仍显示，并说明请求失败'() {
    const app = await openApp({ storage: saved(1), cloud: cloudWith(offline) });
    await refresh(app);
    equal(status(app), '网络请求失败，正在显示历史缓存', 'status');
    contains(app.text(BOX), 'AAPL', 'cached stock');
  },
  async '缓存损坏时忽略缓存，重新读取'() {
    for (const broken of ['{broken', '{"fetchedAt":1,"stocks":[null]}', JSON.stringify({ fetchedAt: Date.now(), ...withoutDays() })]) {
      const app = await openApp({ storage: { [KEY]: broken }, cloud: cloudWith() });
      equal(requestCount(app), 1, 'read again: ' + broken);
      equal(status(app), '行情已更新', 'status');
      noErrors(app);
    }
  },
  async '缓存存不进去时照常显示'() {
    const app = await openApp({ cloud: cloudWith(), refuseSaving: key => key === KEY });
    contains(app.text(BOX), 'AAPL', 'stock');
    equal(status(app), '行情已更新', 'status');
    noErrors(app);
  },
  async '部分股票缺失：说明缺少哪几只，状态为部分缺失，用缓存时也一样'() {
    const app = await openApp({ cloud: cloudWith(() => json(market(['META', 'TSLA']))) });
    contains(app.text(BOX), '部分股票暂时无法取得行情: META, TSLA', 'missing symbols');
    equal(status(app), '部分股票暂时无法取得行情', 'status');
    await app.language('en');
    equal(status(app), 'Some stock quotes are temporarily unavailable', 'status in English');
    const again = await openApp({ storage: saved(1, market(['TSLA'])), cloud: cloudWith() });
    equal(status(again), '部分股票暂时无法取得行情', 'status from the cache');
  }
};
