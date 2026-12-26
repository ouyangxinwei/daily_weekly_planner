// What is shown: the cards, the three languages and a phone-sized screen.
import { openApp } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { json, offline } from '../shared/fake-cloud.js';
import { BOX, cards, cloudWith, market, saved, status } from './stock-helpers.js';

const CHINESE = /立即刷新|刷新中|行情|缓存|历史|收盘|开盘|本周|每日|成交量|数据|苹果|微软|亚马逊|暂时|请求/;
const boxText = app => app.text(BOX) + ' ' + app.$(BOX).getAttribute('aria-label');
const noForeignText = (app, language) => {
  const pattern = language === 'en' ? /[\u3040-\u30ff\u4e00-\u9fff]/ : CHINESE;
  // Some words are written the same way in Chinese and Japanese.
  check(!pattern.test(boxText(app)), 'only ' + language, boxText(app).match(pattern)?.[0]);
};

export const tests = {
  async '每只股票一张卡片：名称、价格、涨跌颜色、每日收盘价和详情'() {
    const app = await openApp({ cloud: cloudWith() });
    equal(cards(app).length, 7, 'seven cards');
    const [apple, microsoft, nvidia] = cards(app);
    const text = (card, selector) => card.querySelector(selector)?.textContent;
    equal(text(apple, '.stock-company'), '苹果', 'name');
    equal(text(apple, '.stock-symbol'), 'AAPL', 'symbol');
    equal(text(apple, '.stock-price'), 'US$1,234.50', 'price');
    equal(apple.querySelector('.stock-change').className, 'stock-change stock-up', 'rising');
    equal(microsoft.querySelector('.stock-change').className, 'stock-change stock-down', 'falling');
    equal(nvidia.querySelector('.stock-change').className, 'stock-change stock-neutral', 'unchanged');
    contains(text(apple, '.stock-week-change'), '+US$12.50', 'weekly change');
    contains(text(microsoft, '.stock-week-change'), '−US$3.00', 'weekly loss');
    contains(text(nvidia, '.stock-week-change'), '—', 'unknown value');
    check(microsoft.querySelector('.stock-provisional') && !apple.querySelector('.stock-provisional'), 'only the unfinished day is marked');
    equal(apple.querySelectorAll('.stock-day-row').length, 4, 'days');
    equal(apple.querySelectorAll('.stock-detail-row').length, 5, 'detail table with its header');
    contains(apple.querySelector('.stock-detail-row:last-child').textContent, '5230万', 'volume');
    contains(app.text('[data-stock-period]'), '12/21 – 12/24', 'period');
    contains(app.text('[data-stock-time]'), 'JST', 'reading time');
    contains(app.text('.stock-note'), '不构成投资建议', 'disclaimer');
    noErrors(app);
  },
  async '三种语言：文字、名称和数字随语言变化，切回中文与原来一样'() {
    const app = await openApp({ storage: saved(1), cloud: cloudWith() });
    const chinese = boxText(app);
    await app.language('en');
    noForeignText(app, 'en');
    contains(app.text(BOX), 'Magnificent Seven', 'title');
    equal(status(app), '15-minute cache is valid', 'status');
    contains(app.text(BOX), 'Apple', 'name');
    await app.language('ja');
    noForeignText(app, 'ja');
    contains(app.text(BOX), 'マグニフィセント・セブン', 'title');
    equal(status(app), '15分間のキャッシュが有効です', 'status');
    await app.language('zh');
    equal(boxText(app), chinese, 'Chinese again');
  },
  async '启动时就是日文'() {
    const app = await openApp({ storage: { ...saved(1), 'personal-planner:language:v1': 'ja' }, cloud: cloudWith() });
    noForeignText(app, 'ja');
    equal(status(app), '15分間のキャッシュが有効です', 'status');
  },
  async '断网显示旧缓存时切换语言，状态和缓存标记不变'() {
    const app = await openApp({ storage: saved(20), cloud: cloudWith(offline) });
    const chinese = boxText(app);
    await app.language('en');
    noForeignText(app, 'en');
    equal(status(app), 'Network request failed; showing cached data', 'status');
    contains(app.text(BOX), 'Cached data', 'mark');
    await app.language('ja');
    equal(status(app), '通信に失敗したため、保存済みデータを表示しています', 'status');
    await app.language('zh');
    equal(boxText(app), chinese, 'Chinese again');
  },
  async '断网没有缓存时切换语言，仍显示失败'() {
    const app = await openApp({ cloud: cloudWith(offline) });
    await app.language('en');
    noForeignText(app, 'en');
    contains(status(app), 'temporarily unavailable', 'status');
    contains(app.text('[data-stock-grid]'), 'temporarily unavailable', 'message');
    await app.language('ja');
    contains(status(app), '取得できません', 'status in Japanese');
  },
  async '手机宽度：一列显示，不超出屏幕，详情表在自己的框内滚动'() {
    const app = await openApp({ width: 375, cloud: cloudWith(() => json(market(['TSLA']))) });
    for (const language of ['zh', 'en', 'ja']) {
      await app.language(language);
      app.$$(BOX + ' details').forEach(details => { details.open = true; });
      const box = app.$(BOX);
      check(box.clientWidth > 0 && box.scrollWidth <= box.clientWidth + 1, language + ': fits 375px', [box.scrollWidth, box.clientWidth]);
      check(app.doc.documentElement.scrollWidth <= 376, language + ': the page does not scroll sideways', app.doc.documentElement.scrollWidth);
      const lefts = new Set(cards(app).map(card => Math.round(card.getBoundingClientRect().left)));
      equal(lefts.size, 1, language + ': one column');
      const table = app.$(BOX + ' .stock-detail-table');
      equal(app.page.getComputedStyle(table).overflowX, 'auto', 'the table scrolls by itself');
    }
  }
};
