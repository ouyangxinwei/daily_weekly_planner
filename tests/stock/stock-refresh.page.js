// When data is requested: first visit, the 15-minute cache, manual refresh and returning to the workspace.
import { openApp } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { json } from '../shared/fake-cloud.js';
import { API, BOX, KEY, cloudWith, market, refresh, refreshButton, requestCount, saved, status } from './stock-helpers.js';

export const tests = {
  async '首次打开：请求一次，显示行情并写入缓存'() {
    const before = Date.now();
    const app = await openApp({ cloud: cloudWith() });
    equal(requestCount(app), 1, 'one request');
    equal(app.cloud.find(API)[0].method, 'GET', 'method');
    contains(app.text(BOX), 'AAPL', 'the stock is shown');
    equal(status(app), '行情已更新', 'status');
    const cache = JSON.parse(localStorage.getItem(KEY));
    equal(cache.stocks, market().stocks, 'saved stocks');
    check(cache.fetchedAt >= before, 'the reading time is saved', cache.fetchedAt);
    noErrors(app);
  },
  async '缓存不满 15 分钟时不请求，超过后重新请求'() {
    let app = await openApp({ storage: saved(14), cloud: cloudWith() });
    equal(requestCount(app), 0, 'young cache');
    equal(status(app), '15 分钟缓存有效', 'status');
    contains(app.text(BOX), 'AAPL', 'cached stock');
    app = await openApp({ storage: saved(16), cloud: cloudWith() });
    equal(requestCount(app), 1, 'old cache');
    equal(status(app), '行情已更新', 'status after reading');
  },
  async '手动刷新总是请求；读取中按钮不能再点'() {
    const app = await openApp({ storage: saved(1), cloud: cloudWith() });
    const held = app.cloud.hold(API);
    await refresh(app);
    await held.reached;
    check(refreshButton(app).disabled, 'button is disabled');
    equal(refreshButton(app).textContent, '刷新中…', 'button text');
    await app.language('en');
    equal(refreshButton(app).textContent, 'Refreshing…', 'button text in English');
    await refresh(app);
    held.release();
    await app.language('zh');
    equal(requestCount(app), 1, 'one request');
    check(!refreshButton(app).disabled, 'button can be used again');
    equal(refreshButton(app).textContent, '立即刷新', 'button text after reading');
  },
  async '启动时请求还没有结束：没有缓存显示正在读取，旧缓存先显示出来'() {
    let cloud = cloudWith();
    let held = cloud.hold(API);
    let app = await openApp({ cloud });
    contains(status(app), '正在读取', 'status without cache');
    check(!app.text(BOX).includes('暂时无法获取'), 'no failure yet', app.text(BOX));
    held.release();
    cloud = cloudWith();
    held = cloud.hold(API);
    app = await openApp({ storage: saved(20), cloud });
    contains(status(app), '正在读取', 'status with old cache');
    contains(app.text(BOX), 'AAPL', 'old data is shown');
    contains(app.text(BOX), '离线缓存数据', 'marked as cached');
    held.release();
    await app.language('zh');
    equal(status(app), '行情已更新', 'status after reading');
    check(!app.text(BOX).includes('离线缓存数据'), 'the mark is gone', app.text(BOX));
  },
  async '切换工作区：只在计划中显示，返回时超过 15 分钟才请求'() {
    const app = await openApp({ storage: saved(1), cloud: cloudWith() });
    for (const workspace of ['language', 'company', 'ai']) {
      await app.click('#workspace-' + workspace);
      check(!app.visible(BOX), 'hidden in ' + workspace);
      await app.click('#workspace-plan');
      check(app.visible(BOX), 'shown again after ' + workspace);
    }
    equal(requestCount(app), 0, 'young cache');
    localStorage.setItem(KEY, saved(16)[KEY]);
    await app.click('#workspace-language');
    await app.click('#workspace-plan');
    equal(requestCount(app), 1, 'old cache');
    noErrors(app);
  },
  async '进入日记时不显示行情'() {
    const app = await openApp({ cloud: cloudWith(() => json(market())) });
    await app.click('#module-diary');
    check(!app.visible(BOX), 'hidden in the diary');
    await app.click('#module-plan');
    check(app.visible(BOX), 'shown in the planner');
  }
};
